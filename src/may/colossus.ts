import {type C,ease,mix,oval,paint,pulse,spot,tint,type,keys} from '../overture/paint.ts'
import {shot,lens} from '../march/camera.ts'
import {glider,geometry} from '../april/flightPaper.ts'
import {rand} from '../stage/math.ts'
import type {Art} from './art.ts'
import {rowsAt} from './timing.ts'
import {paper,worktop,ink} from './desk.ts'

// Coordinates follow the rooflights, switchyard and fences on the painted
// aerial plate. The camera moves in the same coordinate space as the light.
const banks=[
  [[301,412,409,476,8],[417,472,526,435,7],[265,386,151,382,6]],
  [[245,372,736,248,38],[372,354,759,256,32]],
  [[551,341,652,311,23],[597,364,807,290,16],[542,376,620,398,6]],
  [[615,430,939,306,27],[702,459,967,319,22],[728,465,981,337,19]]
]
export function colossus(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?7.42:age,aspect=w/h,small=aspect<1.12
  const night=ease(.45,6.88,t)
  const width=small?Math.min(775,Math.max(582,700*aspect)):Math.max(968,488*aspect)
  const span=width*(1-.387*Math.exp(-.39*Math.max(0,t))-.018*(1-ease(0,7,t)))
  const f=shot(w,h,small?608:Math.min(646+.321*span,1000),mix(351,318,night),span,small?.5:1,small?.622:.553)
  c.save()
  c.fillStyle='#091a28';c.fillRect(0,0,w,h)
  lens(c,f)
  c.drawImage(a.memphis,0,0,1000,562.5)
  c.fillStyle='rgba(6,22,52,'+(.03+.52*night)+')';c.fillRect(0,0,1000,563)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=1-.68*night
  spot(c,947,115,318,97,'#ffc55a83','#fd913600')
  for(let i=0;i<78;i++){
    const k=rand(i+41),y=152+104*k,x=737-160*k+51*Math.sin(k*4)+53*(rand(i+120)-.6)
    const strength=.5+.45*Math.sin(i*.55+1.6*t)
    c.fillStyle='rgba(255,194,105,'+strength*.52+')'
    c.fillRect(x,y,2.8+10*rand(i),.59)
  }
  c.restore()
  c.save();c.globalCompositeOperation='lighter'
  for(const [j,rows] of banks.entries()){
    const v=t-rowsAt(j)
    if(v<-.1)continue
    for(const [k,[x0,y0,x1,y1,count]] of rows.entries()){
      for(let i=0;i<count;i++){
        const u=i/(count-1),x=mix(x0,x1,u),y=mix(y0,y1,u)
        const dt=v-u*1.02-k*.094,glow=pulse(dt,.155,.19)
        if(dt<0)continue
        c.save()
        c.globalAlpha*=ease(0,.08,dt)
        const r=(j===2?11:6)*(1+1.45*glow)
        spot(c,x,y,r,r*.82,'#ffb75e5b','#ee72241d','#fe6f1100')
        oval(c,x,y,(j===2?2.32:.95)+glow,.75+glow,'#ffdb95',-.26)
        c.restore()
      }
    }
  }
  // Distant street and perimeter lighting stays much smaller than
  // the nearest row of equipment.
  for(let i=0;i<113;i++){
    const x=897*rand(i+314),y=134+21*rand(i*2+473)
    c.fillStyle='rgba(255,190,79,'+(.75*night*rand(i+28))+')'
    c.fillRect(x,y,1.65,.82)
  }
  for(const [x,y] of [[252,389],[301,414],[453,471],[506,380],[682,458],[925,369],[855,404],[785,412],[785,247],[721,213],[528,263]]){
    c.save();c.globalAlpha*=ease(6.51,7.03,t)
    spot(c,x,y,14,14,'#ffd9919c','#fea24321','#fc501000');oval(c,x,y,1.6,1.4,'#fffade')
    c.restore()
  }
  c.restore()
  // Extend the light falloff into letterbox-width and tall fields of view.
  c.fillStyle=tint(c,0,0,0,132,'#091a28','#091a2800');c.fillRect(-.1,-.5,1001,133)
  c.fillStyle=tint(c,0,470,0,562,'#091a2800','#091a28');c.fillRect(-.1,470,1001,94)
  if(f.left<0){
    const edge=Math.max(143,-f.left*.55)
    c.fillStyle=tint(c,0,0,edge,0,'#091a28','#091a2800');c.fillRect(-1,-1,edge+1,565)
  }
  c.restore()
}

export function funding(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?5.7:age,small=w/h<1.12
  const spread=(small?Math.max(680,w/h*903):Math.max(1168,w/h*604))/(1+.062*ease(1,6.3,t))
  const f=shot(w,h,684,277,spread,small?.5:.696,small?.616:.51)
  c.save();lens(c,f);worktop(c,a.walnut,f)
  const open=ease(-.12,1.48,t),fold=pulse(t,.63,.33)
  c.save()
  c.translate(682+349*(1-open),278+211*(1-open))
  c.rotate(-.139+.145*(1-open))
  const n='#372c28'
  for(let i=5;i>=0;i--)paper(c,a.stock,-i*2.1,i*3.32,517,382,-.004*i,3+fold*5)
  type(c,'AI News Daily',0,-127,54,n,'bold Georgia','center',454)
  paint(c,'M-235 -116H235 M-235 -113H235 M-235 -80H235',null,1.23,n)
  type(c,'BUSINESS',-228,-91,16,ink,'600 Jet')
  type(c,'MAY 28, 2026',229,-91,16,ink,'600 Jet','right')
  type(c,'Anthropic',-230,-29,42,n,'bold Georgia','left',205)
  type(c,'raises',-230,13,39,n,'bold Georgia')
  type(c,'$65 billion',-230,63,45,n,'bold Georgia','left',204)
  c.drawImage(a.print,-6,-58,241,137)
  paint(c,'M-6 -58H235V79H-6Z',null,1.1,n)
  type(c,'Colossus 1',114,101,16,n,'italic Georgia','center')
  paint(c,'M-230 112H232 M-230 160H232',null,1.23,n)
  for(let i=0;i<6;i++){
    for(let j=0;j<2;j++)c.fillStyle='#38241aba',c.fillRect(-229+103*j,77+5*i,83+12*rand(i+2*j),1.65)
  }
  type(c,'FEB',-229,144,18,n,'600 Jet')
  type(c,'$380B',-181,145,27,n,'bold Georgia')
  type(c,'MAY',61,144,18,n,'600 Jet')
  type(c,'$965B',109,145,27,n,'bold Georgia')
  c.save()
  c.beginPath();c.rect(-241,110,480*ease(2,4.66,t),60);c.clip()
  paint(c,'M-190 151Q-144 149 -96 151 M-68 138L33 138L21 130 M33 138L21 146 M100 151Q159 148 210 151',null,3.25,'#ad3e27')
  c.restore();c.restore()
  const take=ease(4.97,7.74,t)
  const view={w:1000,h:562.5,scale:1000,focal:1440,mobile:small}
  const plane={id:1,group:0,gold:false,z:2,fold:1,span:107+take*255,
    angle:keys(t,[[0,-2.72],[5.33,-2.72],[6.42,-2.35],[7.35,-1.37]]),
    x:882-150*take,y:87-393*take,pitch:.08+.42*take,bank:.77+.16*Math.sin(take*5)}
  c.save();c.globalAlpha*=.34*(1-ease(4.98,6.37,t))
  const points=geometry(view,plane)
  c.beginPath()
  for(const j of [0,3,2,1,4,5,0])c.lineTo(points[j].x-4,points[j].y+13+500*take)
  c.fillStyle='#180e08';c.fill()
  c.restore();glider(c,view,plane)
  c.restore()
}
