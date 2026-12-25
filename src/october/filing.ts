import type {Shot} from './art.ts'
import {type C,TAU,ease,paint,oval,pulse,tint,spot,type as label} from '../overture/paint.ts'
import {source,at,alpha,edge,star,flecks} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {enter,room} from './studio.ts'

// S-1, six months ended June 30. Round for the labels only.
// Both rods are drawn in one perspective plane. No minimum bar size.
const dollarsInMillions=[1163,16286]
export function column(i:number,t:number){
  const h=315*dollarsInMillions[i]/dollarsInMillions[1]
  const rise=i?ease(149.5,151.8,t):ease(148,149,t)
  return {rise,h:h*rise,x:i?557.24:442.4,stop:i?151.8:149,
    amount:'$'+(rise*dollarsInMillions[i]/1000).toFixed(1)+'B'}
}
// The figures are keyed in, then the crank raises that year's rod. The
// painted number keys are 1 to 5 on the back row and 6 to 0 below them.
const keyFor=(digit:number)=>{
  const i=(digit+9)%10
  return i<5?[475+24.3*i,539.4]:[462.4+24.5*(i-5),556.3]
}
const enterKeys=(amount:number,from:number,gap:number)=>[...String(amount)].map((d,i)=>{
  const [x,y]=keyFor(+d)
  return {at:from+i*gap,digit:+d,x,y}
})
export const keystrokes=[...enterKeys(dollarsInMillions[0],147.03,.155),...enterKeys(dollarsInMillions[1],149.05,.081)]

// The tape moves forward with the crank, one printed line at a time.
// The newest line is always the one beside the slot.
const slot=598,stub=15
export const feeds=[[148.24,149,29],[149.86,150.86,25],[151.86,152.14,62]] as const
export const fed=(t:number)=>stub+feeds.reduce((sum,[from,to,length])=>sum+length*ease(from,to,t),0)
const money=(n:number)=>'$'+n.toLocaleString('en-US')+'M'
export const tape=[
  {text:money(dollarsInMillions[0]),from:24,size:18.6},
  {text:money(dollarsInMillions[1]),from:49,size:18.6},
  {text:'×'+Math.round(dollarsInMillions[1]/dollarsInMillions[0]),from:89,size:43}
]

function camera(w:number,h:number,t:number){
  // Open on the filing. Follow the figures up to the keys and the rods.
  const k=travel(t,[[145,2.17],[146.31,2.02],[147.7,1.36],[149.28,1.16],[151.76,1.01],[152.67,1.018],[155,1.31]])
  const y=travel(t,[[145,601],[146.31,592],[147.7,498],[149,446],[151.9,376],[152.9,369],[155,247]])
  const x=travel(t,[[145,384],[146.31,393],[147.7,506],[149,510],[152.9,510],[155,539]])
  return room(w,h,x,y,568,675,k,.69,.508,.635)
}
// The way in is the white of the filing. The way out is the light on top
// of the taller rod.
export const cover=(w:number,h:number,t:number)=>at(camera(w,h,t),347,645)
export const crown=(w:number,h:number,t:number)=>at(camera(w,h,t),column(1,t).x,458-column(1,t).h)

function keys(c:C,t:number,im:HTMLImageElement){
  const plate=source(im)
  for(const {at,x,y} of keystrokes){
    const down=ease(at-.052,at,t)*(1-ease(at+.045,at+.17,t))
    if(!down)continue
    const cap=(dy:number)=>{const p=new Path2D();p.ellipse(x,y+dy,9.2,6.2,0,0,TAU);return p}
    c.save()
    c.globalAlpha*=Math.min(1,down*3);c.fillStyle='#17100d';c.fill(cap(0))
    c.clip(cap(3.6*down));c.drawImage(plate,0,3.6*down,1000,1000*plate.height/plate.width)
    c.restore()
    c.save();c.globalCompositeOperation='screen'
    alpha(c,down,()=>{
      spot(c,x,y+3,30,20,'#ffb54f66','#d8872300')
      oval(c,x,y+3.4*down,7,3.9,'#ffd88a9e')
    })
    c.restore()
  }
}

// The filing the figures come from: a clipped stack of pages, propped
// against the front of the machine with its foot on the table.
function prospectus(c:C){
  spot(c,351,716,86,17,'#1a0a08d9','#1a0a0800')
  c.save()
  c.translate(347,713);c.rotate(-.047)
  c.beginPath();c.moveTo(-47,-126);c.lineTo(59,-120);c.lineTo(66,-2);c.lineTo(-49,3)
  c.closePath();c.fillStyle='#1406057a';c.fill()
  for(let i=4;i>=0;i--){
    const sheet=new Path2D()
    sheet.moveTo(-49+.8*i,-129+.5*i)
    sheet.lineTo(49+1.35*i,-129+.7*i)
    sheet.lineTo(53+1.35*i,-1+.95*i)
    sheet.quadraticCurveTo(4,2.2+.95*i,-53+.5*i,-1+.95*i)
    sheet.closePath()
    paint(c,sheet,i?tint(c,-50,0,56,0,'#c9a877','#e8cf9e'):
      tint(c,-49,-129,53,0,'#fff6dd','#fffbee','#fbeccb','#dcb77f'),i?.8:1.5,i?'#7b5a3c':'#4a2d24')
  }
  label(c,'FORM',0,-91,14.5,'#7a5a3c','600 Jet','center')
  label(c,'S-1',0,-56,39,'#2f211d','900 Gotham','center')
  edge(c,[-33,-45],[33,-45],1.5,'#b5673a')
  label(c,'Anthropic',0,-29,14.6,'#4b332a','900 Gotham','center')
  for(let j=0;j<2;j++)edge(c,[-30+7*j,-18+7*j],[30-7*j,-18+7*j],1.5,'#a98a62')
  // A binder clip holds the pages. Its wire handles lie flat.
  paint(c,'M-8 -133C-10 -118 -7 -113 0 -113S10 -118 8 -133',null,2.5,'#181316')
  paint(c,'M-8 -133C-10 -118 -7 -113 0 -113S10 -118 8 -133',null,1.2,'#d8dade')
  paint(c,'M-15 -138H15L18 -124H-18Z',tint(c,0,-138,0,-124,'#5a5660','#29252d','#141116'),1.5,'#0d0a0e')
  edge(c,[-14,-136],[13,-136],1,'#a9a5b096')
  c.restore()
}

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
  // The figure counts with its rod. The second waits until it stands clear above
  // the first.
  alpha(c,i?ease(.32,.46,rise):ease(.04,.24,rise),()=>{
    const X=x,Y=y-23
    star(c,x,y,5+9*glow)
    const anchor=Y-54
    label(c,String(2025+i),X,anchor,33,'#ffd48a','600 Jet','center')
    label(c,amount,X,Y,43,'#fff8df','900 Gotham','center')
  })
}

function receipt(c:C,t:number){
  const length=fed(t),half=54
  const lip=()=>{
    edge(c,[500-half-7,slot],[500+half+7,slot],7.5,'#1a100f')
    edge(c,[500-half-7,slot+4.2],[500+half+7,slot+4.2],1.5,'#f6d38c')
  }
  lip()
  // The loose end bows a little while the crank feeds it, and settles.
  const going=feeds.reduce((sum,[from,to])=>sum+pulse(t,(from+to)/2,.7*(to-from)),0)
  const stir=2.4*Math.sin(t*2.1)+3.2*going*Math.sin(t*17)
  const sway=(length/140)**1.6*stir
  const foot=slot+length
  if(length>74)spot(c,503+sway,foot-1,79,15,'#1a0a08c4','#1a0a0800')
  c.save()
  c.beginPath();c.rect(400,slot,200,200);c.clip()
  const body=new Path2D()
  body.moveTo(500-half,slot-3)
  body.lineTo(500+half,slot-3)
  body.bezierCurveTo(500+half,slot+.3*length,500+half+sway*.4,slot+.7*length,500+half+2+sway,foot)
  // The torn end curls toward us.
  for(let i=1;i<=12;i++)body.lineTo(500+half+2+sway-(2*half+4)*i/12,foot+(i%2?1.8:-.4)+3.4*Math.sin(Math.PI*i/12))
  body.bezierCurveTo(500-half+sway*.4,slot+.7*length,500-half,slot+.3*length,500-half,slot-3)
  c.save();c.translate(5,4);c.fillStyle='#1406055c';c.fill(body);c.restore()
  paint(c,body,tint(c,500-half,0,500+half,0,'#e6cd9c','#fff8e4','#fffdf4','#fdf1d3','#d5b27c'),1.6,'#4a2d24')
  c.save();c.clip(body)
  // Shade from the slot, then the soft bend over the foot of the cabinet.
  c.fillStyle=tint(c,0,slot,0,slot+22,'#3a1d1199','#3a1d1100');c.fillRect(430,slot,140,22)
  c.fillStyle=tint(c,0,656,0,690,'#8c5b2c00','#8c5b2c2e','#8c5b2c00');c.fillRect(430,656,140,34)
  c.fillStyle=tint(c,0,foot-13,0,foot+4,'#fff8e400','#fffdf4c9','#c7995f94');c.fillRect(430,foot-13,140,18)
  for(const [i,{text,from,size}] of tape.entries()){
    const y=foot-from
    if(y<slot-4)continue
    const lean=sway*(1-from/length)*.8
    const last=i===tape.length-1
    label(c,text,500+lean,y,size,last?'#a3341f':'#35251f',last?'900 Gotham':'600 Jet','center')
    if(last)edge(c,[462+lean,y+13.4],[538+lean,y+13.4],1.6,'#6f5139')
  }
  c.restore();c.restore()
  // The result warms the paper as the bell rings.
  c.save();c.globalCompositeOperation='screen'
  alpha(c,pulse(t,feeds[2][1]+.05,.34),()=>spot(c,500,slot+36,96,52,'#ffbd5c6b','#d8872300'))
  c.restore()
}

export const filing:Shot=(c,w,h,t,a)=>{
  const f=camera(w,h,t)
  enter(c,f,a.exchange)
  crank(c,t,a.exchange)
  keys(c,t,a.exchange)
  rod(c,0,t)
  rod(c,1,t)
  receipt(c,t)
  prospectus(c)
  flecks(c,t,525,334,570,497,43)
  c.restore()
}
