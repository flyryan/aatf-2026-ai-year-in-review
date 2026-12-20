import type {Shot} from './art.ts'
import {type C,TAU,ease,paint,oval,pulse,tint,spot,type as label} from '../overture/paint.ts'
import {source,at,alpha,edge,star,flecks,rand} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {enter,room,bezier} from './studio.ts'

// S-1, six months ended June 30. Round for the labels only.
// Both rods are drawn in one perspective plane. No minimum bar size.
const dollarsInMillions=[1163,16286]
export function column(i:number,t:number){
  const h=315*dollarsInMillions[i]/dollarsInMillions[1]
  const rise=i?ease(149.5,151.8,t):ease(148,149,t)
  return {rise,h:h*rise,x:i?557.24:442.4,stop:i?151.8:149,
    amount:'$'+(dollarsInMillions[i]/1000).toFixed(1)+'B'}
}
function camera(w:number,h:number,t:number){
  const k=travel(t,[[145,1.97],[146.82,1.43],[148.21,1.23],[149.28,1.16],[151.76,1.01],[152.67,1.018],[155,1.29]])
  const y=travel(t,[[145,528],[146.99,466],[149,446],[151.9,376],[154.97,321]])
  return room(w,h,510,y,568,675,k,.69,.508,.635)
}
export const till=(w:number,h:number,t:number)=>at(camera(w,h,t),516,475)

function crank(c:C,t:number,im:HTMLImageElement){
  const phase=(ease(147.8,149,t)+2*ease(149.42,151.8,t))*TAU-.14
  const x=734-10*Math.cos(phase)+16*Math.sin(phase),y=559-49*Math.cos(phase)
  c.save()
  // Continue the architecture behind the moving grip, with a straight
  // vertical seam along the back edge of the cabinet.
  c.clip(new Path2D('M729 492H798V574H729L722 549 719 544 719 535Z'))
  const plate=source(im)
  c.save();c.translate(1595,0);c.scale(-1,1)
  c.drawImage(plate,0,0,1000,750)
  c.restore();c.restore()
  const metal=tint(c,722,0,745,0,'#673e20','#e3ad56','#ffd994','#70411e','#9d692e')
  const met=tint(c,0,550,0,573,'#392719','#e5af69','#764d23','#382014')
  edge(c,[724,559],[734,559],21,'#110f11')
  edge(c,[724,559],[734,559],17,met)
  oval(c,734,559,6,10,metal,0,2,'#221720')
  const arm=new Path2D()
  arm.moveTo(734,559)
  arm.bezierCurveTo(739,559+(y-559)*.39,x+6,y-.31*(y-559),x+7,y)
  paint(c,arm,null,10,'#180f14')
  paint(c,arm,null,7.3,metal)
  c.save();c.translate(x+5,y);c.rotate(.045*Math.sin(phase))
  paint(c,'M0 -6C17 -3 24 -12 37 -9Q51 -6 43 6C35 16 17 4 0 6Z',
    tint(c,0,-11,0,11,'#4b2115','#bc7444','#723716','#311416','#41241c'),2.4,'#150e14')
  paint(c,'M15 -4Q32 -11 39 -5',null,1.97,'#ebac71ad')
  oval(c,0,0,4,8,tint(c,-4,0,4,0,'#452f1f','#ffd78f','#825829'),0,1.85,'#170f15')
  c.restore()
}

function rod(c:C,i:number,t:number){
  const {h,rise,x,stop,amount}=column(i,t)
  if(rise===0)return
  const y=458-h,r=19.47
  const glow=pulse(t,stop,.27)+.35*rise
  c.save()
  c.beginPath();c.rect(x-28,34,56,424);c.ellipse(x,458,r,4.1,0,0,TAU);c.clip()
  c.fillStyle=tint(c,x-r,0,x+r,0,'#49291a','#f0b455','#fff6b4','#e29636','#8b461a','#753c17','#ffc45f','#573b25')
  c.fillRect(x-r,y,2*r,h+6)
  for(let j=0;j<15;j++){
    const v=y+7+j*315/14
    if(v>464)break
    paint(c,'M'+(x-r)+' '+v+'q19 5 39 0',null,1.66,'#6a391a')
    paint(c,'M'+(x-r)+' '+(v+1.5)+'q19 5 39 0',null,.78,'#ffe8a5')
  }
  oval(c,x,y,r,3.8,'#ffe98f',0,1.86,'#754216')
  c.fillStyle=tint(c,0,438,0,464,'#2d171200','#2d17128b')
  c.fillRect(x-r,438,2*r,29)
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  alpha(c,glow,()=>{
    spot(c,x,y,91,61,'#ffb74e95','#d8952500')
    spot(c,x,458-h*.5,102,Math.max(38,h),'#ffb2404b','#d8872300')
  })
  c.restore()
  const side= i?1:-1
  alpha(c,ease(.04,.88,rise),()=>{
    const X=x+side*52,Y=y-16
    edge(c,[x,y-1],[x+side*22,y-8],1.67,'#ffd381')
    star(c,x,y,5+9*glow)
    const anchor=Y-54
    label(c,String(2025+i),X,anchor,33,'#ffd48a','600 Jet','center')
    label(c,amount,X,Y,43,'#fff8df','900 Gotham','center')
  })
}

function receipt(c:C,t:number){
  const open=ease(146.79,147.68,t)
  // The form settles directly under the platen. The closing air current
  // catches the free end and carries it up and across the lens.
  const escape=ease(153.41,154.88,t)
  if(!open||escape===1)return
  const [x,y]=bezier([504,583],[450,512],[344,260],[770,-105],escape)
  const k=1+2.3*escape
  const height=140*open
  edge(c,[423,592],[578,592],9,'#201715')
  edge(c,[423,596],[578,596],1.6,'#fcdc95')
  spot(c,510,635,58+open*76,41+open*41,'#280e0ce1','#2c130e00')
  alpha(c,1-ease(.78,1,escape),()=>{
    c.save()
    c.translate(x,y);c.rotate(-escape*.93);c.scale(k,k)
    c.beginPath();c.rect(-150,6,300,height+57);c.clip()
    c.translate(0,height-131)
    const bend=11*Math.sin(4.6*open)+5+36*Math.sin(escape*6.1)
    const body=new Path2D()
    body.moveTo(-76,0)
    body.lineTo(76,0)
    body.bezierCurveTo(76,41,68+bend,93,82,145)
    body.quadraticCurveTo(4,145-1.4*bend,-83,145)
    body.bezierCurveTo(-103+bend,108,-72,31,-76,0)
    paint(c,body,tint(c,0,0,10,146,'#907353','#f9dfb0','#fff9e3','#fff8de','#cf9d62'),1.9,'#4a2d24')
    label(c,'FORM',0,45,16,'#72563d','600 Jet','center')
    label(c,'S-1',0,81,34,'#3b2822','900 Gotham','center')
    for(let j=0;j<5;j++)edge(c,[-53,91+j*6],[16+32*rand(j),91+j*6],1.6,'#785c3f')
    c.restore()
  })
}

export const filing:Shot=(c,w,h,t,a)=>{
  const f=camera(w,h,t)
  enter(c,f,a.exchange)
  crank(c,t,a.exchange)
  rod(c,0,t)
  rod(c,1,t)
  receipt(c,t)
  flecks(c,t,525,334,570,497,43)
  c.restore()
}
