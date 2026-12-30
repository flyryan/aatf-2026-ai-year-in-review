import {Mesh,PlaneGeometry,ShaderMaterial,type IUniform,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {carry} from '../year/letters.ts'
import {noise} from '../world/glsl.ts'
import {lasts} from '../timing.ts'
import {sat,smooth} from '../../stage/math.ts'
import {upright} from '../shape.ts'

// Ryan's own title and company. Change them here.
export const title='Director of AI Strategy and Innovation, Service Ops'
export const company={name:'TrendAI',logo:'ending/names/trendai.svg'}
// The makers' own wordmarks, from the light files they hand out, with fewer digits.
// Their rules: the whole file with the air it has around it, no other colour, no other
// shape, no effect, and OpenAI's never together with its symbol.
// `size` is the file's own, `caps` says where in it the capitals begin and stand,
// in parts of its height. Both are set by their capitals.
export interface Mark{file:string,size:readonly [number,number],caps:readonly [number,number]}
export const makers:Record<string,Mark>={
  OpenAI:{file:'ending/names/openai.svg',size:[1212,542],caps:[.3393,.6621]},
  Anthropic:{file:'ending/names/anthropic.svg',size:[590,68],caps:[.0294,.9706]}
}

// The names, set like the titles of a film: one thing at a time, much air,
// nothing that moves for its own sake.
// `|` begins a new row, `~` a small remark that belongs to this one name.
export interface Entry{role:string,name:string,by?:string}
export interface Card{
  id:string
  // On the station's clock: when it comes, and when it has gone.
  from:number,to:number
  head?:Entry
  lines?:string[]
  entries?:Entry[]
  // One more, centred under the others.
  foot?:Entry
  columns?:number
  badge?:boolean
}
// Seconds for each card, on the beat. The tools stand for a moment, then they
// are the first lines of the roll (roll.ts), and that has all the others.
const news=6.4
export const plan:readonly (readonly [string,number])[]=[['ryan',6.4],['astra',5.6],['claude',5.6],['tools',lasts.names-17.6-news],['source',news]]
// The last card does not wait until the picture is empty: it takes over while
// the last line of the roll is still at `rest`, in parts of the picture's height.
export const roll={from:19.2,to:lasts.names-news,rest:.27}
// Where type fades out above and comes up out of the light below, in parts of
// the picture's height.
export const edges=(phone:boolean)=>phone?[.066,.115,.845,.905] as const:[.066,.118,.82,.89] as const
const what:Record<string,Omit<Card,'id'|'from'|'to'>>={
  ryan:{head:{role:'Idea, choice of stories, direction, final word',name:'Ryan Duff'}},
  astra:{head:{role:'',name:'GPT-6.3 Astra',by:'OpenAI'},lines:['Film, code, animation and score,|from the opening through December’s first full cut','“The City That Answered”,|given six hours to make it on its own']},
  claude:{head:{role:'',name:'Claude Opus 5.6',by:'Anthropic'},lines:['From December 22 on, including June’s railway yard|and eight December stories','“Fourteen Lines”,|given six hours to make it on its own','Landing and credits']},
  tools:{columns:2,entries:[{role:'Paintings',name:'Nano Banana 3',by:'Google'},{role:'June’s railway yard',name:'GPT Image 2.5',by:'OpenAI'},
    {role:'Motion studies',name:'Seedance 2.5 and 2.6',by:'ByteDance'},{role:'Camera plans, windmill mechanism, whale',name:'Blender'}],
    foot:{role:'Optimization',name:'GPT-6.3 Astra|and Claude Opus 5.6'}},
  source:{badge:true}
}
export const cards:Card[]=[]
// At each change the old card goes, and only when it is gone the next one comes.
// All of it takes a third of a second: a card can be read for 85 % of its time.
export const turn=(card:Card,t:number)=>({show:sat((t-card.from+.08)/.30),gone:smooth(card.to-.24,card.to-.08,t)})
{
  let t=0
  for(const [id,long] of plan){cards.push({id,from:t+(id==='ryan'?.56:id==='source'?-.05:0),to:t+long-(id==='source'?.32:0),...what[id]});t+=long}
  cards.forEach((c,i)=>{if(cards[i+1])c.to=cards[i+1].from})
  if(Math.abs(t-lasts.names)>.01)console.error('The cards do not fill the station')
}
// Sizes of type on the first three cards, in units of the picture, and the red
// line's thickness in metres, and how wide the company's mark is. The person's own
// card stays quiet: the name is about half as large as those of the two models.
export const sizes={
  ryan:{wide:{name:40,role:17,title:20,red:.022,logo:122},phone:{name:25,role:14.5,title:16.5,red:.017,logo:88}},
  model:{wide:{name:80,by:21,line:25},phone:{name:42,by:16,line:18}}
}
// Capitals of a maker's wordmark, in parts of `by`. In type they would be .73, and
// they are hardly larger. Between them and the tail of a p in the name there is more
// than half their height of air.
const caps=.76,tail=.2,air=.6
// The whole file of a wordmark in the picture, under a name of size `big` on the line `base`.
export function markAt({size:[a,b],caps:[top,foot]}:Mark,mid:number,base:number,big:number,by:number){
  const high=by*caps/(foot-top),wide=high*a/b
  return {left:mid-wide/2,top:base+big*tail+by*caps*air-top*high,wide,high}
}
// How the cards of both models are set, in pixels: they begin at the same height
// and are of one size. In a very wide picture the longest of them needs more
// height than there is above the hill of covers. There both move up a little and
// get a little smaller, so that the last line stands where it does at 16:9.
const foot=.5985,highest=.075
export function modelAt(w:number,h:number,rows:number,breaks:number){
  const phone=upright(w,h),size=sizes.model[phone?'phone':'wide'],lay=(u:number)=>{
    const big=size.name*u,line=size.line*u,step=line*1.36,gap=line*(phone?.95:.85)
    // From the top of the name to the lowest letter, and from there to its base.
    const cap=big*.73,by=big*.52,first=by+big*(phone?.62:.6)
    return {big,by:size.by*u,line,step,gap,cap,first,tall:cap+first+rows*step-step*.3+breaks*gap+line*.22}
  }
  const u=unit(w,h),H=Math.round(h*(phone?.61:.60)),k=Math.min(1,(foot-highest)*h/lay(u).tall),q=lay(u*k)
  return {...q,top:phone?H*.235+q.big*.8:Math.min(H*.16+q.big*.8,foot*h-q.tall+q.cap)}
}
const site='news.aatf.ai'
export const promise='2027, one day at a time.'
const cream='#fff8e4',gold='#ffd176',quiet='#c9c7bd'
export interface Painted{canvas:HTMLCanvasElement,left:number,top:number,under?:[number,number,number,number],logo?:Painted,light?:number}
export interface Marks{badge:HTMLImageElement,logo:HTMLImageElement,makers:Record<string,HTMLImageElement>}
// Two lines as even as they come, never one that ends in a small word.
function even(c:CanvasRenderingContext2D,s:string,font:string){
  c.font=font;const words=s.split(' '),cuts=words.slice(1).map((_,i)=>{
    const a=words.slice(0,i+1).join(' '),b=words.slice(i+1).join(' ')
    return {a,b,wide:Math.max(c.measureText(a).width,c.measureText(b).width)*(words[i].length<4?1.35:1)*(i===0||i===words.length-2?1.5:1)}
  })
  const best=cuts.reduce((p,q)=>q.wide<p.wide?q:p);return [best.a,best.b]
}
// The last card, measured once for the picture and for the link over it.
// Upright, the longest card needs 740 units of height: less on a tablet, or on a
// phone whose browser shows its bars.
export const unit=(w:number,h:number)=>upright(w,h)?Math.min(w/390,h/740):Math.min(w/1280,h/640)
export const above=(phone:boolean)=>phone?.045:.0
export function sourceAt(w:number,h:number){
  const phone=upright(w,h),u=unit(w,h),d=(phone?112:100)*u,big=(phone?50:92)*u,y=h*(phone?.18:.145)
  const line=y+d/2+(phone?44:46)*u,base=line+big*1.10,next=base+(phone?40:50)*u
  return {phone,u,d,big,badge:y,line,base,next,end:above(phone)+(next+(phone?13:16)*u)/h}
}
// Everything in pixels of the picture, so that type is never resampled much.
export function* paintCard(card:Card,w:number,h:number,{badge,logo,makers:wordmarks}:Marks,now:boolean):Generator<Step,Painted>{
  const phone=upright(w,h),c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
  const u=unit(w,h),font=(f:string,px:number)=>f.replace(' ',' '+px+'px ')+', Jet, sans-serif'
  const H=Math.round(h*(phone?.61:.60)),mid=w/2
  // A little more than that, for the tail of a g in the last row.
  c.canvas.width=w;c.canvas.height=H+Math.ceil(16*u)
  const put=(s:string,x:number,y:number,f:string,px:number,color:string,align:CanvasTextAlign='center',track=0)=>{
    c.font=font(f,px);c.fillStyle=color;c.textAlign=align;c.letterSpacing=track*px+'px'
    c.fillText(s,align==='center'?x+track*px/2:x,y);return c.measureText(s).width
  }
  c.textBaseline='alphabetic';c.imageSmoothingQuality='high'
  let under:Painted['under'],mark:Painted|undefined
  if(card.id==='ryan'){
    const size=sizes.ryan[phone?'phone':'wide'],big=size.name*u,small=size.title*u,y=h*(phone?.255:.292)
    const wide=put('Ryan Duff',mid,y,'700 Gotham',big,cream,'center',-.01)
    const words=phone?['Idea, choice of stories,','direction, final word']:[card.head!.role]
    words.forEach((s,i)=>put(s,mid,y-big*.73-(phone?15:23)*u-(words.length-1-i)*size.role*u*1.5,'500 Jet',size.role*u,gold))
    under=[mid-wide*.5,mid+wide*.5,y+big*.30,size.red]
    const rows=phone?even(c,title,font('500 Work',small)):[title]
    let v=y+big*.30+(phone?35:39)*u
    for(const r of rows){put(r,mid,v,'500 Work',small,cream);v+=small*1.42}
    // The company's own mark, as it is, with air around it.
    const across=size.logo*u,tall=across*190/935,m=document.createElement('canvas'),pad=2
    m.width=Math.ceil(across)+2*pad;m.height=Math.ceil(tall)+2*pad
    const left=Math.round(mid-across/2)-pad,top=Math.round(v-small*1.42+tall*1.05+(phone?8:10)*u)
    m.getContext('2d')!.drawImage(logo,pad,pad,across,tall)
    mark={canvas:m,left,top}
  }else if(card.badge){
    const q=sourceAt(w,h)
    c.drawImage(badge,mid-q.d/2,q.badge-q.d/2,q.d,q.d)
    put('AI News Daily',mid,q.line,'700 Gotham',(phone?25:33)*u,cream)
    put(site,mid,q.base,'900 Gotham',q.big,gold,'center',-.012)
    put(promise,mid,q.next,'700 Gotham',(phone?20.5:28)*u,cream)
  }else if(card.head){
    const small=sizes.model[phone?'phone':'wide'].line*u,rowsOf=(lines:string[])=>lines.map(l=>phone?wrap(c,l.replace('|',' '),font('500 Work',small),w*.88):l.split('|'))
    // The longest card of this kind sets the size and the height of them all.
    const all=cards.filter(k=>k.lines).map(k=>rowsOf(k.lines!)),count=(r:string[][])=>r.flat().length*100+r.length
    const most=all.reduce((a,b)=>count(b)>count(a)?b:a),q=modelAt(w,h,most.flat().length,most.length-1)
    let y=q.top
    put(card.head.name,mid,y,'900 Gotham',q.big,cream,'center',-.015)
    const by=card.head.by!,at=markAt(makers[by],mid,y,q.big,q.by),left=Math.floor(at.left)-1,over=Math.floor(at.top)-1,m=document.createElement('canvas')
    m.width=Math.ceil(at.left+at.wide)+1-left;m.height=Math.ceil(at.top+at.high)+1-over
    const d=m.getContext('2d')!;d.imageSmoothingQuality='high'
    d.drawImage(wordmarks[by],at.left-left,at.top-over,at.wide,at.high)
    mark={canvas:m,left,top:over,light:1}
    y+=q.first
    for(const r of rowsOf(card.lines!)){for(const s of r){y+=q.step;put(s,mid,y-q.step*.3,'500 Work',q.line,cream)}y+=q.gap}
  }else{
    const list=card.entries!,cols=phone?1:card.columns!,tiny=card.id!=='tools'
    const role=(phone?14.5:20)*u,name=(tiny?phone?20.5:28:phone?29:42)*u,by=(phone?14.5:20)*u,lead=name*1.2
    const rowsOf=(e:Entry)=>e.name.split('|')
    const highOf=(e:Entry)=>role*1.3*(phone&&e.role.includes('|')?1:1)+rowsOf(e).length*lead+(e.by?by*1.5:0)
    const rowCount=Math.ceil(list.length/cols),gapY=(tiny?phone?19:38:phone?17:28)*u
    const tall=Array.from({length:rowCount},(_,r)=>Math.max(...list.slice(r*cols,r*cols+cols).map(highOf)))
    const foot=card.foot,footName=name*(phone?.80:.72),footRows=foot?phone?rowsOf(foot):[foot.name.replace('|',' ')]:[],footHigh=foot?gapY+role*1.3+footRows.length*footName*1.2:0
    let y=(H-tall.reduce((a,b)=>a+b+gapY,-gapY)-footHigh)*(phone?.62:.6)
    for(let r=0;r<rowCount;r++){
      for(let k=0;k<cols&&r*cols+k<list.length;k++){
        // Two columns lean against the middle, like the two sides of a book.
        const e=list[r*cols+k],left=cols===1?mid:mid+(k?1:-1)*26*u,align:CanvasTextAlign=cols===1?'center':k?'left':'right'
        let v=y+role
        put(e.role.replace('|',' '),left,v,'500 Jet',role,gold,align)
        for(const row of rowsOf(e)){
          v+=lead
          const [s,note]=row.split('~')
          if(!note){put(s,left,v,'700 Gotham',name,cream,align);continue}
          // Name and remark side by side, together where the name alone would stand.
          const wide=(t:string,f:string,px:number)=>{c.font=font(f,px);c.letterSpacing='0px';return c.measureText(t).width}
          const a=wide(s,'700 Gotham',name),gap=name*.32,all=a+gap+wide(note,'500 Work',by),x=align==='right'?left-all:align==='left'?left:left-all/2
          put(s,x,v,'700 Gotham',name,cream,'left');put(note,x+a+gap,v,'500 Work',by,quiet,'left')
        }
        if(e.by)put(e.by,left,v+by*1.55,'500 Work',by,quiet,align)
      }
      y+=tall[r]+gapY
    }
    if(foot){
      let v=y+role;put(foot.role,mid,v,'500 Jet',role,gold)
      for(const s of footRows){v+=footName*1.2;put(s,mid,v,'700 Gotham',footName,cream)}
    }
  }
  if(!now)yield 'work'
  return {...trim(c,Math.round(10*u)),under,logo:mark}
}
// Only the part with type on it goes to the card.
function trim(c:CanvasRenderingContext2D,pad:number){
  const {width:w,height:h}=c.canvas,d=new Uint32Array(c.getImageData(0,0,w,h).data.buffer)
  let l=w,r=0,t=h,b=0
  for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++)if(d[i]>>>24>2){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;b=y}
  // A picture too small for type has none on it.
  if(r<l||b<t){l=t=0;r=b=1}
  l=Math.max(0,l-pad);t=Math.max(0,t-pad);r=Math.min(w,r+pad);b=Math.min(h,b+pad)
  const o=document.createElement('canvas');o.width=Math.max(1,r-l);o.height=Math.max(1,b-t)
  o.getContext('2d')!.drawImage(c.canvas,-l,-t)
  return {canvas:o,left:l,top:t}
}
function wrap(c:CanvasRenderingContext2D,s:string,font:string,limit:number){
  c.font=font
  const fill=(limit:number)=>{
    const out:string[]=[];let line=''
    for(const word of s.split(' ')){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>limit){out.push(line);line=word}else line=next}
    return [...out,line]
  }
  // As narrow as it gets in the same number of lines: they come out even.
  let best=fill(limit)
  for(let k=.96;k>.5;k-=.04){const next=fill(limit*k);if(next.length>best.length)break;best=next}
  return best
}
// Where the address stands on the last card, while it can be read.
export function addressOnCard(t:number,w:number,h:number){
  const card=cards[cards.length-1]
  if(t<card.from||t>card.to-.2)return
  const q=sourceAt(w,h),c=document.createElement('canvas').getContext('2d')!
  c.font='900 '+q.big+'px Gotham, sans-serif';c.letterSpacing=-.012*q.big+'px'
  return {x:.5,y:above(q.phone)+(q.base-q.big*.36)/h,width:c.measureText(site).width/w,height:q.big*.82/h}
}
export interface Board{
  readonly painted:Painted
  readonly meshes:Mesh<PlaneGeometry,ShaderMaterial>[]
  // `lift` pixels higher, for the card that goes along with the roll.
  set(show:number,gone:number,push:number,bright?:number,lift?:number):void
  dispose():void
}
// Type stands on the picture itself, at the distance where the lens is sharp,
// in the layer that the lens leaves alone. A mark keeps its colours: it only
// comes and goes.
export function* board(kit:Kit,painted:Painted,w:number,h:number,distance:number,now:boolean):Generator<Step,Board>{
  const top=above(upright(w,h))*h
  const one=({canvas,left,top:up,light=.9}:Painted,map:Texture,mark:boolean)=>{
    const over=up+top,box=[(left+canvas.width/2)/w*2-1,1-(over+canvas.height/2)/h*2,canvas.width/w*2,canvas.height/h*2]
    const u:Record<string,IUniform>={map:{value:map},show:{value:0},gone:{value:0},push:{value:0},bright:{value:1},far:{value:distance},reach:kit.air.reach,size:kit.air.size,box:{value:box},lift:{value:0},light:{value:light},fade:{value:edges(upright(w,h)).slice(0,2)}}
    const material=new ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`uniform float far;uniform float reach;uniform float push;uniform vec2 size;uniform vec4 box;uniform float lift;varying vec2 at;varying float wide;varying float top;
        void main(){at=uv;vec2 p=(box.xy+position.xy*box.zw)*(1.+push);wide=p.x*.5;p.y+=lift*2.;top=.5-p.y*.5;
          gl_Position=projectionMatrix*vec4(p.x*far*reach*size.x/size.y,p.y*far*reach,-far,1.);}`,
      fragmentShader:mark?`uniform sampler2D map;uniform float show;uniform float gone;uniform float light;varying vec2 at;
        void main(){vec4 s=texture2D(map,at);gl_FragColor=vec4(s.rgb*light,s.a*smoothstep(.45,.95,show)*(1.-gone));}`
      :`uniform sampler2D map;uniform float show;uniform float gone;uniform float bright;uniform float lift;uniform vec2 fade;varying vec2 at;varying float wide;varying float top;${noise}
        void main(){
          vec4 s=texture2D(map,at);
          float k=smoothstep(0.,.5,show*1.5-abs(wide)*.9-.1*value(at*vec2(40.,9.)));
          float a=s.a*k*(1.-gone)*(lift>0.?smoothstep(fade.x,fade.y,top):1.);
          gl_FragColor=vec4(s.rgb*(.86+.9*(1.-smoothstep(.0,.6,show*1.5-abs(wide)*.9-.35)))*bright,a);
        }`})
    const mesh=new Mesh(new PlaneGeometry(),material);mesh.frustumCulled=false;mesh.renderOrder=70;mesh.layers.set(3)
    return {mesh,u}
  }
  // The mark's texture may still be on its way when the station is dropped.
  const maps:Texture[]=[],whole=[painted,...painted.logo?[painted.logo]:[]]
  try{for(const p of whole)maps.push(yield* carry(kit,p.canvas,false,now))}
  finally{if(maps.length<whole.length)for(const m of maps)m.dispose()}
  const all=whole.map((p,i)=>one(p,maps[i],i>0))
  return {painted,meshes:all.map(a=>a.mesh),
    set(show,gone,push,bright=1,lift=0){for(const {mesh,u} of all){mesh.visible=show>.001&&gone<.999&&lift<h;u.lift.value=lift/h;u.show.value=show;u.gone.value=gone;u.push.value=push;u.bright.value=bright}},
    dispose(){for(const {mesh,u} of all){mesh.geometry.dispose();mesh.material.dispose();u.map.value.dispose()}}}
}
