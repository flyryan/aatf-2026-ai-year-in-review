import {type C,type Point,TAU,ease,paint,oval,spot,tint,pulse} from '../overture/paint.ts'
import {events} from './timing.ts'

// Three complete rings contain 18, 12 and 6 patches. The final tile
// locks at the pole. Wind around the dome in one continuous spiral.
export const patches=(()=>{
  const list:Point[]=[]
  for(let r=3;r>0;r--){
    let a=0,b=-r
    for(const [da,db] of [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]){
      for(let i=0;i<r;i++){
        list.push([Math.sqrt(3)*(a+b/2),b*1.5])
        a+=da;b+=db
      }
    }
  }
  list.push([0,0])
  return list.map(([cx,cy],i)=>({cx,cy,at:events.latch(i)}))
})()
export type Pane=typeof patches[number]

// Azimuthal projection of a hexagonal lattice onto a convex shield.
// The front and inner bevel share an axis through the glass centre.
export function lensPoint(x:number,y:number,r:number,yaw:number){
  const h=Math.hypot(x,y),a=.229*h
  const scale=h===0?.229:Math.sin(a)/h,tx=x*scale,z=Math.cos(a)
  return {x:r*(tx*Math.cos(yaw)+z*Math.sin(yaw)),y:r*scale*y,z:r*(z*Math.cos(yaw)-tx*Math.sin(yaw))}
}
export function tileAt(p:Pane,t:number){
  const u=ease(p.at-.57,p.at,t)
  const step=pulse(t,p.at+.046,.132)
  const yaw=-.21+.257*ease(83.45,89.51,t)
  const r=195+79*(1-u)**1.52
  const x=p.cx+1.77*(1-u),y=p.cy-1.44*(1-u)
  return {u,step,yaw,x,y,r,center:lensPoint(x,y,r,yaw)}
}
function panel(c:C,p:Pane,t:number,highlight:number){
  const {x,y,r,yaw,u,step,center}=tileAt(p,t)
  if(u===0)return
  const point=(i:number,size:number,z=0)=>{
    const a=(i-.5)*TAU/6
    const tilt=(1-u)*1.37
    const dx=Math.cos(a)*size,dy=Math.sin(a)*size
    return lensPoint(x+dx*Math.cos(tilt),y+dy,r+z+dx*Math.sin(tilt)*37,yaw)
  }
  const edge=(size:number,z=0)=>{
    const path=new Path2D()
    for(let i=0;i<6;i++){
      const v=point(i,size,z)
      path.lineTo(v.x,v.y)
    }
    path.closePath()
    return path
  }
  const a=center.x,b=center.y
  c.save()
  c.globalAlpha*=ease(.04,.54,u)
  const rim=tint(c,a-22,b-31,a+11,b+38,'#ffeeb2','#ca8941','#ffefb3','#99552d','#77421f','#ffd37d')
  paint(c,edge(.979,-3.7),'#321e151c',3.36,'#0a1a28ce')
  const glass=edge(.976)
  paint(c,glass,tint(c,a-8,b-36,a+6,b+30,'#c2fafb36','#52c4db31','#c4fff935','#2ddbc62a','#0b7d952e'),2.31,rim)
  const light=highlight*.71+pulse(a-b*.21,highlight*540-272,49)*.77
  c.save();c.clip(glass)
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.72*step+.63*light
  const beam=tint(c,a-22,b-18,a+30,b+23,'#fdffbd','#ccfffa30','#ffea9809','#8fffd2b3')
  c.fillStyle=beam;c.fillRect(a-63,b-65,128,128)
  paint(c,'M'+(a-46)+' '+(b-12)+'l67 -40v21l-52 32z','#fffdc788')
  c.restore()
  paint(c,edge(.89),null,.97,'#e6ffd19e')
  const k=point(5,.944)
  oval(c,k.x,k.y,1.27,1.26,'#ffefa8',0,.48,'#9f6233')
  if(step>.013){
    c.globalAlpha*=step
    c.globalCompositeOperation='screen'
    spot(c,a,b,57,47,'#79ffe199','#79fbf750','#49ecd300')
    spot(c,k.x,k.y,19,17,'#ffffce','#ffd07200')
    paint(c,glass,null,2.8,'#fffabf')
  }
  c.restore()
}

export function shield(c:C,t:number,flare:CanvasImageSource){
  if(t<events.latch(0)-.57)return
  const shine=ease(87.72,89.24,t)
  for(const p of patches)panel(c,p,t,shine)
  const last=pulse(t,87.963,.28)
  c.save();c.globalCompositeOperation='screen'
  if(last>.001){
    const l=tileAt(patches.at(-1)!,t).center
    c.globalAlpha=.9*last
    spot(c,l.x,l.y,192,165,'#ffe68b85','#ffca6400')
    const size=54+48*last
    c.drawImage(flare,l.x-size,l.y-size,size*2,size*2)
  }
  for(let i=0;i<4;i++){
    const f=pulse(t,88.16+i*.21,.218)
    if(f<.01)continue
    const {x,y}=tileAt(patches[[16,23,31,4][i]],t).center
    const s=9+f*17
    c.globalAlpha=.84*f
    c.drawImage(flare,x-s,y-s,2*s,2*s)
  }
  c.restore()
}
