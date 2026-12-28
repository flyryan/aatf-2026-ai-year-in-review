import {type C,TAU,type,ease,oval,spot,tint,paint,pulse,sheet} from '../overture/paint.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {lookout} from './lookout.ts'
import {reveal} from '../july/frame.ts'
import {rand} from '../stage/math.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,at,cream,edge,flare,lens,plate,view,zoom} from './stage.ts'
import {emptied} from '../overture/kept.ts'

function camera(w:number,h:number,t:number){
  const push=ease(84.18,89.91,t),focus=ease(cues.focus-.78,91.35,t)
  const f=view(w,h,654,264,947,618,.673,.5,.626)
  return zoom(f,766,266,.872+.329*push+2.87*focus,-w*(.041*push+.184*focus))
}
export const lamp=(w:number,h:number,t:number)=>at(camera(w,h,t),615,33)

// A schematic with a single optical axis. Both the tissue and the
// surgeon's highlighted boundaries move in the endoscope's coordinate
// system, so the outlines cannot drift when the view changes.
const glass=new Path2D('M606 152Q606 145 612 144L905 107Q915 106 915 114L915 399Q915 410 907 409L613 393Q605 393 605 387Z')
const vessels=[
  new Path2D('M-78 130C-104 41 -30 70 -40 4S-89 -35 -66 -118'),
  new Path2D('M76 134C100 48 34 66 43 4S95 -25 68 -129')
]
const nerves=[
  new Path2D('M-110 23Q-75 -55 -17 -36C15 -26 54 -43 71 -102'),
  new Path2D('M108 25Q70 -50 19 -37C-37 -22 -45 -63 -63 -110')
]
const coral='#ff8d83',gold='#ffe596'
function highlight(c:C,paths:Path2D[],color:string,d:number,p:number){
  if(p<=0)return
  c.save();c.globalCompositeOperation='screen'
  for(const path of paths){
    c.setLineDash([p*285,400])
    paint(c,path,null,d+6,color+'26')
    paint(c,path,null,d,color+'a1')
    paint(c,path,null,1.7,color)
  }
  c.restore()
}
function feed(c:C,t:number,low:boolean){
  c.save();c.clip(glass)
  c.fillStyle=tint(c,623,324,891,96,'#071828','#123548','#081726')
  c.fillRect(582,89,365,350)
  c.translate(762,263);c.transform(1,-.029,0,.984,0,0)
  c.save()
  c.beginPath();c.arc(0,0,116,0,TAU);c.clip()
  const v=ease(85.4,89.93,t)
  const tx=6-9*v,ty=2+5*Math.sin(t*1.6),angle=.023+.053*Math.cos(t),scale=.967+.13*v
  const co=Math.cos(angle)*scale,si=Math.sin(angle)*scale
  c.transform(co,si,-si,co,tx,ty)
  c.fillStyle=tint(c,-108,-117,118,117,'#132438','#305777','#14435b','#083353')
  c.fillRect(-160,-160,320,320)
  for(let i=0;i<78;i++){
    const p=TAU*rand(i*13),r=18+126*rand(i+123)
    const x=r*Math.cos(p),y=r*Math.sin(p)
    c.save();c.translate(x,y);c.rotate(.68-p)
    spot(c,0,0,26+27*rand(i*5),12+21*rand(i+9),i%2?'#7bb8cb35':'#020f2744','#739dca00')
    c.restore()
  }
  spot(c,0,27,60,57,'#80adbe','#537c9f','#2c617a00')
  for(const [i,path] of vessels.entries()){
    paint(c,path,null,22.7,'#111d3d6c')
    paint(c,path,null,17.3,'#8f6881');paint(c,path,null,11.45,'#ae7d87')
    c.save();c.translate(-2,-3)
    paint(c,path,null,3.12,'#efb8ad70')
    c.restore()
    const sign=i?1:-1
    for(let j=1;j<=5;j++){
      c.save();c.scale(sign,1)
      const x=44+rand(j)*12,y=22+j*10
      const p=new Path2D();p.moveTo(x,y)
      p.bezierCurveTo(x+31,y+15,x+25,y-57*rand(j*14),114,y-61+rand(j)*38)
      paint(c,p,null,2.4-j*.22,'#c080938c')
      c.restore()
    }
  }
  for(const path of nerves){
    paint(c,path,null,15,'#12324e91')
    paint(c,path,null,11.5,'#adc0b6')
    paint(c,path,null,5.1,'#dece9a')
    paint(c,path,null,1.33,'#f7edc7d4')
  }
  // The two labels go before the camera moves in towards the text.
  const away=low?1:1-ease(cues.focus-.82,cues.focus-.5,t)
  const nerve=low?1:ease(86.31,87.39,t),vessel=low?1:ease(88.19,89.12,t)
  highlight(c,nerves,gold,16,nerve)
  highlight(c,vessels,coral,23,vessel)
  c.restore()
  oval(c,0,0,116,116,'transparent',0,2,'#83bbce72')
  for(const [amount,color,text,x,y,px,py] of [[nerve,gold,'Nerves',-119,-86,-45,-63],
    [vessel,coral,'Vessels',60,96,51,47]] as const){
    alpha(c,amount*away,()=>{
      const dx=tx+co*px-si*py,dy=ty+si*px+co*py
      const u=x<0?x+23:x+12
      edge(c,[u,y+(y<0?4:-14)],[dx,dy],1.09,color)
      oval(c,dx,dy,2.41,2.41,color)
      c.textAlign='left';c.font='700 14px Gotham';c.lineWidth=4;c.strokeStyle='#0a2330';c.strokeText(text,x,y)
      type(c,text,x,y,14,cream,'700 Gotham')
    })
  }
  c.restore()
}

let street:C|undefined,glider:Glider|undefined
emptied(()=>{street=undefined},'august')
export function london(w:number,h:number,t:number){
  const look=ease(89.87,93.5,t)
  return zoom(view(w,h,631,215,792,458,.68,.539,.596),611,206,1.43-.32*look,-w*look*.04)
}
export function vista(c:C,w:number,h:number,t:number,image:HTMLImageElement,passenger:HTMLImageElement,low:boolean,f=london(w,h,t),move=0){
  c.save();lens(c,f)
  plate(c,f,image)
  c.save();c.globalCompositeOperation='screen'
  spot(c,734,175,143,81,'#fff1b4df','#ffaf8238','#ffd58600')
  spot(c,734,176,144,4,'#fbeecaae','#ffce6b00')
  for(let i=1;i<=92;i++){
    const v=rand(i+7)
    const x=731-93*v+(rand(8*i)-.5)*(13+97*v)
    const y=261+101*v
    const amount=Math.max(0,Math.sin(i*13.5+t*(4+rand(i)*3)))
    if(amount>.87)flare(c,x,y,(4.2+5*v)*amount,gold,.5*amount)
  }
  c.restore()
  glider??=new Glider(0,[[90.52,1023,113,641],[91.49,835,151,624],[92.16,684,115,821],
    [92.96,544,185,1365],[93.81,395,126,1806]],97)
  const pose=glider.pose(t)
  if(pose){
    c.translate(0,-24*ease(1.8,2.8,w/h))
    drawGlider(c,pose)
  }
  c.restore()
  c.save();c.translate(move*w,0)
  lookout(c,w,h,t,passenger,low)
  c.restore()
}

export type WindowView=(c:C,w:number,h:number,t:number,low:boolean)=>void
export const sight:Shot=(c,w,h,t,a,low)=>{
  const f=camera(w,h,t)
  const iris=low?Number(t>=91):ease(cues.focus-.57,91.41,t)
  if(iris<1){
    c.save();lens(c,f);plate(c,f,a.clinic)
    feed(c,t,low)
    c.save();c.globalCompositeOperation='screen'
    const light=.59+.22*pulse(t,85.38,.36)
    c.globalAlpha=light;spot(c,607,46,169,132,'#fff5d2b9','#f3cf8c00')
    spot(c,570,239,122,145,'#94caff33','#a4daee00')
    c.restore();c.restore()
  }
  if(!iris)return
  function outside(target:C){
    if(typeof a.london==='function')a.london(target,w,h,t,low)
    else vista(target,w,h,t,a.london.thames,a.london.lookout,low)
  }
  if(iris===1)outside(c)
  else{
    if(street?.canvas.width!==w||street.canvas.height!==h)street=sheet(w,h)
    outside(street)
    const [x,y]=at(f,762,263)
    reveal(c,street,x,y,iris**1.42,.34)
    alpha(c,.57*Math.sin(iris*Math.PI)**2,()=>{
      c.globalCompositeOperation='screen'
      spot(c,x,y,.79*w,.851*h,'#fff3d7ec','#fedcb249','#f6cf8800')
    })
  }
}
