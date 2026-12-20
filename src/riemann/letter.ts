import remark from '../../art/riemann/remark.json' with {type:'json'}
import {type C,type Point,ease,mix,sheet,paint,tint,type as text,windowed} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'

export const handle='@__alpoge__'
export const words=remark.phrases.map(p=>p.text).join(' ')

let grain:HTMLCanvasElement|undefined
function paper(){
  if(grain)return grain
  const c=sheet(256,256)
  c.fillStyle='#fffdf6';c.fillRect(0,0,256,256)
  c.fillStyle='#53340b0b'
  for(let i=1;i<=46000;i++)c.fillRect(rand(i*26)*256,rand(i*17)*256,.43+.68*rand(i*14),1.06)
  return grain=c.canvas
}

// Coordinates from page one in points. Only rebreak between phrases.
const runs=[
  {span:169,rows:[[[0,0],[1,72.269]],[[2,27.8],[3,116.734]],[[4,37.22],[5,79.36]]],
    height:47.9,base:16.5,advance:18.5},
  {span:114,rows:[[[0,22.05]],[[1,8.62]],[[2,0],[3,88.934]],[[4,9.52],[5,51.66]]],
    height:64.3,base:29.44,advance:17.42}
]
const forms:Path2D[]=[]
function note(c:C,x:number,y:number,width:number,narrow:boolean,light:number){
  const {span,height,rows,advance,base}=runs[narrow?1:0]
  const k=width/span
  const a=x-width/2,b=y-(height*.5-8.6)*k
  c.save()
  c.translate(a,b);c.scale(k,k)
  // Let the fine strokes survive the instant when ink and paper
  // reverse polarity. The same paths carry through the whole shot.
  const ink=Math.round(255*light)
  c.fillStyle='rgb('+ink+','+ink+','+ink+')'
  c.strokeStyle='rgba(0,0,0,'+(.83*4*light*(1-light))+')'
  c.lineJoin='round';c.lineWidth=.53
  for(const [j,row] of rows.entries())for(const [i,u] of row){
    c.save();c.translate(u,j*advance)
    const path=forms[i]??=new Path2D(remark.phrases[i].d)
    if(light>0&&light<1)c.stroke(path)
    c.fill(path)
    c.restore()
  }
  c.restore()
  const index=narrow?2:1
  // The superscript "1" is the source of the following light.
  const marker:Point=[a+(rows[index][0][1]+84.25)*k,b+(index*advance-5.7)*k]
  return {marker,creditY:y+(base+22)*k}
}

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
  const ratio=portrait?.724:.483
  const top=h*.544-start*(ratio/2+159/650)
  return {start,ratio,when:top-start*.083}
}

// The attachment stays at its original size. Release the ink from the
// page only as the paper disappears, then give the words a beat alone.
const settled=22.56
export function exposure(t:number){
  return {
    post:1-ease(20.57,21.32,t),
    paper:1-ease(20.7,21.47,t),
    white:ease(21.076,21.163,t),
    move:ease(21.2,settled,t),
    by:windowed(t,settled+1,settled+1.66,27.36,28.2)
  }
}
export function letter(c:C,v:View,t:number){
  const {w,h,portrait}=v
  const {start,ratio,when}=announcement(v)
  const q=exposure(t)
  const next=ease(26.92,29.32,t)*(1-ease(29.85,30.72,t))
  const x=w*.5,at=h*.544,H=start*ratio
  const a=ease(18,18.84,t)
  dissolve(c,ease(18,18.55,t)*q.post,()=>{
    text(c,'The next day',x,when,start*.051,'#ffd27c','600 Jet','center')
  })
  dissolve(c,a*q.post,()=>{
    c.translate(x,at);post(c,start,H)
  })
  dissolve(c,a*q.paper,()=>{
    const rect=new Path2D()
    rect.roundRect(x-start/2,at-H/2,start,H,15.2)
    c.fillStyle=c.createPattern(paper(),'repeat')!
    c.fill(rect)
    c.globalAlpha*=q.paper
    c.fillStyle=tint(c,w,0,w*.38,h,'#decba325','#fffafe58','#e7c58c22')
    c.fill(rect)
  })
  const width=mix(start*.844,Math.min(w*(portrait?.852:.738),h*(portrait?.79:1.32)),q.move)
  const y=h*mix(.544,.454,q.move)
  c.save()
  c.globalAlpha=a*(1-ease(27.33,28.85,t))
  const {marker,creditY}=note(c,x,y,width,portrait,q.white)
  dissolve(c,q.by,()=>{
    const em=portrait?Math.min(width*.064,46):Math.min(width*.047,43)
    const top=Math.min(creditY,h*.787)
    text(c,'Levent Alpöge',x,top,em,'#fff','700 Gotham','center')
    text(c,'Anthropic',x,top+em*1.16,em*.67,'#eee','500 Jet','center')
  })
  c.restore()
  if(next>0){
    const flow=ease(28.21,30.12,t),sx=mix(marker[0],w*.5,flow),sy=mix(marker[1],h*.5,flow)
    c.save()
    c.globalCompositeOperation='screen'
    c.globalAlpha=next
    halo(c,sx,sy,next*205,next*215)
    halo(c,sx,sy,next*358,next*13,'white')
    sparkle(c,sx,sy,5+next*35,.37*(1-next))
    const length=h*ease(28.96,30.2,t)
    const g=tint(c,0,sy-length,0,sy+length,'#fff6b600','#ffd56a','#ffffd4','#ffedab','#fffaae00')
    for(const [r,a] of [[26,.048],[9,.13],[2,1]])dissolve(c,a,()=>line(c,[sx,sy-length],[sx,sy+length],r,g))
    c.restore()
  }
}
