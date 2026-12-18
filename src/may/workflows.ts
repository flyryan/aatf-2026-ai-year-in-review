import {type C,type Paints,type Point,ease,oval,paint,pulse,spot,keys,tint,windowed} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {blink} from '../february/desk.ts'
import {shot,lens,plate,type Frame} from '../march/camera.ts'
import {rand,mod} from '../stage/math.ts'
import {bind,gazeAt} from './agents.ts'

export type WorkflowArt={
  study:HTMLImageElement,stock:HTMLImageElement,rest:HTMLImageElement,character:Paints
}

function room(c:C,cam:Frame,art:WorkflowArt){
  const {study:im}=art
  const {left,top,width,w,h}=cam,right=left+width,bottom=top+width*h/w
  plate(c,im,cam,21,525)
  // Carry the moulding and the desk past the original painted boundaries.
  // Their separate slopes meet the existing vanishing lines.
  for(const near of [true,false]){
    if(near?left>=171:right<=935)continue
    const x=near?0:1000
    const amount=near?264:150
    const u=im.width*amount/1000
    const clip=near?'M-280 372L1 320V740H-280Z':'M999 292L1160 301V740H999Z'
    for(const base of [false,true]){
      c.save()
      if(base)c.clip(new Path2D(clip))
      const slope=near?(base?.345:.195):(base?-.326:-.089)
      c.transform(-1,slope,0,1,x*2,-slope*x)
      c.drawImage(im,near?0:im.width-u,0,u,im.height,near?-.5:1000-amount,0,amount+.5,562.5)
      c.restore()
    }
    const outer=near?-151:134,inner=near?171:-65
    c.fillStyle=tint(c,x+inner,0,x+outer,0,'#08192900','#07162548','#081726c4','#071625')
    const l=near?left-1:x+inner
    c.fillRect(l,top-1,(near?x+inner:right+1)-l,bottom-top+2)
  }
}

const windows=[
  new Path2D('M490 0H536V24L490 19Z M490 27L536 32V104H524L490 71Z M529 117H536V181H490V149Q525 138 529 117Z M490 191H536V263L490 268Z M544 0H598V32L544 25Z M544 33L598 39V105H544Z M544 118H598V181H544Z M544 191H598V258L544 263Z'),
  new Path2D('M677 0H704V61L677 59Z M677 70H704V109H677Z M677 117H704V179H677Z M677 187H704V246L677 250Z M713 0L753 13V64L713 61Z M713 71H753V110H713Z M713 117H753V179H713Z M713 187H753V241L713 246Z'),
  new Path2D('M864 65L883 45V200H866Z M888 46L923 57V192H888Z')
]
function rain(c:C,t:number){
  c.save()
  for(const [index,win] of windows.entries()){
    c.save();c.clip(win)
    const from=[490,677,864][index]
    c.lineWidth=.88;c.strokeStyle='#e3e8ff5e'
    c.beginPath()
    for(let i=1;i<=48;i++){
      const u=39.12*i+3.5*index
      const y=mod(320*rand(u)+t*(146+146*rand(u+.5)),320)
      const x=from+mod(147*rand(u+.2)-y*.276,145)
      const len=2.7+13.4*rand(u+.75)
      c.moveTo(x,y);c.lineTo(x-len*.276,y+len)
    }
    c.stroke();c.restore()
  }
  c.restore()
}

function lamp(c:C,t:number){
  c.save()
  c.globalCompositeOperation='screen'
  const strength=.87+.08*Math.sin(2.44*t)+.05*Math.sin(3.61*t)
  c.globalAlpha*=strength
  spot(c,473,135,143,115,'#fffac84e','#ffd27e2a','#ffb34500')
  spot(c,475,135,47,31,'#fffac97a','#ffb34600')
  c.save()
  const cone=new Path2D('M419 158Q453 127 518 116L646 413L263 492Z')
  c.clip(cone)
  spot(c,457,208,125,312,'#ffbb4b33','#ffc16c1d','#ffa92100')
  c.restore()
  for(let i=1;i<=62;i++){
    const j=39.71*i
    const x=334+282*rand(j)+9*Math.cos(t*(.42+rand(j+.9))+i)
    const y=137+mod(324*rand(j+.13)-t*(8+8*rand(j+.4)),324)
    const r=.46+.85*rand(j+.92)
    oval(c,x,y,r,r,i%4?'#ffed9e8e':'#fffbd3c9')
  }
  c.restore()
}

// Registration contours for March's crossed-paw cel. The wrists stay on
// the wood. The shoulder turns from the elbow as Skunky follows the planes.
const collar=new Path2D('M90 393H260L267 384Q321 416 395 394Q447 381 476 357L496 363L503 328H647V690H90Z')
const wrists=new Path2D('M94 530L183 523Q207 523 231 534L257 546C285 549 317 536 335 553Q373 554 369 573L415 561Q445 548 476 559L527 555H624V700H94Z')
const chest=new Path2D('M90 310H647V561L411 569L368 582L270 558L205 543H90Z')

function watcher(c:C,t:number,low:boolean,art:WorkflowArt,desk:number){
  const g=gazeAt(t)
  const intake=windowed(t,.41,1.02,2.11,2.98)+windowed(t,4.23,5.26,8.57,9.64)
  const snap=pulse(t,.68,.173)+.59*pulse(t,5.4,.21)+pulse(t,10.761,.124)
  const breath=2.1*Math.sin(t*2.42+.131)
  const settle=windowed(t,9.7,10.03,10.47,10.89)
  const nod=keys(t,[[10.5,0],[10.84,-6],[11.14,4],[11.52,-2],[12,0]])
  c.save()
  c.clip(new Path2D('M-180 -440H450V'+(desk+450*.163)+'L-180 '+(desk-180*.163)+'Z'))
  c.translate(109,-22)
  c.rotate(-.073+.106*Math.sin(1.79*t-.23)-.098*intake+.15*pulse(t,10.93,.33))
  c.drawImage(art.character.tail,-116,-258,316,316)
  paint(c,'M-16 -126Q33 -124 47 6L-33 -14Z','#242531',1.53)
  c.restore()
  spot(c,11,1,148,28,'#210d09eb','#2d110c96','#150b0c00')
  spot(c,-43,3,80,12,'#170b0bce','#2d120d00')
  spot(c,45,-4,73,12,'#1d0b0bdd','#170e0900')
  c.save();c.scale(.546,.546);c.translate(-335,-650)
  c.clip(collar)
  c.save();c.clip(chest)
  c.translate(451,572);c.rotate(.009*breath-.021*intake-.017*settle);c.translate(-451,-572)
  c.drawImage(art.rest,0,0,720,720)
  c.restore();c.clip(wrists)
  c.drawImage(art.rest,0,0,720,720)
  c.restore()
  const follow=gazeAt(t-.152)
  const x=-5-6*intake+7*follow.look-6*settle
  const y=-102+breath+follow.down*5+nod-4*intake-2.1*snap
  spot(c,x-17,y+4,106,29,'#25130d9c','#240f0d00')
  c.save();c.translate(x,y);c.scale(.724,.724)
  head(c,art.character,360+t,0,0,-.068-.116*follow.down+.017*Math.cos(3.6*t)+.009*nod,low,false,undefined,{
    ...g,
    blink:low?0:blink(t,[.346,3.603,6.563,8.761,10.809,12.684],.062),
    snap,wide:.23+.72*intake+.42*snap,quirk:.26+.32*intake+.31*settle,
    glint:.42+.43*intake+.47*pulse(t,10.98,.36),
    smile:keys(t,[[0,.09],[1.57,.3],[2.45,.73],[3.17,.87],[3.54,.3],[5.07,.63],[7.64,.92],[9.58,.77],[10.3,.18],[10.86,.1],[11.61,.65],[12.95,.53]])
  })
  c.restore()
}

export function workflows(c:C,w:number,h:number,age:number,low:boolean,art:WorkflowArt){
  const a=w/h,small=a<1.12
  const t=low?(age<3.2?1.47:age<9.7?6.33:age<10.75?9.96:11.75):age
  const compact=small?1-ease(.55,.965,a):0
  const push=low?0:ease(1.71,10.7,t)
  const settle=low?0:ease(10.16,11.29,t)
  const width=(small?Math.max(682,a*811):Math.max(942,557*a))/(1+push*.041)
  // Ease left on the flight's descent. The raised corner of the turning
  // cover has to clear the last line of the headline on a 16:9 screen.
  const focus:Point=small?[601-16*compact+4*settle,286+14*push]:[643-17*push+4*settle,277+2*push]
  const cam=shot(w,h,...focus,width,small?.5:.68,small?.629:.494)
  c.save()
  lens(c,cam);room(c,cam,art)
  rain(c,t);lamp(c,t)
  const x=791-40*compact,y=464-5*compact
  c.save();c.translate(x,y)
  const size=.95+.064*compact
  c.scale(size,size)
  watcher(c,t,low,art,(302+.163*x-y)/size)
  c.restore()
  c.save()
  c.translate(-3*compact,6+23*compact)
  bind(c,t,art.stock,compact)
  c.restore()
  c.restore()
}
