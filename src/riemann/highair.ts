import {type C,type Point,TAU,ease,mix,sheet,tint} from '../overture/paint.ts'
import {mobile,skylights,axle,catchLight} from './orrery.ts'
import {stage,position} from './choreography.ts'
import {project} from './origami.ts'
import {rand} from '../stage/math.ts'
import {type View,halo,dissolve,track,sparkle,line} from './light.ts'
import type {Art} from './art.ts'
import {emptied} from '../overture/kept.ts'

type Zone={kind:number,x:number,h:number,size:number,offset:number}
const spires:Zone[]=[
  {kind:1,x:-1.22,h:.419,size:.47,offset:.26},
  {kind:2,x:.032,h:.308,size:.446,offset:.15},
  {kind:1,x:.97,h:.38,size:.41,offset:.18},
  {kind:0,x:-.542,h:.396,size:.554,offset:.38},
  {kind:2,x:.51,h:.451,size:.58,offset:.44},
  {kind:0,x:1.12,h:.57,size:.818,offset:.63},
  {kind:1,x:1.99,h:.624,size:.71,offset:.7},
  {kind:1,x:-.682,h:.414,size:.902,offset:.8},
  {kind:0,x:.38,h:.274,size:1.045,offset:1},
  {kind:2,x:1.048,h:-.082,size:1.356,offset:1.143}
]
const starTower=spires[8]
const towers=[[184,512],[827,577],[1528,535]]
let skies:HTMLCanvasElement|undefined
export function clearHorizon(){
  if(skies)skies.width=skies.height=1
  skies=undefined
}
emptied(clearHorizon)
export function horizonPlate(art:Art){
  if(skies)return skies
  const a=art.afterglow,w=a.width,h=a.height,c=sheet(w,h)
  c.drawImage(a,0,0)
  c.globalCompositeOperation='destination-in'
  const ramp=c.createLinearGradient(0,0,0,h)
  for(const [f,col] of [[0,'#0000'],[.14,'#000'],[.86,'#000'],[1,'#0000']] as const)ramp.addColorStop(f,col)
  c.fillStyle=ramp;c.fillRect(0,0,w,h)
  return skies=c.canvas
}
function spire(c:C,art:Art,t:number,z:Zone,scale:number,x:number,y:number,alpha:number){
  const [l,width]=towers[z.kind]
  const k=z.size*scale/1249
  c.save();c.translate(x,y);c.scale(k,k)
  dissolve(c,alpha,()=>{
    if(z===starTower)mobile(c,t,false)
    c.drawImage(art.astrolabes,l,0,width,1249,-width/2,0,width,1249)
    if(z===starTower){
      skylights(c,t)
      mobile(c,t,true)
    }
    const tip=[140,184.5,132][z.kind],dx=[-5.5,-5.5,-7.5][z.kind]
    const b=1+Math.sin(t*3+z.x*61)
    c.globalCompositeOperation='screen'
    halo(c,dx,tip,21+12*b,25+13*b)
    sparkle(c,dx,tip,9+b*6)
  })
  c.restore()
}

export function skyCamera(v:View,t:number){
  const {w,h,portrait}=v
  const bank=track(t,[[50,0],[52.86,-.071,-.12],[54.46,-.181],[56.98,.202],[59,-.042,-.12],[60.54,-.084],[62.27,0]])
  const pan=track(t,[[50,0],[52.83,.036,.14],[54.62,.326],[56.91,-.218],[58.73,.085,.31],[60.71,.845,.43],[62.91,1.274,.052],[67,1.407]])
  const pitch=track(t,[[50,1.4],[52.36,1.068,-.204],[54.05,.61,-.121],[55.44,.519],[57.66,.674],[59.34,.401],[61.82,.533],[64.16,.535],[66.1,.491]])
  const s=Math.min(h,Math.max(w,h*.82)),u=portrait?.5:.683
  const horizon=(pitch-.5)*s
  const focus=w*(u-.5)
  const dawn=ease(54.63,63.28,t)
  const pull=track(t,[[50,0],[52,.06,.05],[55,.255,.075],[58.45,.529,.08],[61,.67,.025],[68,.738]])
  return {horizon,s,bank,pan,pull,focus,dawn}
}
type Lens=ReturnType<typeof skyCamera>
function place(z:Zone,{pull,horizon,s,focus,pan}:Lens){
  const k=1/(1-z.offset*pull*.853)
  const x=focus+s*(z.x-pan*z.offset)*k
  const y=horizon+s*k*(z.h-.417)+.066*s*Math.cos(z.x)
  return {x,y,scale:s*k}
}

export function finial(v:View,t:number){
  const sky=skyCamera(v,t),z=starTower
  const p=place(z,sky),k=z.size*p.scale/1249
  const x=p.x+axle[0]*k,y=p.y+axle[1]*k
  const a=Math.cos(sky.bank),b=Math.sin(sky.bank)
  return {x:v.w/2+a*x-b*y,y:v.h/2+b*x+a*y,k}
}

export const shed=catchLight-.397
export function ember(v:View,t:number):Point{
  const a=stage(v,shed)
  const [x0,y0]=project(position(0,shed))
  const x=a.x+a.s*x0,y=a.y+a.s*y0
  const end=finial(v,t)
  const f=Math.min(1,Math.max(0,(t-shed)/(catchLight-shed)))
  return [mix(x,end.x,f)+a.s*.12*Math.sin(Math.PI*f),mix(y,end.y,f)-a.s*.064*Math.sin(Math.PI*f)]
}
function carry(c:C,v:View,t:number){
  if(t<shed||t>catchLight+.19)return
  const age=t-shed
  const left=1-ease(catchLight,catchLight+.19,t)
  const {s}=stage(v,t)
  const r=s*.081
  const [x,y]=ember(v,t)
  c.save()
  c.globalCompositeOperation='screen'
  let last:Point=[x,y]
  for(let j=1;j<=23;j++){
    const a=j/23
    const p=ember(v,t-Math.min(age,.221)*a)
    dissolve(c,(1-a)*left,()=>{
      line(c,last,p,2.45,'#fff1c2')
      halo(c,...p,r*.51,r*.4)
    })
    last=p
  }
  dissolve(c,left,()=>{
    halo(c,x,y,r*2.8,r*2.8)
    sparkle(c,x,y,r,t*.68)
  })
  c.restore()
}

// A solid body from the first moment to the last. It comes up out of the haze
// on the horizon while the last of the night sky is still changing behind it.
export function moon(v:View,t:number){
  const {horizon,s,bank,pan,pull,focus}=skyCamera(v,t)
  const height=mix(-.2,.372+.048*pull-(v.portrait?v.h*.12/s:0),ease(50.6,53.4,t))
  const x=focus-s*.143-pan*s*.132,y=horizon-s*height
  const a=Math.cos(bank),b=Math.sin(bank)
  return {x,y,r:s*(.143+.015*pull),at:[v.w/2+a*x-b*y,v.h/2+b*x+a*y] as Point}
}
// The painted moon fills nine tenths of its picture. The haze in front of it ends where the moon does.
export function lunarHaze(c:C,x:number,y:number,r:number,deep:number,horizon:number){
  c.beginPath();c.arc(x,y,r*.9,0,TAU)
  c.fillStyle=tint(c,0,deep,0,horizon,'#8d6f8e00','#a07b8c5c','#c0958fc0','#c99c90fa')
  c.fill()
}
export function highair(c:C,v:View,t:number,art:Art){
  const p=ease(50.63,53.19,t)
  if(p<=0)return
  const {w,h}=v
  const sky=skyCamera(v,t)
  const {horizon,s,bank,pan,pull,focus,dawn}=sky
  c.save()
  c.translate(w*.5,h*.5);c.rotate(bank)
  dissolve(c,p,()=>{
    c.fillStyle=tint(c,0,horizon-s,0,horizon+.55*s,'#030c23','#0b2147','#695782','#ffe2a1','#b78985','#16284d')
    c.fillRect(-w,-h,2*w,2*h)
    const width=Math.max(w*1.74,h*3.591)
    const h0=width*art.afterglow.height/art.afterglow.width
    const ox=focus+width*(.47-.622)-pan*s*.139
    c.drawImage(horizonPlate(art),-width*.5+ox,horizon-h0*.429,width,h0)
    c.fillStyle=tint(c,0,horizon-s*.67,0,horizon+s*.45,'#061531fb','#0c1c4dc0','#26377443','#13091c29')
    c.fillRect(-w,-h,2*w,2*h)
    for(let i=1;i<402;i++){
      const x=(rand(i*57)-.5)*w*1.89-pan*57
      const y=horizon+(.031-rand(i*141)*1.64)*h
      const fade=ease(.075,.62,(horizon-y)/s)*(.65+.28*Math.sin(2.12*t+i*71))
      const r=.77+4.69*rand(i*27)**5
      dissolve(c,fade,()=>{
        if(r<2.31){c.fillStyle='#f8f8f6';c.fillRect(x,y,r,r)}
        else{halo(c,x,y,r*3.21,r*3.42,'white');sparkle(c,x,y,r)}
      })
    }
  })
  const {x:moonX,y:moonY,r:mr}=moon(v,t)
  c.save();c.globalCompositeOperation='screen'
  halo(c,moonX,moonY,mr*2.63,mr*2.63,'cyan')
  halo(c,moonX,moonY,mr*2.26,mr*2.26,'white')
  c.restore()
  c.drawImage(art.luna,moonX-mr,moonY-mr,2*mr,2*mr)
  const deep=horizon-s*.27
  if(moonY+mr>deep)lunarHaze(c,moonX,moonY,mr,deep,horizon)
  dissolve(c,p,()=>{
    const cloud=(dist:number,ox:number,y:number,width:number,bright:number)=>{
      const mid=(ox-pan*dist)*s
      const wide=Math.max(1.76*w,s*width),tall=wide*864/2016
      // Place the bright crest, not the transparent canvas, on its plane.
      const bottom=horizon+y*s+.59*tall
      const offset=Math.round(-mid/wide)
      dissolve(c,bright,()=>{
        for(let j=-1;j<=1;j++){
          const i=offset+j,x=mid+i*wide
          if(Math.abs(x)>wide*.5+w*.77)continue
          c.save()
          c.translate(x,bottom)
          if(Math.abs(i)%2)c.scale(-1,1)
          c.drawImage(art.highcloud,-wide/2,-tall,wide,tall)
          c.restore()
        }
      })
    }
    for(const [i,z] of spires.entries()){
      const {x,y,scale}=place(z,sky)
      if(Math.abs(x)<.92*w+s*.33)spire(c,art,t,z,scale,x,y,.426+.547*Math.min(z.offset,1))
      if(i===3||i===7)cloud(.23+i*.036,(i-5)*.27+.018*t,.2+.018*(i-5),1.92,.34+.026*i)
    }
    cloud(.817,.29+.025*(t-54),.456,2.53,.79)
    const sunx=focus+s*(.316-.23*pan)
    c.save();c.globalCompositeOperation='screen'
    dissolve(c,.27+dawn*.49,()=>{
      halo(c,sunx,horizon-s*.018,s*.827,s*.337)
      halo(c,sunx,horizon,s*.321,s*.139,'white')
      halo(c,sunx,horizon,s*.65,s*.018,'white')
    })
    c.restore()
    c.fillStyle=tint(c,0,horizon+s*.045,0,horizon+s*.805,'#2327640e','#12286040','#11204692','#0b1632e9')
    c.fillRect(-w,-h,2*w,2*h)
  })
  c.restore()
  carry(c,v,t)
}
