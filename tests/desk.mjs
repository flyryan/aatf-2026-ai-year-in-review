import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// Skunky at his desk, played on canvases that draw nothing. They write down what lands on
// them, under which clips, and what a canvas held at the moment it was laid on another.
const by=([A,B,C,D,E,F],[a,b,c,d,e,f])=>[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]
function canvas(width=1,height=1){
  const el={from:new Set(),drawn:[],getContext:()=>pen}
  const fresh=()=>({globalAlpha:1,globalCompositeOperation:'source-over',imageSmoothingQuality:'low',clips:[],m:[1,0,0,1,0,0]})
  let state=fresh(),kept=[],path
  const empty=()=>{el.from.clear();el.drawn.length=0}
  for(const [side,n] of Object.entries({width,height})){let size=n;Object.defineProperty(el,side,{get:()=>size,set(v){size=v;state=fresh();kept=[];empty()}})}
  const note=(how,what,[x,y,w,h]=[0,0,0,0],ink)=>{
    const [a,b,c,d,e,f]=state.m,at=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>[a*u+c*v+e,b*u+d*v+f])
    el.drawn.push({how,what,ink:ink?.colors?.join()??ink,held:what.drawn?{from:new Set(what.from),drawn:[...what.drawn]}:undefined,clips:state.clips,alpha:state.globalAlpha,m:state.m,left:Math.min(...at.map(p=>p[0])),right:Math.max(...at.map(p=>p[0]))})
  }
  const turn=(...m)=>{state.m=by(state.m,m)}
  const own={canvas:el,
    save(){kept.push({...state})},restore(){state=kept.pop()??state},
    translate:(x,y)=>turn(1,0,0,1,x,y),scale:(x,y)=>turn(x,0,0,y,0,0),rotate:a=>turn(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0),transform:turn,
    setTransform(...m){state.m=m},resetTransform(){state.m=[1,0,0,1,0,0]},
    getTransform(){const [a,b,c,d,e,f]=state.m;return {a,b,c,d,e,f,transformPoint:p=>({x:a*p.x+c*p.y+e,y:b*p.x+d*p.y+f})}},
    beginPath(){path=new Path2D()},rect(){},
    clip(p){state.clips=[...state.clips,p instanceof Path2D?p:path]},
    clearRect(x,y,w,h){if(w>=width&&h>=height)empty()},
    fill(p){note('fill',p instanceof Path2D?p.d:'')},
    fillRect(...at){note('shade','',at,state.fillStyle)},stroke(){note('line','',undefined,state.strokeStyle)},fillText(s){note('text',s)},measureText:()=>({width:10}),
    drawImage(im,...a){
      note('picture',im,a.length>4?a.slice(4):[a[0],a[1],a[2]??im.width,a[3]??im.height])
      el.from.add(im);im.from?.forEach(i=>el.from.add(i))
    }
  }
  const pen=new Proxy(own,{get:(_,k)=>k in own?own[k]:k in state?state[k]:/^create/.test(k)?()=>({colors:[],addColorStop(_,color){this.colors.push(color)}}):()=>{},set:(_,k,v)=>{state[k]=v;return true}})
  return el
}
globalThis.Path2D=class{constructor(d=''){this.d=d;this.points=[]} moveTo(...p){this.points.push(p)} lineTo(...p){this.points.push(p)}}
for(const k of ['arc','ellipse','rect','roundRect','closePath','quadraticCurveTo','bezierCurveTo','addPath'])Path2D.prototype[k]=()=>{}
globalThis.DOMPoint=class{constructor(x,y){this.x=x;this.y=y}}
globalThis.document={createElement:()=>canvas(),querySelector:()=>null}
// Two of the files use forms of TypeScript that Node does not take by itself.
const hooks=registerHooks({load:(url,context,next)=>/\/src\/(overture|january)\/\w+\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8').replace('{head,Gaze}','{head,type Gaze}'),{mode:'transform'})}:next(url,context)})
const [{Film},{Studio},{chest},{flight},{drawPress},{desk:september}]=await Promise.all(['overture/film','overture/studio','overture/arms','january/flight','february/press','september/entrance'].map(f=>import('../src/'+f+'.ts')))
hooks.deregister()

const all=new Map(),paints=new Proxy({},{get:(_,name)=>{
  const [width,height]=name==='arm'?[1130,592]:[1200,1200]
  return all.get(name)??all.set(name,{name,complete:true,width,height,naturalWidth:width,naturalHeight:height}).get(name)
}})
const arm=paints.arm,wide=[1920,1080],upright=[390,844],tall=[360,880]
const page={deskSheet(){},draw(){}}
function opening(){
  const room=new Studio(paints,page)
  return ([w,h],t,reduced=false)=>{
    const frame=canvas(w,h),film=Object.assign(Object.create(Film.prototype),{frame,c:frame.getContext(),page,room})
    film.frameAt(t,reduced)
    return frame.drawn
  }
}
const planes={prepare(){},draw(){},lead:t=>({x:400-60*t,y:300-60*t})}
const scenes={
  opening:(size,t)=>opening()(size,t),
  January([w,h],t){const el=canvas(w,h);flight(el.getContext(),w,h,t,false,paints,paints.newsroom,canvas(9,9),planes);return el.drawn},
  February([w,h],t){const el=canvas(w,h);drawPress(el.getContext(),w,h,t,false,paints,paints.workshop,paints.machine);return el.drawn},
  September([w,h],t){const el=canvas(w,h);september(el.getContext(),w,h,new Studio(paints,page),t,false,()=>{});return el.drawn}
}
// How the outline of his open notebook begins.
const papers={opening:'M183 581 Q209 546',January:'M401 491 L543 447',September:'M183 581 Q209 546'}
// At rest, counting or pointing, and at rest again.
const times={opening:[7,8.6,10.2,12,17,44],January:[.3,2.4,4,6],February:[1,8,12],September:[.2,1.5]}
const each=play=>{for(const [name,list] of Object.entries(times))for(const size of [wide,upright])for(const t of list)play(scenes[name](size,t),`${name}, ${size.join(' by ')} at ${t}`,name)}
// Pieces of his arm: from the picture itself, or from a canvas that holds nothing but him. The glass
// holds a small picture of the whole room, arm and all.
const his=d=>d.what===arm||!!d.held?.from.has(arm)&&!d.held.from.has(paints.head)
// While he counts the arm is put together on a canvas of its own. Its pieces, where they lie in the film.
const pieces=drawn=>drawn.filter(his).flatMap(d=>{
  const own=d.held?.drawn.filter(his)??[]
  return own.length>40?own.map(p=>({...p,left:p.left+d.left,alpha:p.alpha*d.alpha})):d
})

test('His far arm is in every picture of the desk, and as long as it should be',()=>{
  each((drawn,when)=>{
    const list=pieces(drawn),fur=list.filter(d=>d.what===arm).length
    assert.ok(fur>9,`${fur} pieces of the arm: ${when}`)
    assert.ok(list.length-fur>40,`${list.length-fur} pieces of the paw: ${when}`)
    assert.ok(list.every(d=>d.alpha===1),'he shows through it: '+when)
  })
})
test('At 10.2 seconds his finger is at the fifth terminal, and before and after it is far from it',()=>{
  for(const [t,close] of [[7,false],[10.2,true],[12,false]]){
    const room=new Studio(paints,page),el=canvas(...wide),[x]=room.draw(el.getContext(),...wide,t,false)
    const left=Math.min(...pieces(el.drawn).map(d=>d.left))
    if(close)assert.ok(Math.abs(left-x)<16,`${left-x} points from it`)
    else assert.ok(left-x>150,`${left-x} points from it at ${t}`)
  }
})
test('The lit paw lies over the captions while he counts, and never at another time',()=>{
  const play=opening()
  const over=(size,t,reduced)=>{
    const drawn=play(size,t,reduced),words=drawn.findLastIndex(d=>d.how==='text')
    return drawn.slice(words+1).filter(d=>d.held?.from.has(arm))
  }
  const [paw,...more]=over(wide,10.2)
  assert.ok(paw&&!more.length&&paw.alpha>.3&&paw.alpha<1)
  // It is taken out of the finished picture.
  assert.ok(paw.held.from.has(paints.studio)&&paw.held.from.has(paints.head))
  for(const t of [7,12,17,44]){
    assert.equal(over(wide,t).length,0,'a paw at '+t)
    // Also straight after the count.
    assert.equal(over(wide,10.2).length,1)
  }
  assert.equal(over(upright,10.2).length,0);assert.equal(over(wide,10.2,true).length,0)
})
test('He sits behind the desk: chest and scarf end at its back edge, and the arm comes over it',()=>{
  const alone=canvas();chest(alone.getContext(),0,0,[370,.16])
  const body=new Set(alone.drawn.filter(d=>d.how==='fill'&&d.what).map(d=>d.what))
  assert.ok(body.size>4)
  // The edge runs across the whole picture and hides all below it.
  const edge=clips=>clips.find(({points:[a,b,...rest]})=>rest.length===2&&a[0]<-500&&b[0]>1500&&rest.every(p=>p[1]<-1000))
  each((drawn,when)=>{
    const chests=drawn.filter(d=>body.has(d.what)),scarf=drawn.filter(d=>d.what===paints.torso)
    assert.ok(chests.length>=body.size&&scarf.length,'no chest: '+when)
    for(const d of [...chests,...scarf]){
      const line=edge(d.clips)
      assert.ok(line,'in front of the desk: '+when)
      const [[x,y],[u,v]]=line.points,at=y+(v-y)*(750-x)/(u-x)
      assert.ok(at>430&&at<515,`the edge is at ${at}: ${when}`)
    }
    const first=drawn.findIndex(his)
    assert.ok(first>drawn.findLastIndex(d=>body.has(d.what)),'the chest hides the arm: '+when)
    assert.ok(drawn.filter(his).every(d=>!edge(d.clips)),'the desk hides the arm: '+when)
  })
})
test('On no page does the edge of the desk, or its shade, run across his notebook',()=>{
  // What the chest paints only at a desk.
  const [free,behind]=[undefined,[370,.16]].map(desk=>{const el=canvas();chest(el.getContext(),0,0,desk);return el.drawn.filter(d=>d.ink).map(d=>d.how+d.ink)})
  const rim=new Set(behind.filter(i=>!free.includes(i)))
  assert.ok(rim.size>1)
  for(const [name,start] of Object.entries(papers))for(const size of [wide,upright,tall])for(const t of name==='opening'?[-1,...times[name]]:times[name]){
    const drawn=scenes[name](size,t),when=`${name}, ${size.join(' by ')} at ${t}`
    const page=drawn.findIndex(d=>d.how==='fill'&&d.what.startsWith(start)),last=drawn.findLastIndex(d=>rim.has(d.how+d.ink))
    assert.ok(page>0&&last>0,`${page}, ${last}: ${when}`)
    assert.ok(last<page,'it lies on the notebook: '+when)
  }
})
// The corners of a path that is made of M, L, H, V, Q and C.
function corners(d){
  const list=[]
  for(const [,k,rest] of d.matchAll(/([MLHVQC])([^A-Z]*)/g)){
    const n=(rest.match(/-?[\d.]+/g)??[]).map(Number),[x,y]=list.at(-1)??[]
    if(k==='H')for(const v of n)list.push([v,y])
    else if(k==='V')for(const v of n)list.push([x,v])
    else for(let i=k==='Q'?2:k==='C'?4:0;i<n.length;i+=k==='Q'?4:k==='C'?6:2)list.push([n[i],n[i+1]])
  }
  return list
}
test('However tall the page and however far he straightens up, he reaches down to the desk',()=>{
  const shapes=[[360,800],[390,844],[360,880],[430,932],[1194,2560],[1536,2048],[1024,768],[1920,1080]]
  const spans={opening:[[-1,-1],[6.9,17.8],[39.5,44.9]],January:[[0,7]],February:[[0,12]],September:[[0,2.8]]}
  for(const [name,list] of Object.entries(spans))for(const size of shapes)for(const [from,to] of list)for(let t=from;t<=to;t+=.1){
    const drawn=scenes[name](size,t),when=`${name}, ${size.join(' by ')} at ${t.toFixed(1)}`
    const rim=drawn.find(d=>d.how==='line'&&d.ink==='#1a100e')
    if(!rim)continue
    // His dark side, and the white front with its shade.
    const parts=drawn.filter(d=>d.how==='fill'&&/^M(604 342|616 334)/.test(d.what))
    assert.equal(parts.length,3,when)
    for(const d of parts){
      const [[x,y],[u,v]]=d.clips.at(-1).points,[k,,,,e,f]=rim.m,dx=(d.m[4]-e)/k,dy=(d.m[5]-f)/k
      // The two lowest corners, left and right.
      for(const [a,b] of corners(d.what).sort((p,q)=>q[1]-p[1]).slice(0,2)){
        const gap=y+(v-y)*(a+dx-x)/(u-x)-b-dy
        assert.ok(gap<0,`he ends ${gap.toFixed(1)} above the desk: ${when}`)
      }
    }
  }
})
test('However tall the page, his resting paw lies on the desk',()=>{
  for(const size of [[360,800],[360,808],[360,816],[360,826],[360,840],[360,860],[360,880],[390,844],[1536,2048],[1920,1080]])for(const [name,list] of [['opening',[7,12,17,40,42]],['September',[.2,1.5]]])for(const t of list){
    const drawn=scenes[name](size,t),when=`${name}, ${size.join(' by ')} at ${t}`
    const {m:[k,,,,e,f]}=drawn.find(d=>d.how==='line'&&d.ink==='#1a100e')
    // Each piece of a strip starts in the middle of it. The one furthest to the left is the first fingertip.
    const [x,y]=pieces(drawn).map(d=>[(d.m[4]-e)/k,(d.m[5]-f)/k]).sort((a,b)=>a[0]-b[0])[0]
    // The body was cut at the edge of the desk, and that cut runs along it.
    const [[a,b],[u,v]]=drawn.find(d=>/^M604 342/.test(d.what)).clips.at(-1).points,edge=b+(v-b)*(x-a)/(u-a)
    assert.ok(y-edge>0,`the fingertip ends ${(edge-y).toFixed(1)} above the desk: ${when}`)
  }
})
test('The glass sinks into the colour of the water, and the wall behind it does not',()=>{
  for(const size of [wide,upright])for(let t=4.13;t<4.6;t+=1/60){
    const tint=scenes.September(size,t).filter(d=>d.how==='shade'&&d.ink?.startsWith('#154a56'))
    assert.equal(tint.length,1)
    assert.ok(tint[0].clips.some(p=>p.d?.startsWith('M-64 0')),'it covers more than the glass at '+t.toFixed(2))
  }
})
