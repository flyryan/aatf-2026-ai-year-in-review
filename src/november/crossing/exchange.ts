import {type C,type Point,type as text,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed,within} from '../../overture/paint.ts'
import {room,enter} from '../../october/studio.ts'
import {at} from '../../august/stage.ts'
import {lens} from '../../march/camera.ts'
import {outputPad} from './silicon.ts'
import {ahead} from '../../overture/plates.ts'
import {River,dolly,rippleAt,riverTime,approach,through} from '../../riemann/river.ts'
import {view,vignette} from '../../riemann/light.ts'
import {dissolve,halo,line,metal,motes,outline,rand,rule,screw,shine,track} from './stage.ts'
import {hit} from './timing.ts'
import {at as cuts} from '../timing.ts'
import type {Art,Shot} from '../art.ts'
import {emptied} from '../../overture/kept.ts'

const bass=['#4f2d1a','#c37b38','#ffcf70','#fff9cd','#ffda77','#c78032','#6f381a','#522719','#e99a46','#8c4721']
const hub:Point=[400,366]
const pivot:Point=[159,-1]
// The striker is a rigid lever. Set its most anticlockwise position from
// the centre of the hammer at the instant its face meets the flared rim.
const radius=14,impact:Point=[122+radius,-60]
const dx=impact[0]-pivot[0],dy=impact[1]-pivot[1]
const reach=Math.hypot(dx,dy)
export function hammer(t:number):Point{
  const d=t-hit.bell
  // Reverse the velocity on contact. Sharing a smooth tangent across
  // the impulse sends the hammer through the bell for two frames.
  const theta=Math.atan2(dy,dx)+track(d,d<=0?
    [[-1.4,.625],[-.58,.963,.14],[-.24,.895,-.97],[0,0,-4.7]]:
    [[0,0,3.33],[.115,.31,2.6],[.296,.55],[.49,.37],[.84,.48]])
  return [pivot[0]+Math.cos(theta)*reach,pivot[1]+Math.sin(theta)*reach]
}

function arm(c:C,t:number){
  const [x,y]=hammer(t)
  const copper=tint(c,x-14,y-9,x+14,y+10,...metal)
  line(c,pivot,[x,y],7.71,outline)
  line(c,pivot,[x,y],4.96,'#b97a32')
  line(c,[pivot[0]-1,pivot[1]],[x-1,y],1,'#ffefbe')
  oval(c,x,y,radius,radius,copper,0,1.58,outline)
  oval(c,x,y,radius*.53,radius*.53,'#834923',0,1.14,'#ffe99f')
  screw(c,x,y,4.7)
  rule(c,145,-11,29,18,4,tint(c,145,0,174,0,...metal),1.99)
  screw(c,...pivot,6)
}

// Positive canvas y is the near side of the ellipse. The casting and
// the striker hide the far arc, even in the inverted image on the water.
function resonance(c:C,age:number,near:boolean){
  if(age<=0||age>=1.59)return
  const start=near?0:Math.PI
  for(let j=0;j<3;j++){
    const phase=(age-j*.21)/1.17
    if(phase<=0||phase>=1)continue
    const r=117+193*phase
    dissolve(c,(1-phase)**2,()=>{
      c.globalCompositeOperation='screen'
      c.lineCap='butt'
      for(const rim of [false,true]){
        c.beginPath()
        c.ellipse(0,-59+34*phase,r+(rim?4:0),13+phase*19,0,start,start+Math.PI)
        c.strokeStyle=rim?'#fffad3':'#febb53'
        c.lineWidth=rim?1.02:3.44
        c.stroke()
      }
    })
  }
}

export function bell(c:C,t:number){
  const age=t-hit.bell,hot=pulse(t,hit.bell,.16)
  const wave=age<0?0:Math.sin(42*age)*Math.exp(-3.7*age)
  resonance(c,age,false)
  const gold=tint(c,-123,0,123,0,...bass)
  spot(c,15,4,171,18,'#170e10ef','#21111199','#230e0e00')
  oval(c,0,2,104,12,gold,0,2.13,outline)
  oval(c,0,-2,105,11,'#c4843e',0,1.93,outline)
  oval(c,0,-2,98,9,tint(c,0,-12,0,7,'#75421e','#f0ac54','#6c351d'),0,1.17,'#ffe7a5')
  const collar=tint(c,-39,0,39,0,...metal)
  paint(c,'M-37 -6Q-15 -14 -15 -35V-80H15V-35Q15 -14 37 -6Q0 3 -37 -6Z',collar,1.9)
  for(const y of [-15,-20,-40])rule(c,-23,y,46,5,2.35,collar,1.48)
  c.save()
  c.rotate(.016*wave)
  c.translate(0,-63)
  oval(c,0,3,122,19,'#542b16',0,1.87,'#1a1010')
  oval(c,0,4,111,15,tint(c,0,-10,0,19,'#241516','#381814','#c27633'),0,1.38,'#fed482')
  paint(c,'M-122 3Q-124 -4 -118 -8C-84 -35 -101 -91 -67 -123Q-46 -145 -14 -143H14Q46 -145 67 -123C101 -91 84 -35 118 -8Q124 -4 122 3Q7 32 -122 3Z',gold,2.75)
  // The reflection of the overhead lamp narrows into the crown and
  // flares at the lip. The opposite side picks up the cold room.
  paint(c,'M-93 -28C-79 -54 -89 -119 -31 -132C-64 -114 -65 -76 -80 -34Z',
    tint(c,-84,-135,-60,-44,'#fffbc4a5','#fff5b568','#ffe39c0b'))
  paint(c,'M67 -113Q82 -90 85 -60Q87 -26 109 -10L92 -3Q79 -31 76 -74Z','#bddaff31')
  paint(c,'M-74 -97Q-25 -138 43 -126',null,1.48,'#fff7be83')
  for(const [y,r,w] of [[-113,74,1.25],[-108,78,3.27],[-102,80,1.32],[-23,104,2.81],[-18,109,1.74],[-7,117,4.5],[3,121,1.36]]){
    const p=new Path2D()
    p.moveTo(-r,y);p.quadraticCurveTo(0,y+.216*r,r,y)
    paint(c,p,null,w+1.76,'#6b361ee1')
    c.save();c.translate(0,1.52);paint(c,p,null,w,gold);c.restore()
  }
  for(const [y,r] of [[-151,15],[-144,28],[-138,36]]){
    rule(c,-r,y,2*r,6.3,2.74,tint(c,-r,0,r,0,...metal),1.72)
  }
  oval(c,0,-164,14,14,tint(c,-12,-174,13,-151,...metal),0,1.83,outline)
  oval(c,-3,-171,4,2.3,'#fff8b9',-.4)
  for(const dy of [1.22,0])text(c,'Nasdaq',0,-39+dy,31,dy?'#ffdf89':'#371d17','900 Gotham','center')
  for(let i=1;i<=27;i++){
    const y=-111+rand(i*17)*99
    line(c,[-72+rand(i*37)*69,y],[3+rand(i*13)*68,y+.21],.41,'#ffdfa436')
  }
  shine(c,-53,-116,25,.49+.13*Math.cos(t*6))
  shine(c,120,3,74,hot,-.26)
  c.restore()
  arm(c,t)
  resonance(c,age,true)
}

// A single perforated slip. Its leading corner, the roller rotation and
// all the letterforms advance together. The strip hangs from the roll,
// tears off at the perforation, from the top corner down, and falls as
// we tilt up to the bell. Its stub stays behind.
const throat:Point=[574,458],length=384,stub=18
export function ticket(t:number){
  const cycle=t-hit.ticker
  const feed=track(cycle,[[-.34,0],[-.06,87,632],[.21,268,504],
    [.67,361,32],[1.69,371,8],[2,length,115]])
  const age=Math.max(0,cycle-2)
  const left=throat[0]-feed-115*age-91*age*age
  const right=left+feed
  const curve=(x:number)=>5.3*Math.sin((x-213)*.016+t*3.3)+.000431*(x-433)**2
  const drop=608*age*age
  const hang=.05*ease(1.62,2,cycle)+age*.34
  const y=(x:number)=>throat[1]+drop+curve(x)-curve(right)+hang*(right-x)
  const open=.13*ease(1.84,2.02,cycle)+age*.5
  return {feed,left,right,y,age,open}
}
// Eight teeth of the perforation, from the upper to the lower edge.
const teeth=Array.from({length:17},(_,i)=>[i%2?-3:0,-36+4.5*i] as const)
function tape(c:C,t:number,bottom:number){
  const {feed,left,right,y,age,open}=ticket(t)
  const roll=tint(c,557,0,586,0,...metal)
  // Feed channel and toothed bottom race, set into the register stile.
  rule(c,553,398,34,124,5,roll,2.4)
  rule(c,559,411,26,94,2,'#1b0e16',1.93)
  const cut=left+length-stub,end=Math.min(cut,right)
  // Until the tear starts the two sides of the perforation touch.
  if(cut<right){
    const root=age>0?throat[0]-stub:cut
    const rest=new Path2D()
    for(const [dx,dy] of teeth)rest.lineTo(root+dx,throat[1]+dy+(age>0?0:y(root)-y(right)))
    rest.lineTo(throat[0]+4,throat[1]+36);rest.lineTo(throat[0]+4,throat[1]-36);rest.closePath()
    paint(c,rest,tint(c,root,0,throat[0],0,'#c69e6d','#b58552'),1.6,'#613923')
  }
  if(feed>.015&&y(right)-73<bottom){
    const strip=new Path2D()
    const n=37
    strip.moveTo(left,y(left)-27)
    const corner=Math.min(feed*.5,9)
    for(let i=0;i<=n;i++){
      const x=mix(left+corner,end-(end<right?72*open:0),i/n)
      strip.lineTo(x,y(x)-36)
    }
    if(end<right)for(const [dx,dy] of teeth)strip.lineTo(end+dx-(36-dy)*open,y(end)+dy)
    for(let i=n;i>=0;i--){
      const x=mix(left,end,i/n)
      strip.lineTo(x,y(x)+36)
    }
    strip.closePath()
    c.save();c.translate(2,12)
    paint(c,strip,'#130d15ad');c.restore()
    const paper=tint(c,left,-32,left+length,10,'#c49964','#ffe5ab','#fff4d2','#f5dea5','#fff1c5','#b58552')
    paint(c,strip,paper,2.16,'#613923')
    c.save();c.clip(strip)
    for(let i=0;i<32;i++){
      const d=left+5+i*12
      for(const side of [-1,1])rule(c,d,y(d)+side*30-1.61,5,3.22,1.61,'#73512d')
    }
    for(let i=1;i<73;i++){
      const d=left+length*rand(i*7)
      const v=y(d)-33+rand(i*31)*66
      line(c,[d,v],[d+4*rand(i*59),v+1],.74,'#79432852')
    }
    for(const [word,mid,weight] of [['Anthropic',96,29],['$83 a share',275,27]] as const){
      const x=left+mid
      c.save();c.translate(x,y(x));c.rotate(Math.atan((y(x+1)-y(x-1))/2))
      text(c,word,0,9,weight,mid<170?'#48271f':'#16524f','900 Gotham','center',160)
      c.restore()
    }
    const dot=left+185
    oval(c,dot,y(dot),3.62,3.6,'#a0582c')
    c.restore()
  }
  rule(c,569,406,17,104,4,roll,1.85)
  for(let i=0;i<5;i++){
    const a=feed/8+i*1.257
    if(Math.cos(a)<0)continue
    line(c,[577+7*Math.sin(a),416],[577+7*Math.sin(a),499],1.42,'#533820')
  }
  for(const y of [408,508]){
    rule(c,556,y-5,34,10,3,tint(c,0,y-5,0,y+5,...metal),1.72)
    c.save();c.translate(569,y);c.rotate(-feed/39);screw(c,0,0,5.73);c.restore()
  }
  shine(c,...throat,41,pulse(t,99.742,.15))
}
function exchangeView(w:number,h:number,t:number){
  const z=track(t,[[99.52,1.28,-.25],[100.78,1.068,-.084],[101.75,.962,-.22],[102.75,.849],[103.43,1.092,.196],[104.42,1.125,.045],[105.9,1.164]])
  const y=track(t,[[99.5,459],[100.7,450,-16],[101.77,387,-122],[102.71,279,-32],[103.58,265,-10],[105.49,248]])
  const x=track(t,[[99.62,452,-72],[100.88,401,-14],[102.35,399],[103.43,419,4],[105.3,384,-41]])
  const frame=room(w,h,x*1.25,y*1.25,509,422,z,.717,.49,.61)
  if(t<100.62){
    const hold=1-ease(99.786,100.62,t)
    const [u,v]=at(frame,throat[0]*1.25,throat[1]*1.25)
    const [padX,padY]=outputPad(w,h,t)
    frame.left+=(u-padX)*hold*frame.width/w
    frame.top+=(v-padY)*hold*frame.width/w
  }
  // As the desk falls away leave room below the casting for the water.
  // Keep the same perspective on both sides of the transition.
  if(t>103.7){
    const [bx,by]=at(frame,hub[0]*1.25,(hub[1]+14)*1.25)
    const u=ease(103.7,104.78,t)
    const wide=w/h>=1.12
    const target=Math.max(h*.704,h*.066+256*1.25*w/frame.width)
    frame.left+=(bx-w*(wide?.676:.5))*u*frame.width/w
    frame.top+=(by-target)*u*frame.width/w
  }
  return frame
}
export const counter:Shot=(c,w,h,t,a)=>{
  const f=exchangeView(w,h,t)
  enter(c,f,a.exchange)
  c.scale(1.25,1.25)
  c.save();c.translate(...hub)
  c.save();c.globalCompositeOperation='screen'
  const heat=pulse(t,hit.bell+.06,.42)
  spot(c,0,-86,234,250,'#faba5868','#ed924a15','#e4731100')
  dissolve(c,.072+.89*heat,()=>halo(c,122,-60,62+heat*127,49+heat*115))
  c.restore()
  bell(c,t)
  c.restore()
  c.restore()
  motes(c,w,h,t,at(f,500,368),Math.min(w,h)*.63)
}

export function printer(w:number,h:number,t:number){
  const frame=exchangeView(w,h,t)
  const [x,y]=at(frame,throat[0]*1.25,throat[1]*1.25)
  const advance=ticket(t).feed*1.25*w/frame.width
  return {frame,x,y,advance}
}
function receipt(c:C,frame:ReturnType<typeof exchangeView>,t:number){
  c.save()
  lens(c,frame)
  c.scale(1.25,1.25)
  tape(c,t,(frame.top+frame.h*frame.width/frame.w)/1.25)
  c.restore()
}
export function printOverChip(c:C,b:C,w:number,h:number,t:number,u:number){
  const {frame,x,y,advance}=printer(w,h,t)
  const shift=.114*w,edge=shift+advance*.94+Math.hypot(w,h)*u**4
  const g=b.createRadialGradient(x+shift,y,edge*.67,x+shift,y,edge*1.11)
  g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
  b.save()
  b.globalCompositeOperation='destination-in'
  b.fillStyle=g
  b.fillRect(0,0,w,h)
  b.restore()
  dissolve(c,ease(0,.19,u),()=>c.drawImage(b.canvas,0,0))
  dissolve(c,ease(0,.105,u),()=>receipt(c,frame,t))
}

let river:River|undefined
let reflected:C|undefined
// The water meets the bottom of the brass foot. The bell, hammer and
// the centre of every departing ring share the actual camera transform.
export function reflection(w:number,h:number,t:number){
  const f=exchangeView(w,h,t)
  const [x,y]=at(f,hub[0]*1.25,(hub[1]+14)*1.25)
  const k=1.25*w/f.width
  return {x,y,k}
}

function ripple(c:C,w:number,h:number,t:number){
  const alpha=windowed(t,103.91,104.35,104.66,105.976)
  if(alpha<=.002)return
  const {x,y,k}=reflection(w,h,t)
  const image=reflected??=sheet(760,532)
  image.resetTransform()
  image.clearRect(0,0,760,532)
  image.setTransform(2,0,0,2,380,504)
  bell(image,t)
  c.save()
  c.globalCompositeOperation='screen'
  const strength=c.globalAlpha*alpha
  const dy=Math.max(1,h/660)
  const length=Math.min(264*k,(h-y)*1.18)
  const scene=view(w,h)
  const camera=dolly(riverTime(t-106),scene)
  const age=ease(104.38,105.85,t)
  for(let v=0;v<length;v+=dy){
    const u=v/length
    const surface=rippleAt(camera,(y+v)/scene.q,scene.h,t-106)
    const wave=(.06+u*.68+age*1.48)*scene.q
    const dx=-wave*surface.x
    const j=wave*surface.sh*532/length
    c.globalAlpha=strength*(.72-.31*u)*(.94+.06*Math.sin(261*u+19*t))
    within(c,image.canvas,0,(1-u)*531-j,760,Math.max(1,531*dy/length),
      x+dx-190*k,y+v,k*380,dy+.65)
  }
  c.globalAlpha=strength
  for(let i=0;i<5;i++){
    const phase=(t-104.02-i*.18)/1.59
    if(phase<=0||phase>=1)continue
    dissolve(c,.81*(1-phase)**1.4,()=>{
      const width=k*(44+286*phase)
      oval(c,x,y+.24*length,width,width*.114,'transparent',-.012,1.12*k,'#ffd589')
    })
  }
  c.restore()
}

// The river's first frame shows three large paintings. An iPad needs the time
// of six frames to unpack them, so that happens while the bell still rings.
// Only in Safari: Chrome draws a bitmap coarser, and the leaded panes sparkle.
export const unpack=(a:Art)=>navigator.vendor.startsWith('Apple')?
  ahead([[cuts.riemann-approach,cuts.riemann+through,a.quay,a.arch,a.pane]]):()=>{}
export function onRiver(c:C,w:number,h:number,t:number,a:Parameters<Shot>[4]){
  const v=view(w,h)
  c.save();c.scale(v.q,v.q)
  c.fillStyle='#000';c.fillRect(0,0,v.w+1,v.h+1)
  // Both renderers sample the same continuous approach through the arch.
  const s=t-106
  ;(river??=new River()).draw(c,v,s,a,()=>{},riverTime(s))
  vignette(c,v,.55)
  c.restore()
  ripple(c,w,h,t)
  if(t>=105.99)reflected=undefined
}

let layer:C|undefined
emptied(()=>{reflected=layer=undefined})
export const exchange:Shot=(c,w,h,t,a,low)=>{
  if(t<105.18){
    counter(c,w,h,t,a,low)
    receipt(c,exchangeView(w,h,t),t)
  }
  if(t<=106-approach)return
  if(t>=105.18){
    onRiver(c,w,h,t,a)
    layer=undefined
    return
  }
  if(layer?.canvas.width!==w||layer.canvas.height!==h)layer=sheet(w,h)
  onRiver(layer,w,h,t,a)
  const water=reflection(w,h,t).y
  // Let the reflected casting settle beneath the bell before the wipe
  // crosses the original. The end of the reveal remains on the same cue.
  const y=mix(1.164*h,water,ease(106-approach,104.36,t))
          -(water+.163*h)*ease(104.52,105.18,t)
  const soft=h*mix(.032,.16,ease(104.46,104.85,t))
  layer.save()
  layer.globalCompositeOperation='destination-in'
  layer.fillStyle=tint(layer,0,y-soft,0,y+soft,'#0000','#0002','#0008','#000d','#000')
  layer.fillRect(0,0,w,h)
  layer.restore()
  c.drawImage(layer.canvas,0,0)
}
