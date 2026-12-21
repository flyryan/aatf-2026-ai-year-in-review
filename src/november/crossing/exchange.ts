import {type C,type Point,type as text,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed} from '../../overture/paint.ts'
import {room,enter} from '../../october/studio.ts'
import {at} from '../../august/stage.ts'
import {River} from '../../riemann/river.ts'
import {view,vignette} from '../../riemann/light.ts'
import {dissolve,halo,line,metal,motes,outline,rand,rule,screw,shine,track} from './stage.ts'
import {hit} from './timing.ts'
import type {Shot} from '../art.ts'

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

function bell(c:C,t:number){
  const age=t-hit.bell,hot=pulse(t,hit.bell,.16)
  const wave=age<0?0:Math.sin(42*age)*Math.exp(-3.7*age)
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
  if(age>0){
    for(let j=0;j<3;j++){
      const phase=(age-j*.21)/1.17
      if(phase<=0||phase>=1)continue
      const r=117+193*phase
      dissolve(c,(1-phase)**2,()=>{
        c.globalCompositeOperation='screen'
        oval(c,0,-59+34*phase,r,13+phase*19,'transparent',0,3.44,'#febb53')
        oval(c,0,-59+34*phase,r+4,14+phase*19,'transparent',0,1.02,'#fffad3')
      })
    }
  }
}

// The curved strip is fed out through the register. Lettering, perforations
// and highlights all advance by the same amount, with a pause on the price.
function tape(c:C,t:number){
  const exit=ease(101.98,103.25,t)
  const x=track(t,[[99.45,491,-583],[100.21,124,-324],[100.81,3,-55],[101.82,-24,-31],[103.28,-596,-523]])
  const base=462+103*exit
  const dy=(s:number)=>6*Math.sin((s+213)*.012+t*.71)-9*Math.sin(s*.006)+.00016*s*s
  c.save()
  c.translate(400,base)
  const strip=new Path2D()
  for(let j=-37;j<=37;j++)strip.lineTo(18*j,dy(18*j)-36)
  for(let j=37;j>=-37;j--)strip.lineTo(18*j,dy(18*j)+37)
  strip.closePath()
  c.save();c.translate(1,12)
  paint(c,strip,'#130d15ad');c.restore()
  const paper=tint(c,-361,-32,295,10,'#755236','#f9d28e','#fff4d2','#f3da9e','#ffefca','#945636')
  paint(c,strip,paper,1.9,'#613923')
  c.save();c.clip(strip)
  for(let i=-65;i<65;i++){
    const d=x+i*12
    rule(c,d,dy(d)-32,5,3.22,1.61,'#73512d')
    rule(c,d,dy(d)+29,5,3.22,1.61,'#73512d')
  }
  for(const j of [-1,0,1]){
    for(const [word,mid,weight] of [['Anthropic',-96,29],['$83 a share',82,27]] as const){
      const px=x+j*376+mid
      c.save();c.translate(px,dy(px));c.rotate((dy(px+1)-dy(px-1))/2)
      text(c,word,0,9,weight,mid<0?'#48271f':'#16524f','900 Gotham','center',162)
      c.restore()
    }
    const dot=x+j*376-8
    oval(c,dot,dy(dot),3.62,3.6,'#a0582c')
  }
  c.restore()
  c.restore()
}
function exchangeView(w:number,h:number,t:number){
  const z=track(t,[[99.52,1.28,-.25],[100.78,1.068,-.084],[101.75,.962,-.22],[102.75,.849],[103.43,1.092,.196],[104.42,1.125,.077],[105.49,1.32]])
  const y=track(t,[[99.5,459],[100.7,450,-16],[101.77,387,-122],[102.71,279,-32],[103.58,265,-10],[105.49,248]])
  const x=track(t,[[99.62,452,-72],[100.88,401,-14],[102.35,399],[103.43,419,4],[105.3,384,-41]])
  return room(w,h,x*1.25,y*1.25,509,422,z,.717,.49,.61)
}
const register:Shot=(c,w,h,t,a)=>{
  const f=exchangeView(w,h,t)
  enter(c,f,a.exchange)
  c.scale(1.25,1.25)
  c.save();c.translate(...hub)
  c.save();c.globalCompositeOperation='screen'
  const heat=pulse(t,hit.bell+.06,.42)
  spot(c,0,-86,234,250,'#faba5868','#ed924a15','#e4731100')
  dissolve(c,.072+.89*heat,()=>halo(c,122,-60,62+heat*127,49+heat*115))
  c.restore()
  bell(c,t);arm(c,t)
  c.restore()
  if(t<103.25)tape(c,t)
  c.restore()
  motes(c,w,h,t,at(f,500,368),Math.min(w,h)*.63)
}

let river:River|undefined
let reflected:C|undefined
function ripple(c:C,w:number,h:number,t:number){
  const alpha=windowed(t,103.91,104.42,105.18,105.976)
  if(alpha<=.002)return
  const k=Math.min(w*.72,h*.87)
  const x=mix(w*.662,.448*w,ease(103.99,105.85,t)),y=h*.729
  const image=reflected??=sheet(680,480)
  image.setTransform(2,0,0,2,340,445)
  image.clearRect(-170,-224,340,241)
  bell(image,t)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.76*alpha
  const dy=Math.max(1.14,h/553)
  const length=.241*h,rate=dy/length
  for(let s=0;s<1;s+=rate){
    const dx=Math.sin(13*t+s*54)*k*.018+Math.sin(s*177-t*7)*.0067*k
    const j=Math.sin(s*44+t*14)*9+Math.cos(s*96-t*5)*7
    const width=k*(.84+.35*s)
    c.drawImage(image.canvas,0,(1-s)*477+j,680,Math.max(1,479*rate),x+dx-.5*width,y+s*length,width,dy+1)
  }
  for(let i=0;i<5;i++){
    const phase=(t-103.95-i*.18)/1.59
    if(phase<=0||phase>=1)continue
    dissolve(c,1-phase,()=>{
      const width=k*(.053+.922*phase)
      oval(c,x,y+.099*h,width,width*.124,'transparent',-.02,2.41,'#ffd589')
    })
  }
  c.restore()
}

export function onRiver(c:C,w:number,h:number,t:number,a:Parameters<Shot>[4]){
  const v=view(w,h)
  c.save();c.scale(v.q,v.q)
  c.fillStyle='#000';c.fillRect(0,0,v.w+1,v.h+1)
  // Sample the real pub, rain, bridge and water on their own clock. At
  // zero the frame is exactly feature.ts before its opening words enter.
  ;(river??=new River()).draw(c,v,t-106,a,()=>{})
  vignette(c,v,.55)
  c.restore()
  ripple(c,w,h,t)
  if(t>=105.99)reflected=undefined
}

let layer:C|undefined
export const exchange:Shot=(c,w,h,t,a,low)=>{
  if(t<105.18)register(c,w,h,t,a,low)
  if(t<=103.925)return
  if(t>=105.18){
    onRiver(c,w,h,t,a)
    layer=undefined
    return
  }
  if(layer?.canvas.width!==w||layer.canvas.height!==h)layer=sheet(w,h)
  onRiver(layer,w,h,t,a)
  const curtain=ease(103.925,105.18,t)
  const y=h*mix(1.164,-.163,curtain)
  layer.save()
  layer.globalCompositeOperation='destination-in'
  layer.fillStyle=tint(layer,0,y-h*.16,0,y+h*.16,'#0000','#0002','#0008','#000d','#000')
  layer.fillRect(0,0,w,h)
  layer.restore()
  c.drawImage(layer.canvas,0,0)
}
