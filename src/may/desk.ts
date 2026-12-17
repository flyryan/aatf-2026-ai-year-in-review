import {type C,ease,mix,oval,paint,pulse,spot,tint,type,TAU} from '../overture/paint.ts'
import {shot,lens,plate,dolly,type Frame} from '../march/camera.ts'
import {clock,journal} from '../april/journal.ts'
import {scorecard} from '../april/cards.ts'
import type {Art} from './art.ts'
import {steps,stepAt,stampAt} from './timing.ts'

export const ink='#192a39',brown='#60381b'
export function worktop(c:C,wood:HTMLImageElement,f:Frame){
  const bottom=f.top+f.h*f.width/f.w,right=f.left+f.width
  // Continue the walnut grain past all four edges as the camera tracks.
  for(let i=Math.floor(f.left/1000);i*1000<right;i++){
    for(let j=Math.floor(f.top/562.5);j*562.5<bottom;j++){
      c.save()
      c.translate((i+(i&1))*1000,(j+(j&1))*562.5)
      c.scale(i&1?-1:1,j&1?-1:1)
      c.drawImage(wood,-.45,-.45,1000.9,563.4)
      c.restore()
    }
  }
}

export function paper(c:C,stock:HTMLImageElement,x:number,y:number,w:number,h:number,r:number,curl=0){
  c.save()
  c.translate(x,y)
  const shape=new Path2D()
  shape.moveTo(-w*.5,-h*.5)
  shape.quadraticCurveTo(-w*.08,-h*.5-curl,w*.5,-h*.5)
  shape.lineTo(w*.5,h*.5)
  shape.quadraticCurveTo(w*.23,h*.5-curl,-w*.5,h*.5)
  shape.closePath()
  c.rotate(r)
  c.save()
  c.translate(-4,5+curl)
  c.shadowColor='#210f09c4';c.shadowOffsetX=-1;c.shadowOffsetY=2;c.shadowBlur=10
  paint(c,shape,'#24110b88')
  c.restore()
  paint(c,shape,'#f5e2b9',1.8,'#593823')
  c.clip(shape)
  c.drawImage(stock,-w*.5,-h*.5-curl,w,h+2*curl)
  c.fillStyle=tint(c,-w*.5,0,w*.5,0,'#92542628','#fff8e413','#fff7de35','#eaaa4320','#83582b24')
  c.fillRect(-w*.5,-h*.5-curl,w,h+2*curl)
  c.restore()
}

function article(c:C,a:Art,t:number,entry:number){
  const slide=ease(.21,1.39,t)
  const shift=1-slide
  c.save();c.translate(-101+shift*370,273+shift*entry)
  c.rotate(-.075-.16*shift)
  const curl=pulse(t,.83,.33)
  for(const [j,rot] of [.095,-.061,.027,0].entries()){
    paper(c,a.stock,-(3-j)*3,(3-j)*4,447,403,rot,4*curl)
  }
  c.lineCap='round'
  type(c,'May 1, 2026',0,-155,16,'#7a4632','600 Jet','center')
  type(c,'Primitive sets',0,-109,41,ink,'bold Georgia','center')
  paint(c,'M-190 -86H190 M-190 -83H190',null,.81,ink)
  // Each successive integer divides its predecessor. The printed chain
  // shares 10 with the 6, 10, 15 example written during April.
  for(const [i,n] of steps.entries()){
    const x=82*(i-2),y=-17,at=stepAt(i),on=ease(at-.085,at+.09,t)
    if(i>0){
      const f=ease(at-.404,at-.02,t)
      c.strokeStyle=ink;c.lineWidth=2.65;c.beginPath()
      c.moveTo(x-54,y);c.lineTo(x-54+26*f,y);c.stroke()
    }
    c.save();c.globalAlpha*=.129+.871*on
    oval(c,x,y,27,27,on>.5?'#fff5d7':'#85663724',0,2.3,ink)
    type(c,String(n),x,y+8,24,ink,'700 Gotham','center')
    c.restore()
    const beat=pulse(t,at+.069,.228)
    if(beat>.005){
      c.save();c.globalAlpha*=beat
      spot(c,x,y,42,42,'#ec9f3645','#fabb4100');c.restore()
    }
  }
  const pen=ease(4.99,5.65,t)
  if(pen>0){
    c.beginPath();c.ellipse(.5,-17,33,32,.1,-2.1,-2.1+TAU*1.07*pen)
    c.strokeStyle='#be3a2b';c.lineWidth=3;c.stroke()
  }
  type(c,'Each number divides the one before it.',0,53,18.5,ink,'600 Work','center',398)
  paint(c,'M-190 78H190',null,.92,'#6343268b')
  for(const [i,line] of ['Boris Alexeev, Kevin Barreto, Yanyang Li,','Jared Duker Lichtman, Liam Price,','Jibran Iqbal Shah, Quanyu Tang, Terence Tao'].entries())
    type(c,line,0,109+25*i,17.7,ink,'500 Work','center',393)
  c.restore()
}

function house(c:C,x:number,on:number,stamp:number){
  c.save();c.translate(x,0)
  const tint=on>.42?'#ac3726':ink
  c.scale(1+.035*stamp,1-.05*stamp)
  c.lineWidth=4;c.lineCap='round';c.lineJoin='round'
  paint(c,'M-29 -5L0 -30L29 -5 M-22 -11V22H-6V3H6V22H22V-11 M11 -21V-29H18V-15',null,4,tint)
  if(on>0){
    c.globalAlpha*=on
    c.translate(0,-56-3*stamp)
    paint(c,'M0 13V-16 M-12 -4L0 -16L12 -4',null,4.6,tint)
  }
  c.restore()
}

function ledger(c:C,a:Art,t:number){
  const stamps=[0,1,2,3].map(i=>pulse(t,stampAt(i)+.023,.071))
  c.save();c.translate(-1183,266);c.rotate(-.085)
  c.save()
  c.shadowColor='#29130ee0';c.shadowOffsetX=-8;c.shadowOffsetY=12;c.shadowBlur=21
  c.drawImage(a.account,-922,-460,1380,920)
  c.restore()
  const blue='#23354e'
  type(c,'Household spending',29,-185,36,blue,'bold Georgia','center',401)
  type(c,'Poorest households in the test',29,-125,22,blue,'600 Work','center',404)
  for(let i=0;i<5;i++)house(c,-141+85*i,i===4?0:ease(stampAt(i)-.027,stampAt(i)+.045,t),stamps[i]||0)
  c.save();c.globalAlpha*=ease(5.49,6.06,t)
  type(c,'4 in 5',29,125,69,'#a42f21','900 Gotham','center')
  type(c,'estimates were too high',29,181,26,blue,'600 Work','center',390)
  c.restore()
  c.save();c.translate(-340,20);c.rotate(.216)
  c.shadowColor='#180f0bc5';c.shadowOffsetX=-4;c.shadowOffsetY=7;c.shadowBlur=8
  c.drawImage(a.nib,-62,-248,124,496);c.restore()
  c.restore()
}

export function documents(c:C,w:number,h:number,time:number,low:boolean,a:Art){
  const t=low?time<9?7:16:time
  const aspect=w/h,small=aspect<1.12
  const end=shot(w,h,691,255,(small?Math.max(582,aspect*786):Math.max(898,536*aspect))/1.033,small?.5:.681,small?.605:.462)
  const paperWidth=small?Math.max(542,aspect*811):Math.max(920,570*aspect)
  const wide=small?Math.max(627,aspect*1005):Math.max(1084,730*aspect)
  const pan=ease(.09,1.93,t),left=ease(8.37,10.38,t)
  const u=small?.5:.698,v=small?.631:.506
  const f1=shot(w,h,-105,275,paperWidth/(1+.046*ease(1.65,8.2,t)),u,v)
  const f2=shot(w,h,-1154,253,wide/(1+.077*ease(10.41,18.91,t)),u,v)
  const f=dolly(dolly(end,f1,0,256,pan),f2,-491,263,left)
  c.save();lens(c,f)
  // Pick up April's last exposure exactly, including the extensions above
  // and below the scorecard. Track the same grain as the camera pans.
  if(pan<1)plate(c,a.walnut,f,36,525)
  if(pan>0){
    c.save();c.globalAlpha=pan;worktop(c,a.walnut,f);c.restore()
  }
  if(f.left+f.width>282){
    clock(c,11+t)
    journal(c,11+t,a.stock)
    scorecard(c,a.stock,11+t)
  }
  // The first sheet starts below the lens at every aspect ratio. Its
  // upper corner can be visible before the camera passes the scorecard.
  if(left<1||f.left+f.width>-409)article(c,a,t,end.top+end.width*h/w+35)
  if(f.left< -810)ledger(c,a,t-9)
  c.save();c.globalCompositeOperation='screen'
  spot(c,mix(mix(892,12,pan),-778,left),mix(29,40,pan),mix(377,388,pan),mix(331,391,pan),'#ffc17324','#ffd66600')
  c.restore();c.restore()
}
