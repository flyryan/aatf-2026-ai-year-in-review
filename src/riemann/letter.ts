import remark from '../../art/riemann/remark.json' with {type:'json'}
import edit from '../../art/riemann/edit.json' with {type:'json'}
import {type C,type Point,ease,mix,sheet,paint,tint,type as text,windowed} from '../overture/paint.ts'
import {paperLight,inkAt,type PaperLight} from './paperLight.ts'
import {rand,sat} from '../stage/math.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import {emptied} from '../overture/kept.ts'

export const handle='@__alpoge__'
export const words=remark.phrases.map(p=>p.text).join(' ')

let grain:HTMLCanvasElement|undefined,weaving:Generator<void>|undefined
function* weave():Generator<void>{
  const c=sheet(256,256)
  c.fillStyle='#fffdf6';c.fillRect(0,0,256,256)
  c.fillStyle='#53340b0b'
  for(let i=1;i<=46000;i++){
    c.fillRect(rand(i*26)*256,rand(i*17)*256,.43+.68*rand(i*14),1.06)
    if(i%2000===0)yield
  }
  grain=c.canvas
}
// If a step fails, for instance because memory is short, the next picture begins anew.
function stepGrain(){
  const steps=weaving??=weave()
  weaving=undefined
  if(!steps.next().done)weaving=steps
}
function paper(){
  while(!grain)stepGrain()
  return grain
}

// Coordinates from page one in points. Only rebreak between phrases.
const runs=[
  {span:169,rows:[[[0,0],[1,72.269]],[[2,27.8],[3,116.734]],[[4,37.22],[5,79.36]]],
    height:47.9,base:16.5,advance:18.5},
  {span:114,rows:[[[0,22.05]],[[1,8.62]],[[2,0],[3,88.934]],[[4,9.52],[5,51.66]]],
    height:64.3,base:29.44,advance:17.42}
]
const forms:Path2D[]=[]
function note(c:C,x:number,y:number,width:number,narrow:boolean,light:number,lightAt?:ReturnType<typeof inkAt>){
  const {span,height,rows,advance,base}=runs[narrow?1:0]
  const k=width/span
  const a=x-width/2,b=y-(height*.5-8.6)*k
  c.save()
  c.translate(a,b);c.scale(k,k)
  c.fillStyle=light===1?'#fff':'#000'
  for(const [j,row] of rows.entries())for(const [i,u] of row){
    c.save();c.translate(u,j*advance)
    const path=forms[i]??=new Path2D(remark.phrases[i].d)
    if(lightAt)c.fillStyle=lightAt(a+u*k,b+j*advance*k,k)
    c.fill(path)
    c.restore()
  }
  c.restore()
  const index=narrow?2:1
  // The superscript "1" is the source of the following light.
  const marker:Point=[a+(rows[index][0][1]+84.25)*k,b+(index*advance-5.7)*k]
  return {marker,creditY:y+(base+22)*k}
}

const aspect=(portrait:boolean)=>portrait?.724:.483
let stock:{portrait:boolean,light:PaperLight}|undefined
let making:{portrait:boolean,steps:Generator<void,PaperLight>}|undefined
emptied(()=>{grain=weaving=stock=making=undefined})
// The paper is worked out before the letter needs it, one step a picture.
export function stepPaper(portrait:boolean){
  if(stock?.portrait===portrait)return
  if(!grain){stepGrain();return}
  const mine=making?.portrait===portrait?making:{portrait,steps:paperLight(aspect(portrait),(c,x,y,w)=>note(c,x,y,w*.844,portrait,1))}
  making=undefined
  const {done,value}=mine.steps.next()
  if(done)stock={portrait,light:value}
  else making=mine
}
// After a jump there is no time for steps: what is missing is done at once.
export function preparePaper(portrait:boolean){
  while(stock?.portrait!==portrait)stepPaper(portrait)
  return stock.light
}
// Needed from the blackout until the letter is all light, and by nobody who jumps out of there.
export function releasePaper(time=Infinity){if(time>=settled||time<edit.cuts.black)stock=making=undefined}

function post(c:C,w:number,h:number){
  // This is an attributed excerpt, no fabricated profile or engagement.
  const x=-w/2,y=-h/2,u=w/650
  c.save()
  c.translate(x,y);c.scale(u,u)
  text(c,'Scott Armstrong',0,-132,34,'#f4f7f9','700 Work')
  text(c,'@scottnarmstrong',0,-97,27,'#a8b5c1','500 Work')
  text(c,handle,0,-32,42,'#42aff7','500 Work')
  c.font='500 42px Work'
  text(c,'ftw ?',c.measureText(handle).width+12,-32,42,'#f5f7fc','500 Work')
  c.translate(617,-130);c.scale(1.76,1.76)
  paint(c,'M2 1H8.45L14 8.5L20.7 1H22.7L14.92 9.7L23.9 22.5H17.48L11.37 14.1L3.85 22.5H1.9L10.5 12.9ZM5 2.55L18.19 20.95H20.8L7.62 2.55Z','#f6fafc')
  c.restore()
  text(c,'November 20, 2026',x,h/2+53*u,29*u,'#bbc5d2','500 Work')
  line(c,[x,h/2+80*u],[-x,h/2+80*u],1.1*u,'#35404a')
}

// Keep the filmmaker’s time cue above the quoted post. On square screens
// allow room for the extra line of the note and for the original date.
export function announcement({w,h,portrait}:View){
  const start=Math.min(696,w*.846,h*(portrait?.658:.808))
  const ratio=aspect(portrait)
  const top=h*.544-start*(ratio/2+159/650)
  return {start,ratio,when:top-start*.083,width:start*.844,x:w*.5,y:h*.544}
}

// The chirp leads the post. The paper gives way to white lettering
// over 3.5 seconds, at a constant rate across the whole page.
const {post:sent,letter:turn,spark}=edit.cuts
export const settled=edit.hold.at
const startFade=settled-3.5
export const arrival=(t:number)=>ease(sent+2/60,sent+.35,t)
export function exposure(t:number){
  const white=sat((t-startFade)/(settled-startFade))
  return {
    post:1-ease(startFade,turn+.17,t),
    paper:1-white,white,
    by:windowed(t,settled+1,settled+2.17,spark-.64,spark+.2)
  }
}
// Once the attribution settles, take a separate seven seconds to lean
// toward the footnote. The camera stays locked through the whole fade.
export function framing(v:View,t:number){
  const a=announcement(v)
  const u=ease(settled+2.17,spark-.7,t)
  const target=Math.min(v.w*(v.portrait?.834:.605),v.h*(v.portrait?.7:1.066))
  const width=a.width*(Math.max(1,target/a.width)**u)
  return {...a,width,y:mix(a.y,.461*v.h,u)}
}
export function letter(c:C,v:View,t:number){
  const {w,h,portrait}=v
  const {start,ratio,when,width,x,y}=framing(v,t)
  const q=exposure(t)
  const beat=t-spark
  const next=ease(-1.08,1.32,beat)*(1-ease(1.85,2.72,beat))
  const H=start*ratio
  const a=arrival(t)
  dissolve(c,ease(edit.cuts.later,edit.cuts.later+.56,t)*q.post,()=>{
    text(c,'36 days later…',x,when,start*.051,'#ffd27c','600 Jet','center')
  })
  dissolve(c,a*q.post,()=>{
    c.translate(x,y);post(c,start,H)
  })
  const flakes=q.white>0&&q.white<1?preparePaper(portrait):null
  if(q.paper>0)dissolve(c,a,()=>{
    const rect=new Path2D()
    rect.roundRect(x-start/2,y-H/2,start,H,15.2)
    c.fillStyle=c.createPattern(paper(),'repeat')!
    c.fill(rect)
    c.fillStyle=tint(c,w,0,w*.38,h,'#decba325','#fffafe58','#e7c58c22')
    c.fill(rect)
    flakes?.page(c,x,y,start,H,q.white)
  })
  c.save()
  c.globalAlpha=a*(1-ease(-.67,.85,beat))
  flakes?.dust(c,x,y,start,H,q.white)
  const ink=flakes?inkAt(c,x,y,start,H,q.white):undefined
  const {marker,creditY}=note(c,x,y,width,portrait,q.white,ink)
  dissolve(c,q.by,()=>{
    const em=portrait?Math.min(width*.064,46):Math.min(width*.047,43)
    const top=Math.min(creditY,h*.787)
    text(c,'Levent Alpöge',x,top,em,'#fff','700 Gotham','center')
    text(c,'Anthropic',x,top+em*1.16,em*.67,'#eee','500 Jet','center')
  })
  c.restore()
  if(next>0){
    const flow=ease(.21,2.12,beat),sx=mix(marker[0],w*.5,flow),sy=mix(marker[1],h*.5,flow)
    c.save()
    c.globalCompositeOperation='screen'
    c.globalAlpha=next
    halo(c,sx,sy,next*205,next*215)
    halo(c,sx,sy,next*358,next*13,'white')
    sparkle(c,sx,sy,5+next*35,.37*(1-next))
    const length=h*ease(.96,2.2,beat)
    const g=tint(c,0,sy-length,0,sy+length,'#fff6b600','#ffd56a','#ffffd4','#ffedab','#fffaae00')
    for(const [r,a] of [[26,.048],[9,.13],[2,1]])dissolve(c,a,()=>line(c,[sx,sy-length],[sx,sy+length],r,g))
    c.restore()
  }
}
