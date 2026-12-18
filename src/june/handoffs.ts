import {type C,ease,mix,paint,spot,tint} from '../overture/paint.ts'
import {at} from './camera.ts'
import {fleetFrame} from './fleet.ts'
import {stations,bench} from './pins.ts'
import {globeFrame} from './globe.ts'
import {signalView,traceAt} from './signals.ts'

// At the front of the diagnostics bench the camera passes under a
// steel apron. Only draw a room on its own side of that moving edge.
export function lowerShelf(c:C,w:number,h:number,u:number,old:()=>void,next:()=>void){
  const r=Math.min(w*.131,.094*h),y=mix(h+2.52*r,-2.52*r,u)
  const m=.044*w
  for(const above of [true,false]){
    c.save()
    c.beginPath()
    c.moveTo(-2,above?-2:h+2);c.lineTo(-2,y-m-.5)
    c.lineTo(w+2,y+m+.5);c.lineTo(w+2,above?-2:h+2);c.clip()
    if(above)old();else next()
    c.restore()
  }
  c.save();c.translate(0,y-m);c.transform(1,.088,0,1,0,0)
  c.fillStyle=tint(c,0,-2*r,0,2*r,'#02101c00','#071522ba','#030c15','#060e17ad','#0c182400')
  c.fillRect(-1,-2*r,w+2,4*r)
  c.fillStyle=tint(c,0,-r,0,r,'#0d1823','#2a4250','#0f2330','#111821','#06101a','#03121e')
  c.fillRect(-1,-r,w+2,2*r)
  for(const v of [-.928,-.75,.346,.448,.66,.91]){
    c.fillStyle=v<0?'#9dbabd3b':'#06111cde'
    c.fillRect(-1,v*r,w+2,.034*r)
  }
  c.restore()
}

export function indicator(c:C,next:C,w:number,h:number,t:number,u:number){
  const near=stations[7]
  const lamp=bench([near.center+17,near.at-88,8])
  const table=fleetFrame(w,h,t),f=globeFrame(w,h,t)
  const [a,b]=at(table,lamp.x,lamp.y)
  const [x,y]=at(f,694,274)
  const join=ease(.11,.71,u)
  const cx=mix(a,x,join),cy=mix(b,y,join),r=181*w/f.width
  const size=mix(lamp.k*15*w/table.width/r,1,join)
  // No room edges can enter the iris while its image is scaled.
  // Bring the room up only at full scale, behind the settled globe.
  const fade=ease(.71,1,u),shine=Math.sin(u*Math.PI)
  next.save()
  next.globalCompositeOperation='destination-in'
  const g=next.createRadialGradient(x,y,.71*r,x,y,1.155*r)
  g.addColorStop(0,'#000');g.addColorStop(.71,'#000');g.addColorStop(1,'rgba(0,0,0,'+fade+')')
  next.fillStyle=g;next.fillRect(0,0,w,h);next.restore()
  c.save();c.globalAlpha=u
  c.fillStyle='#091a28';c.fillRect(0,0,w,h)
  c.globalAlpha=ease(.11,.51,u)
  c.translate(cx,cy);c.scale(size,size);c.translate(-x,-y)
  c.drawImage(next.canvas,0,0)
  c.restore()
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=shine
  spot(c,cx,cy,r*(.64+size),r*(.3+size),'#8affdcda','#3ecbc459','#2e739500')
  c.restore()
}

export function bearing(c:C,next:C,w:number,h:number,t:number,u:number){
  const f=globeFrame(w,h,t)
  const [x,y]=at(f,694,274)
  const r=214*w/f.width
  // The brass rim remains legible while the room and its warm light
  // fall away. Resolve the centre to iron before pulling back.
  next.save();next.globalCompositeOperation='destination-in'
  next.translate(x,y);next.scale(.738,1)
  const mask=next.createRadialGradient(0,0,.12*r,0,0,r*1.16)
  const black=(p:number)=>'rgba(0,0,0,'+p+')'
  mask.addColorStop(0,black(ease(.071,.743,u)))
  mask.addColorStop(.72,black(ease(.104,.77,u)))
  mask.addColorStop(.86,black(ease(.47,.99,u)))
  mask.addColorStop(1,black(ease(.11,.79,u)))
  next.fillStyle=mask;next.fillRect(-3*w,-2*h,6*w,4*h)
  next.restore()
  c.drawImage(next.canvas,0,0)
}

// Sweep two traces across the silicon before the glass of the monitor
// appears. They share exactly the same signal and coordinates as the CRT.
export function oscilloscope(c:C,next:C,w:number,h:number,t:number,u:number){
  const f=signalView(w,h,t),y=(206-f.top)*f.k
  const k=ease(.08,.88,u)
  if(k>0){
    const extent=Math.max(y,h-y)+.43*h+.12*w
    next.save();next.globalCompositeOperation='destination-in'
    next.translate(0,y+.063*w);next.transform(1,-.126,0,1,0,0)
    const wide=k*extent
    const g=tint(next,0,-wide,0,wide,'#0000','#000','#000','#000','#0000')
    next.fillStyle=g;next.fillRect(0,-h*3,w,h*6)
    next.restore()
    c.save();c.globalAlpha=ease(.07,.64,u)
    c.drawImage(next.canvas,0,0)
    c.restore()
  }
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=Math.sin(Math.PI*u)*.896
  c.scale(f.k,f.k);c.translate(-f.left,-f.top)
  c.transform(1,-.126,.045,1,274,141)
  for(const i of [0,1]){
    const p=new Path2D()
    const color=i?'#ffd372':'#74f3ea'
    for(let x=9;x<=236;x+=.75)p.lineTo(x,traceAt(x,t,i))
    paint(c,p,null,12.4,color+'18')
    paint(c,p,null,3.6,color+'64')
    paint(c,p,null,.89,color)
  }
  c.restore()
}
