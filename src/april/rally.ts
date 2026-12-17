import {type C,ease,pulse,spot,tint,paint,oval,keys} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,plate,shot} from '../march/camera.ts'
import {drawAce} from './ace.ts'
import {flightAt,lastDrive,playerAt,returns,robotAt} from './ball.ts'
import {incoming,paw,ping,releaseToPaw} from './catch.ts'

function net(c:C){
  c.save();c.transform(1,.163,0,1,401,361)
  paint(c,'M-22 0L352 0L365 5L5 6Z','#16263279')
  paint(c,'M-25 0L-25 -43L349 -51L349 0Z','#1725378a')
  const wire=new Path2D()
  for(let i=-24;i<348;i+=4.5){
    wire.moveTo(i,0);wire.lineTo(i,-42.2-i*.021)
  }
  for(let j=0;j<11;j++){
    wire.moveTo(-24,-42*j/11);wire.lineTo(348,-50*j/11)
  }
  paint(c,wire,null,.69,'#0a1528b8')
  paint(c,'M-24 -42L349 -50L349 -45L-24 -38Z',tint(c,0,-41,344,-51,'#b3b9be','#fff9db','#e3d7c4'),1.1,'#182034')
  for(const [x,k] of [[-24,.89],[349,1.05]]){
    c.save();c.translate(x,0);c.scale(k,k)
    const metal=tint(c,-4,0,5,0,'#45444a','#63697a','#303441','#131826')
    paint(c,'M-5 3V-49Q0 -53 5 -49V4Z',metal,1.4,'#111424')
    paint(c,'M-4 -46V0',null,.95,'#ffd395')
    if(x>0){
      paint(c,'M-43 -1L7 -4V18L-24 22L-36 6H-43Z','#222733',1.43)
      paint(c,'M-32 1L6 -2 M-1 19V33',null,2.53,'#605a57')
      oval(c,-1,33,5.3,2,'#343949',0,1)
    }else paint(c,'M-6 -1L25 -3L31 0L-6 4Z','#393737',1.16)
    c.restore()
  }
  c.restore()
}

function drives(c:C,t:number,bat:HTMLImageElement){
  const {x,y,k,angle,narrow}=playerAt(t)
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
  // Pivot and foreshorten the blade around the grip. Let the sleeve
  // extend past the left edge for the duration of the follow-through.
  c.transform(narrow,0,.08*(1-narrow),1,0,0)
  c.translate(-733,-254)
  const unit=bat.width/1000
  c.drawImage(bat,430*unit,0,570*unit,bat.height,430,0,570,562.5)
  c.translate(430,0);c.scale(1.32/narrow,1)
  c.drawImage(bat,0,0,430.45*unit,bat.height,-430,0,430.45,562.5)
  c.restore()
}

function reflection(c:C,t:number){
  const {x,floor,z,r}=flightAt(t)
  const hand=playerAt(t),machine=robotAt(t)
  c.save()
  c.clip(new Path2D('M60 400L638 334L952 367L373 487Z'))
  spot(c,hand.x+38,414,95,14,'#18192a8a','#161b2300')
  spot(c,machine.x-22,362,87,12,'#11122360','#0c142100')
  if(t<lastDrive){
    c.save()
    c.globalAlpha*=.96-.71*ease(0,140,z)
    const scale=r*(1.07+z*.0125)
    spot(c,x-.21*z,floor+.045*z,scale*1.48,scale*.58,'#101427','#0b15268a','#0b132400')
    c.restore()
  }
  c.restore()
}

function contacts(c:C,t:number){
  for(const q of returns){
    const dt=t-q.t
    if(dt<0||dt>.17||q.hit==='in flight')continue
    c.save()
    const table=q.hit==='table'
    c.translate(q.x+(q.hit==='player'?18:0),q.floor-q.z-(table?0:q.r))
    c.scale(q.r,q.r)
    c.rotate(table?0:q.hit==='ace'?-1.58:1.58)
    c.globalAlpha*=1-ease(.042,.163,dt)
    for(const side of [-1,1])for(let j=0;j<2;j++){
      c.save();c.rotate(side*(.366+j*.56))
      const d=.79+j*.43+dt*11
      paint(c,'M0 -'+d+'l.092 -.22 -.067 -.92 -.12 .86Z','#fff8d5de')
      c.restore()
    }
    if(table){
      const bounce=ease(0,.17,dt)
      oval(c,0,0,.8+1.58*bounce,.17+.25*bounce,'#fff8e81e',0,.061,'#dfeaffb2')
    }
    c.restore()
  }
}

function rallyView(w:number,h:number,t:number){
  const a=w/h,mobile=a<1.12
  const width=mobile?Math.max(686,813*a):Math.max(907,Math.min(1000,552*a))
  const k=1-ease(3.04,3.94,t)*.155
  const view=width*k
  const pan=keys(t,[[0,.32],[.62,.09],[1.47,.94],[1.66,.96],[2.5,.06],[2.64,.07],[3.52,1],[4.8,1]])
  const cx=500+(pan-.5)*(1000-view)
  return shot(w,h,cx,323,view,.5,mobile?.611:.578)
}

function trail(c:C,w:number,h:number,t:number,low:boolean){
  const position=(when:number)=>{
    const cam=rallyView(w,h,t)
    const q=flightAt(Math.min(when,lastDrive)),s=w/cam.width
    const x=(q.x-cam.left)*s,y=(q.y-cam.top)*s,r=q.r*s
    return when<lastDrive?{x,y,r}:incoming(w,h,when,[x,y],r)
  }
  const {x,y,r}=position(t)
  if(!low&&t<3.865){
    for(let j=0;j<3;j++){
      const path=new Path2D()
      const dt=t-returns.findLast(q=>q.t<=t)!.t
      const len=Math.min(.092-.016*j,dt)
      const from=position(t-len)
      for(let k=0;k<14;k++){
        const v=k/13
        const p=position(t-len*(1-v))
        const shift=(j-1)*p.r*.39
        if(k)path.lineTo(p.x,p.y+shift)
        else path.moveTo(p.x,p.y+shift)
      }
      paint(c,path,null,r*(j===1?.23:.112),tint(c,from.x,from.y,x,y,'#fffce800','#fffce841','#fffce89c'))
    }
  }
  const at=returns.find(q=>Math.abs(t-q.t)<.042&&q.hit!=='in flight')
  const angle=at&&at.hit!=='table'?1.57:0
  ping(c,x,y,r,at?pulse(t,at.t,.023):0,angle)
}

export function drawRally(c:C,w:number,h:number,age:number,low:boolean,hall:HTMLImageElement,bat:HTMLImageElement,caught:HTMLImageElement){
  const t=low?(age<1.8?1.57:age<3.52?3.38:4.29):age
  const cam=rallyView(w,h,t)
  c.save();lens(c,cam)
  if(hall.height>hall.width){
    c.fillStyle='#091424'
    c.fillRect(cam.left-1,cam.top-1,cam.width+2,cam.width*h/w+2)
    c.drawImage(hall,0,-733.33,1000,1777.78)
    if(cam.top< -716){
      c.fillStyle=tint(c,0,-734,0,-641,'#091424','#09142400')
      c.fillRect(0,-734,1000,93)
    }
  }else plate(c,hall,cam,55,528)
  reflection(c,t)
  drawAce(c,t)
  net(c)
  c.save();c.globalCompositeOperation='screen'
  for(let j=1;j<45;j++){
    const x=380+566*rand(23*j)+4*Math.sin(.85*t+j),y=26+263*rand(11*j)+4*t
    oval(c,x,y,.45+.56*rand(j+5),.64,'#fbe5bd60')
  }
  c.restore()
  if(!low)contacts(c,t)
  c.restore()
  const grip=releaseToPaw(t)
  if(grip<1){
    c.save();c.globalAlpha*=1-grip
    trail(c,w,h,t,low)
    c.restore()
  }
  // Both forehands hit the far face. The black rubber, grip and index
  // finger must occlude the ball, its streak and the impact marks.
  c.save();lens(c,cam);drives(c,t,bat);c.restore()
  const v=ease(3.685,4.268,t)
  if(v>0){
    c.save()
    c.globalAlpha*=v
    c.fillStyle=tint(c,0,0,0,h,'#08182812','#071527a1')
    c.fillRect(0,0,w,h)
    c.restore()
  }
  paw(c,caught,w,h,t,'back')
  paw(c,caught,w,h,t,'front')
}
