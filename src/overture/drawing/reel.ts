// Plays a tape (tape.ts) as far as somebody wants to see it, on a canvas of our own.
//
// Every painting call has its place in time, by how much of the picture it changes. A call that
// has just begun is still a little see-through, so that thousands of them read as one hand at work.
// A layer that the film paints first and lays on the picture later is shown where it will lie,
// while it is being painted. On the graphics card a shape arrives triangle by triangle.
//
// Each view is played from the first call: that costs no more than a picture of the running film.
import {set,settingsOf} from './settings.ts'
import {type C2,type Call,type Fn,type GL,type Tape,Card,CardClear,CardDraw,CardFeed,Paint,Size,State} from './tape.ts'

type Canvas=HTMLCanvasElement|OffscreenCanvas
// A layer, or one picture of a WebGL canvas, from one wiping to the next.
interface Part{on:number,ops:number[],open:boolean,from:number,used:number[],masked:boolean,scale:number}
export interface Facts{steps:number,pictures:number,card:number,triangles:number,layers:number,texts:number}

const area=(c:Canvas)=>c.width*c.height
const masks=/^(destination-in|destination-out|source-in|source-out|destination-atop|copy|xor)$/
// Less than this share of a picture's light is the noise of a light or a blur being computed.
const worth=(change:number)=>change<8e-6?0:change**.62
const spans=64
const cells=16,tw=64,th=36
// The page's own dusk stands for a canvas with nothing on it.
const empty=[10,25,35],none=[0,0,0]
const never=2,whole=1.5

export class Reel{
  readonly facts:Facts
  // The calls that are seen, in the order of the film, and when each begins and is all there.
  readonly seen:number[]=[]
  private readonly begins:Float32Array
  private readonly ends:Float32Array
  // What a call needs before it does anything: the time of the first thing it carries.
  private readonly calls:Call[]
  private twins:(C2|undefined)[]
  private readonly view:C2
  private readonly parts:Part[]=[]
  private readonly partOf:Int32Array
  private readonly carries:Int32Array
  private readonly blank=new Set<number>()
  private at=-1
  private spare?:HTMLCanvasElement
  // Shapes of the card that come in as a whole, not triangle by triangle.
  private readonly sheet=new Set<number>()
  // Where the card wipes its canvas before shapes.
  private readonly ground=new Set<number>()

  constructor(private readonly tape:Tape,readonly canvas:HTMLCanvasElement){
    const {sheets}=tape
    this.calls=tape.calls.slice()
    const root=sheets[tape.root]
    canvas.width=root.canvas.width;canvas.height=root.canvas.height
    this.view=canvas.getContext('2d',{alpha:false})!
    // A picture made by the card alone is laid on the view as if it were a layer.
    if(root.gl)this.calls.push({kind:Paint,on:-1,name:'drawImage',fn:CanvasRenderingContext2D.prototype.drawImage as Fn,args:[root.canvas,0,0],from:tape.root,covers:area(root.canvas)})
    const n=this.calls.length
    this.begins=new Float32Array(n).fill(never);this.ends=new Float32Array(n).fill(never)
    this.partOf=new Int32Array(n).fill(-1);this.carries=new Int32Array(n).fill(-1)
    this.twins=[]
    this.sort()
    // A layer that is shown as a whole, and that the film has finished before laying it down, still
    // lies finished on the film's own canvas. Everything else needs a twin, and a tablet has little
    // room for them.
    const ends=new Map<number,number>(),needs=new Set<number>()
    this.calls.forEach((c,i)=>{if((c.kind===Paint||c.kind===Size)&&c.on>=0)ends.set(c.on,i)})
    this.calls.forEach((c,i)=>{if(c.from>=0&&i<ends.get(c.from)!)needs.add(c.from)})
    for(const p of this.parts)if(p.open)needs.add(p.on)
    this.twins=sheets.map((s,i)=>{
      if(!s.c)return
      if(i===tape.root)return this.view
      if(!needs.has(i)){gone(s);return}
      const el=document.createElement('canvas');el.width=s.canvas.width;el.height=s.canvas.height
      return el.getContext('2d',s.c.getContextAttributes?.())!
    })
    this.facts=this.count()
  }
  private twin(on:number){return on<0?this.view:this.twins[on]}

  // ---- what belongs together
  private sort(){
    const {calls,parts,tape:{sheets,root}}=this,now:(Part|undefined)[]=[],shown=sheets[root].gl?-1:root
    const part=(on:number)=>{const p:Part={on,ops:[],open:on===shown,from:-1,used:[],masked:false,scale:1};parts.push(p);return p}
    const top=part(shown),of=(on:number)=>on===shown?top:now[on]??=part(on)
    const bound:number[]=[],group=new Map<number,number[][]>()
    calls.forEach((c,i)=>{
      if(c.kind===Size&&sheets[c.on]?.c){if(c.on!==shown)now[c.on]=undefined;return}
      if(c.kind===State){if(c.name==='globalCompositeOperation'&&masks.test(String(c.args[0]))&&c.on!==shown)of(c.on).masked=true;return}
      if(c.kind===Card){
        if(c.name==='bindFramebuffer'&&c.args[0]!==36008){bound[c.on]=(bound[c.on]??0)+1;group.get(c.on)?.push([])}
        return
      }
      // A canvas that was laid down and is painted on again: the next picture of it begins.
      const g=sheets[c.on]?.gl
      if(g&&now[c.on]?.used.length)now[c.on]=undefined
      if(c.name==='clearRect'&&c.on!==shown&&now[c.on]?.used.length&&this.whole(c))now[c.on]=undefined
      const p=of(c.on)
      // Painted on once more after it was laid down: only whole can it be shown at the right moment.
      if(p.used.length&&p.on!==shown)p.masked=true
      if(c.from>=0&&c.from!==c.on){this.carries[i]=parts.indexOf(of(c.from));of(c.from).used.push(i)}
      this.partOf[i]=parts.indexOf(p);p.ops.push(i)
    })
    // The passes of a WebGL picture. One that only lays a sheet over everything (light, blur,
    // colour) is no shape: it always works on what is there.
    for(const p of parts)if(sheets[p.on]?.gl){
      const wipes=p.ops.filter(i=>calls[i].kind===CardClear)
      p.ops=p.ops.filter(i=>calls[i].kind!==CardClear)
      const passes=new Map<number,number[]>();let bind=0,next=0
      const pass=(i:number)=>{for(;next<i;next++)if(calls[next].on===p.on&&calls[next].name==='bindFramebuffer')bind++;return bind}
      const wiped=new Map(wipes.map(i=>[i,pass(i)]))
      bind=next=0
      for(const i of p.ops){
        pass(i)
        if(calls[i].kind===CardDraw)passes.set(bind,[...passes.get(bind)??[],i])
      }
      const shapes=[...passes.values()].filter(list=>list.length>2||list.some(i=>points(calls[i])>6))
      const keep=new Set(shapes.flat())
      for(const [i,n] of wiped)if(shapes.includes(passes.get(n)!))this.ground.add(i)
      p.ops=p.ops.filter(i=>keep.has(i)||calls[i].kind===CardFeed)
    }
    // From the picture down: which layers are worth opening.
    const size=area(sheets[root].canvas)
    // Two canvases can be laid on each other in turn, so nothing is asked twice.
    const riches=new Map<Part,number>()
    const rich=(p:Part):number=>{
      const known=riches.get(p)
      if(known!==undefined)return known
      riches.set(p,0)
      let n=0
      for(const i of p.ops){const q=parts[this.carries[i]];n+=q&&calls[i].kind!==CardFeed?rich(q):sheets[p.on]?.gl?3:1}
      riches.set(p,n)
      return n
    }
    // Where nothing else would be left to see, a layer as large as the picture opens although holes are
    // cut into it on the way.
    let holes=false
    const visit=(p:Part)=>{
      for(const i of p.ops){
        const q=parts[this.carries[i]]
        if(!q||q.open||calls[i].kind===CardFeed)continue
        // How much of the picture it takes up in the end.
        q.scale=p.scale*q.used.reduce((sum,j)=>sum+(calls[j].covers??0),0)/size
        q.open=(!q.masked||holes&&q.scale>.5)&&rich(q)>=8&&q.scale>.008
        if(q.open)visit(q)
      }
    }
    visit(top)
    const shows=()=>parts.reduce((n,p)=>n+(p.open?p.ops.filter(i=>!parts[this.carries[i]]?.open).length:0),0)
    if(shows()<12){holes=true;for(const p of parts)if(p.open)visit(p)}
    const all=new Set(parts.filter(p=>p.open).flatMap(p=>p.ops))
    for(let i=0;i<calls.length;i++)if(all.has(i)&&!parts[this.carries[i]]?.open&&calls[i].kind!==CardFeed)this.seen.push(i)
  }
  private whole(c:Call){
    const {width,height}=this.tape.sheets[c.on].canvas,[x,y,w,h]=c.args as number[]
    return x<=0&&y<=0&&w>=width&&h>=height
  }
  private count():Facts{
    const {calls}=this,pictures=new Set<unknown>();let steps=0,card=0,triangles=0,texts=0
    for(const c of calls){
      if(c.kind===CardDraw){steps++;card++;triangles+=points(c)/3*many(c)}
      if(c.kind!==Paint||c.name==='clearRect'||c.on<0)continue
      steps++
      if(c.name==='fillText'||c.name==='strokeText')texts++
      // Painted before this picture: a file, or a canvas the film keeps.
      if(c.name==='drawImage'&&c.from<0)pictures.add(c.args[0])
    }
    return {steps,card,triangles,texts,pictures:pictures.size,layers:this.parts.filter(p=>p.on>=0&&!this.tape.sheets[p.on].gl&&p.on!==this.tape.root).length}
  }

  // ---- when each of them comes
  // `weights` in the order of `seen`.
  pace(weights:ArrayLike<number>,soft=.035){
    const {seen,parts,begins,ends,calls}=this
    let sum=0;for(let k=0;k<seen.length;k++)sum+=weights[k]
    let at=0
    for(let k=0;k<seen.length;k++){
      const i=seen[k],w=weights[k]/sum*(1-soft)
      begins[i]=at;ends[i]=at+Math.max(calls[i].kind===CardDraw?Math.min(soft,.004):soft,w);at+=w
    }
    // What carries a layer is there from the layer's first stroke. What is painted on a closed
    // layer is there when the layer is.
    const first=(p:Part):number=>{
      if(p.from>=0)return p.from
      p.from=never
      let least=never
      for(const i of p.ops){const q=parts[this.carries[i]];least=Math.min(least,q?.open?first(q):begins[i])}
      return p.from=least
    }
    const lay=(p:Part)=>{for(const i of p.ops){
      const q=parts[this.carries[i]]
      if(!q?.open)continue
      begins[i]=first(q);ends[i]=begins[i]+soft
      // A canvas without holes, laid over a picture that is already there, would hide it at once and
      // begin again in the dark. It comes in as slowly as it is painted.
      const over=p.ops.some(j=>j<i&&begins[j]<begins[i]-.02),{gl,c}=this.tape.sheets[q.on]
      if(over&&(gl??c)?.getContextAttributes?.()?.alpha===false)ends[i]=Math.max(ends[i],...q.ops.map(j=>ends[j]<never?ends[j]:0))
    }}
    for(const p of parts)if(p.open)lay(p)
    // In the reverse order, so that a layer inside a layer finds its time.
    for(let i=calls.length-1;i>=0;i--){
      const p=parts[this.partOf[i]]
      if(!p||p.open&&(begins[i]<never))continue
      const g=!!this.tape.sheets[calls[i].on]?.gl
      const when=p.open&&g?first(p):Math.min(never,...p.used.map(j=>begins[j]))
      begins[i]=ends[i]=when
    }
    this.at=-1
  }

  // ---- playing it
  // `one` is a call that is left out (0) or all there (1), whatever the time says.
  private play(p:number,after?:(i:number)=>void,one=-1,how=0){
    const back=this.borrow()
    try{this.run(p,after,one,how)}finally{back()}
  }
  // The film may use its context in between, to load what comes next, and finds it as it left it.
  private lent=false
  private borrow(){
    const cards=this.lent?[]:this.tape.sheets.filter(s=>s.gl),were=cards.map(s=>settingsOf(s.gl!)),was=this.lent
    this.lent=true
    return ()=>{cards.forEach((s,i)=>set(s.gl!,were[i]));this.lent=was}
  }
  private run(p:number,after:((i:number)=>void)|undefined,one:number,how:number){
    for(const s of this.tape.sheets)if(s.gl)set(s.gl,s.set!)
    const {calls,begins,ends,tape:{sheets}}=this
    let last=calls.length-1
    while(last>=0&&!(begins[last]<=p))last--
    const depth=new Map<C2,number>()
    // Each canvas begins as it was before the film's first call.
    this.twins.forEach((c,i)=>{if(c)this.fresh(c,sheets[i],i);if(c)depth.set(c,0)})
    if(!depth.has(this.view)){this.fresh(this.view);depth.set(this.view,0)}
    // The card's black is not yet painted, and shows as the page's own dusk until the end is near.
    const dusk=p>=1?0:1-Math.max(0,p),colour=new Map<number,unknown[]>(),target=new Map<number,unknown>()
    for(let i=0;i<=last;i++){
      const call=calls[i],{kind,fn,args}=call
      const c=this.twin(call.on)
      if(kind===State){
        if(!c)continue
        if(call.name==='save')depth.set(c,depth.get(c)!+1)
        else if(call.name==='restore')depth.set(c,Math.max(0,depth.get(c)!-1))
        fn.apply(c,args);continue
      }
      if(kind===Size){if(c){fn.apply(c.canvas,args);depth.set(c,0)}continue}
      const gl=sheets[call.on]?.gl
      if(kind===Card||kind===CardClear){
        if(call.name==='clearColor')colour.set(call.on,args)
        if(call.name==='bindFramebuffer'&&args[0]!==36008)target.set(call.on,args[1])
        const was=dusk&&this.ground.has(i)?colour.get(call.on) as number[]|undefined:undefined
        if(was&&call.name==='clear'&&Number(args[0])&16384&&was[0]+was[1]+was[2]<.02&&was[3]>.9){
          const [r,g,b]=target.get(call.on)?[.004,.0125,.022]:empty.map(v=>v/255)
          gl!.clearColor(r*dusk,g*dusk,b*dusk,1);fn.apply(gl,args);gl!.clearColor(was[0],was[1],was[2],was[3])
        }else fn.apply(gl,args)
        continue
      }
      if(kind===Paint&&!c)continue
      const from=begins[i],to=ends[i]
      if(!(from<=p))continue
      const some=i===one?how:to>from?Math.min(1,(p-from)/(to-from)+1e-6):1
      if(!some)continue
      if(kind===CardDraw)part(gl!,call,some)
      else if(kind===CardFeed){
        const twin=this.twin(call.from)
        if(twin&&this.parts[this.carries[i]]?.open)fn.apply(gl,args.map(a=>a===sheets[call.from].canvas?twin.canvas:a))
      }else this.lay(c!,call,some)
      after?.(i)
    }
    for(const [c,n] of depth)for(let i=n;i>=0;i--)c.restore()
  }
  private lay(c:C2,call:Call,some:number){
    const {fn}=call
    let {args}=call
    if(call.from>=0){const twin=this.twin(call.from);if(twin)args=[twin.canvas,...args.slice(1)]}
    if(some>=1||call.name==='clearRect'||call.name==='putImageData'||masks.test(c.globalCompositeOperation)){fn.apply(c,args);return}
    const was=c.globalAlpha
    c.globalAlpha=was*some*some*(3-2*some)
    fn.apply(c,args)
    c.globalAlpha=was
  }
  private fresh(c:C2,s?:Tape['sheets'][number],i=-1){
    const {width,height}=c.canvas
    if(s&&c!==this.view&&(width!==s.canvas.width||height!==s.canvas.height)){c.canvas.width=s.canvas.width;c.canvas.height=s.canvas.height}
    c.save()
    c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowColor='#0000';c.beginPath()
    if(c===this.view){c.fillStyle='rgb('+empty+')';c.fillRect(0,0,width,height)}
    else{
      c.clearRect(0,0,width,height)
      if(s?.before&&!this.blank.has(i))c.drawImage(s.before,0,0)
    }
    if(!s)return
    Object.assign(c,s.settings)
    c.setTransform(s.matrix);c.setLineDash(s.dash!)
  }
  // From the slider's 0 to 1 to the time of the calls, and how many of them have begun by then.
  private readonly warp=Float64Array.from({length:spans+1},(_,i)=>i/spans)
  private when(q:number){const at=Math.min(1,Math.max(0,q))*spans,i=Math.min(spans-1,Math.floor(at));return this.warp[i]+(this.warp[i+1]-this.warp[i])*(at-i)}
  begun(q:number){
    if(q>=1)return this.facts.steps
    const p=this.when(q);let n=0
    this.calls.forEach((c,i)=>{if((c.kind===CardDraw||c.kind===Paint&&c.name!=='clearRect'&&c.on>=0)&&this.begins[i]<p)n++})
    return n
  }
  show(q:number){
    if(q===this.at)return
    this.at=q
    if(q>=1){this.play(whole);return}
    this.look(this.when(q))
  }
  private look(p:number){
    // WebGL has no pen that could be made see-through. A plain sheet comes in as one picture
    // that turns into the next.
    const one=this.seen.find(i=>this.begins[i]<p&&p<this.ends[i]&&this.sheet.has(i))
    if(one===undefined){this.play(p);return}
    const {canvas}=this,spare=this.spare??=document.createElement('canvas'),some=(p-this.begins[one])/(this.ends[one]-this.begins[one])
    if(spare.width!==canvas.width||spare.height!==canvas.height){spare.width=canvas.width;spare.height=canvas.height}
    this.play(p,undefined,one,0)
    spare.getContext('2d',{alpha:false})!.drawImage(canvas,0,0)
    this.play(p,undefined,one,1)
    const c=this.view
    c.save();c.resetTransform();c.globalCompositeOperation='source-over';c.shadowColor='#0000'
    c.globalAlpha=(1-some)**2;c.drawImage(spare,0,0);c.restore()
  }

  // ---- how much each call changes
  // The picture is played once from end to end, with small copies on the way.
  *measure(){
    // Asking a context for all of its settings takes a while, so once for each stretch of the work.
    for(const steps=this.weigh();;){
      const back=this.borrow()
      try{if(steps.next().done)return}finally{back()}
      yield
    }
  }
  private *weigh(most=320):Generator<void>{
    const {seen,tape:{sheets}}=this,n=seen.length
    if(!n)return
    const flat=seen.filter(i=>!sheets[this.calls[i].on]?.gl),deep=seen.filter(i=>sheets[this.calls[i].on]?.gl)
    const weights=new Map<number,number>(),little=new Set<number>()
    const give=(of:number[],change:number)=>{for(const i of of){weights.set(i,worth(change)/of.length);if(change<.0011)little.add(i)}}
    // In order and all there: no step waits for another.
    this.pace(new Float32Array(n).fill(1),1e-6)
    // A layer that the film paints over from edge to edge has its last picture on it before the
    // first call. Then it begins empty here, or its end would be seen before its beginning.
    const old=sheets.map((_,i)=>i).filter(i=>sheets[i].before&&this.parts.some(p=>p.on===i&&p.open))
    for(const i of deep)if(points(this.calls[i])*many(this.calls[i])<=300)this.sheet.add(i)
    const thumbs=()=>{
      const el=document.createElement('canvas'),c=el.getContext('2d')!;let k=0
      el.width=cells*tw;el.height=Math.ceil((most+8)/cells)*th
      c.imageSmoothingQuality='medium'
      return {
        take(from:Canvas){
          c.drawImage(from as HTMLCanvasElement,k%cells*tw,Math.floor(k/cells)*th,tw,th);return k++
        },
        read(){
          const {data,width}=c.getImageData(0,0,el.width,el.height);el.width=el.height=0
          // Whether there is anything on it yet but one flat colour.
          const blank=(k:number)=>{
            const low=[255,255,255],high=[0,0,0]
            for(let y=0;y<th;y++)for(let x=0;x<tw;x++)for(let n=0,i=((Math.floor(k/cells)*th+y)*width+k%cells*tw+x)*4;n<3;n++){const v=data[i+n];if(v<low[n])low[n]=v;if(v>high[n])high[n]=v}
            return high.every((v,n)=>v-low[n]<14)
          }
          // Without a picture before it: how far it is from the empty canvas.
          return Object.assign((a:number,b:number,bare=empty)=>{
            let sum=0
            const at=(k:number,x:number,y:number)=>((Math.floor(k/cells)*th+y)*width+k%cells*tw+x)*4
            for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
              const i=a<0?-1:at(a,x,y),j=at(b,x,y)
              for(let n=0;n<3;n++)sum+=Math.abs((i<0?bare[n]:data[i+n])-data[j+n])
            }
            return sum/(765*tw*th)
          },{blank})
        }
      }
    }
    if(old.length){
      old.forEach(i=>this.blank.add(i));this.play(whole)
      const strip=thumbs()
      for(const i of old){strip.take(sheets[i].canvas);strip.take(this.twins[i]!.canvas)}
      const change=strip.read()
      old.forEach((i,k)=>{if(change(2*k,2*k+1)>.002)this.blank.delete(i);else gone(sheets[i])})
      yield
    }
    if(flat.length){
      const each=Math.max(1,Math.ceil(flat.length/most)),strip=thumbs(),stops:{of:number[],a:number,b:number,scale:number,bare:number[]}[]=[]
      const last=new Map<number,number>(),open=new Map<number,number[]>(),want=new Set(flat)
      this.play(whole,i=>{
        if(!want.has(i))return
        const on=this.calls[i].on,list=open.get(on)??[]
        open.set(on,list);list.push(i)
        if(list.length<each)return
        const k=strip.take(this.twin(on)!.canvas)
        stops.push({of:list.splice(0),a:last.get(on)??-1,b:k,scale:Math.min(1,this.parts[this.partOf[i]].scale),bare:this.twin(on)===this.view?empty:none});last.set(on,k)
      })
      // A few are left over at the end of each canvas. They belong to its last stop.
      for(const [on,list] of open)if(list.length){
        const i=list[0],k=strip.take(this.twin(on)!.canvas)
        stops.push({of:list,a:last.get(on)??-1,b:k,scale:Math.min(1,this.parts[this.partOf[i]].scale),bare:this.twin(on)===this.view?empty:none})
      }
      yield
      const change=strip.read()
      let dark=!deep.length
      for(const {of,a,b,scale,bare} of stops)if(!(dark&&=change.blank(b)))give(of,change(a,b,bare)*scale)
    }
    yield
    if(deep.length){
      // Nothing can be seen of a WebGL picture before it is finished, so it is made as often.
      const each=Math.max(1,Math.ceil(deep.length/48)),strip=thumbs(),stops:{of:number[],k:number}[]=[]
      const before=this.begins[deep[0]]
      this.play(before+2e-6);strip.take(this.canvas)
      for(let i=0;i<deep.length;i+=each){
        const of=deep.slice(i,i+each)
        this.play(this.ends[of.at(-1)!]);stops.push({of,k:strip.take(this.canvas)})
        if(i%4===3)yield
      }
      const change=strip.read()
      let dark=!flat.some(i=>i<deep[0])
      for(const {of,k} of stops)if(!(dark&&=change.blank(k))){
        const much=change(k-1,k)
        give(of,much)
        // A sky's dome, say. Half of it would look like a fault.
        if(much>.04)for(const i of of)if(points(this.calls[i])*many(this.calls[i])<60000)this.sheet.add(i)
      }
    }
    // Mostly by what changes, a little by the count, so that small strokes can be followed. What
    // changes nothing (a shape's shadow map, a test of depth) takes no time, and nothing takes for ever.
    // The smallest ones together have no more than a sixth of the time.
    let sum=0,some=0,small=0
    for(const [i,w] of weights){sum+=w;if(w)some++;if(little.has(i))small+=w}
    const less=Math.min(1,(sum-small)/5/(small||1)),all=sum-small+small*less,cap=Math.max(.09,2/some)
    this.pace(seen.map(i=>{const w=weights.get(i)??0;return w||!sum?Math.min(cap,.95*w*(little.has(i)?less:1)/(all||1)+.05/(some||n)):1e-7}))
    yield
    // That was reckoned call by call. Now the whole of it is looked through once, and time goes
    // where something is seen to happen. Nothing is on the canvas at first, and nobody waits for that.
    const strip=thumbs(),seenAt=(k:number)=>k/spans
    for(let k=0;k<=spans;k++){
      if(k===spans)this.play(whole);else this.look(seenAt(k))
      strip.take(this.canvas)
      if(k%6===5)yield
    }
    const change=strip.read(),worths:number[]=[]
    // It begins where something can be seen, and not with the first tenth of a sky coming out of the dark.
    const far=Array.from({length:spans+1},(_,k)=>change(0,k)),much=.15*Math.max(...far)
    const first=Math.max(1,far.findIndex((_,k)=>k&&!change.blank(k))),begin=Math.min(first+3,Math.max(first,far.findIndex(d=>d>=much)))
    for(let k=0;k<spans;k++)worths.push(k<begin?-1:change(k,k+1)**.8)
    const live=worths.filter(w=>w>=0),mean=live.reduce((a,b)=>a+b,0)/(live.length||1)||1
    const share=worths.map(w=>w<0?0:.04+Math.min(1.5,w/mean)),sum0=()=>share.reduce((a,b)=>a+b,0)||1
    // The eye wants something new about every second. So no single step, however large, may keep it
    // waiting longer than that.
    const by=share.map((_,k)=>{const m=(k+.5)/spans;return seen.findLast(i=>this.begins[i]<=m&&m<this.ends[i]&&this.ends[i]-this.begins[i]>1.5/spans)??-1})
    for(let turn=0;turn<4;turn++){
      const total=sum0()
      for(const i of new Set(by))if(i>=0){
        const all=share.reduce((n,w,k)=>n+(by[k]===i?w:0),0),less=.1*total/all
        if(less<1)by.forEach((j,k)=>{if(j===i)share[k]*=less})
      }
    }
    const total=sum0()
    // `share` says how long each stretch lasts. What is asked for is the other way round.
    let from=0,k=0
    for(let i=0;i<=spans;i++){
      const want=i/spans*total
      while(k<spans-1&&from+share[k]<want-1e-9)from+=share[k++]
      this.warp[i]=share[k]?(k+Math.min(1,(want-from)/share[k]))/spans:(k+1)/spans
    }
    this.warp[spans]=1
  }
  // What it holds, in bytes.
  get room(){return [...this.twins.map(c=>c?.canvas),this.spare,...this.tape.sheets.map(s=>s.before)].reduce((n,c)=>n+(c?area(c)*4:0),0)}
  // Whether the card has worked for it, on the film's own canvas.
  get borrowed(){return this.tape.sheets.some(s=>s.gl)}
  free(){
    for(const c of this.twins)if(c&&c!==this.view)c.canvas.width=c.canvas.height=0
    this.tape.sheets.forEach(gone)
    this.canvas.width=this.canvas.height=0
    if(this.spare)this.spare.width=this.spare.height=0
    this.calls.length=0
  }
}
function gone(s:Tape['sheets'][number]){if(s.before){s.before.width=s.before.height=0;s.before=undefined}}
// Corners, and how often the shape is drawn.
const points=({name,args}:Call)=>Number(name==='drawArrays'||name==='drawArraysInstanced'?args[2]:name==='drawRangeElements'?args[3]:args[1])
const many=({name,args}:Call)=>name==='drawArraysInstanced'?Number(args[3]):name==='drawElementsInstanced'?Number(args[4]):1
function part(gl:GL,{name,fn,args}:Call,some:number){
  if(some<1){
    args=args.slice()
    const copies=name==='drawArraysInstanced'?3:name==='drawElementsInstanced'?4:-1
    if(copies>0&&Number(args[copies])>8)args[copies]=Math.ceil(Number(args[copies])*some)
    else{
      const k=name==='drawArrays'||name==='drawArraysInstanced'?2:name==='drawRangeElements'?3:1
      args[k]=Math.max(3,Math.floor(Number(args[k])*some/3)*3)
    }
  }
  fn.apply(gl,args)
}
export type {Canvas}
