import {type C,ease,keys,mix,oval,paint,pulse,sheet,spot,tint,windowed} from '/src/overture/paint.ts'
import {readAlong} from '/src/overture/hands.ts'
import {mod,rand} from '/src/stage/math.ts'
import {lens,plate} from '/src/march/camera.ts'
import {Postcard,type Scenery} from '/src/may/weather.ts'

export type WinterArt=Scenery&{study:HTMLImageElement,monitor:HTMLImageElement,viewer:HTMLImageElement}
const command='Make it snow.'
const glass=new Path2D('M315 289 Q318 243 338 237 C450 208 852 207 962 237 Q980 244 984 284 C1001 409 999 607 979 710 Q977 738 958 741 C798 769 513 770 339 742 Q322 736 319 707 C299 577 299 412 315 289Z')
const panes=new Path2D('M491 0H588V22L491 10Z M491 33L588 44V95L514 91L491 71Z M529 114L588 121V182L491 185V148Q527 132 529 114Z M491 195L588 190V253L491 267Z M681 0L705 5V94L681 92Z M716 12L749 18V98L716 94Z M682 114L705 115V167L682 165Z M716 117L749 118V168L716 167Z M682 185L705 182V239L682 241Z M716 183L749 181V234L716 238Z M863 55L927 68V213L861 214Z')
const beam=new Path2D('M425 160L364 402 Q475 499 669 398 L517 118Z')
const cache=new WeakMap<HTMLImageElement,{movie:Postcard,cel:C,glow:C}>()
function set(a:WinterArt){
  let prepared=cache.get(a.viewer)
  if(!prepared){
    // The empty gutter feathers the projected light at the edges.
    const glow=sheet(11,9)
    glow.imageSmoothingQuality='high'
    prepared={movie:new Postcard(a),cel:sheet(820,1024),glow}
    cache.set(a.viewer,prepared)
  }
  return prepared
}

function light(a:number,b:number,k:number){
  const channel=(i:number)=>Math.round(mix(a>>i&255,b>>i&255,k))
  return 'rgb('+channel(16)+','+channel(8)+','+channel(0)+')'
}

// The rain outside the study carries on even after the film changes.
function study(c:C,w:number,h:number,t:number,x:number,y:number,k:number,image:HTMLImageElement){
  const scale=Math.max(w*.001014,k*2.4)
  const left=Math.min(1000-w/scale,Math.max(0,680-x/scale))
  const top=447-(y+486*k)/scale
  const frame={left,top,w,h,width:w/scale}
  c.save();lens(c,frame)
  plate(c,image,frame,22,532)
  c.save();c.clip(panes)
  for(let j=0;j<71;j++){
    const u=mod(t*(211+136*rand(j+11))+294*rand(j),294)
    const a=512+rand(j+.78)*451-u*.13
    const l=3+rand(j+2.17)*12
    c.beginPath();c.moveTo(a,u);c.lineTo(a+l*.13,u-l)
    c.strokeStyle=j%3?'#d0e3ff5e':'#fdfaf775'
    c.lineWidth=j%2?.85:.55;c.stroke()
  }
  c.restore()
  c.save();c.clip(beam)
  c.fillStyle=tint(c,461,129,488,439,'#ffdf885c','#ffc66226','#ffd28600')
  c.fillRect(350,110,332,370)
  for(let i=0;i<39;i++){
    const u=401+214*rand(i+3.5)+7*Math.sin(t*.93+i),v=149+mod(238*rand(i+.119)-t*(4+7*rand(i)),238)
    const r=.4+.67*rand(i+.413)
    oval(c,u,v,r,r,i%2?'#fff1a977':'#f6d09943')
  }
  c.restore()
  spot(c,464,149,103,88,'#fffac692','#ffbd493d','#ffc76100')
  c.restore()
}

function display(c:C,clip:HTMLCanvasElement,t:number,cold:number){
  c.save();c.clip(glass)
  c.fillStyle='#0b1017';c.fillRect(300,202,702,582)
  c.drawImage(clip,302,207,696,485)
  // A narrow meniscus around the curved tube and a reflected pane.
  c.fillStyle=tint(c,303,0,998,0,'#05111d9c','#10203000','#13273400','#07132000','#10203000','#0413257c')
  c.fillRect(300,198,720,508)
  c.fillStyle=tint(c,0,205,0,264,'#0d131e91','#1a253300')
  c.fillRect(300,206,705,68)
  paint(c,'M343 272 Q359 246 393 245 L425 242 L402 325 L334 342Z M334 350 L400 333 L385 393 L330 414Z',
    tint(c,349,267,372,401,'#fffcdb6d','#fbf9ef28','#e8edfe08'))
  c.fillStyle='#0a0f19f5';c.fillRect(289,689,710,91)
  c.fillStyle=light(0xe7c897,0x9cbec2,cold);c.fillRect(307,689,685,1.6)
  const typed=Math.max(0,Math.min(command.length,Math.floor((t-2)/.15+1e-7)+1))
  const input=command.slice(0,typed)
  const send=ease(4.15,4.39,t)
  c.font='600 40px Jet, monospace';c.textAlign='left';c.textBaseline='alphabetic'
  const start=650-.5*c.measureText(command).width
  c.fillStyle='#fff8e4';c.fillText(input,start,739)
  if(send<1){
    c.globalAlpha*=(1-send)*(.43+.57*ease(1.56,1.89,t)+(.27-.27*ease(1.56,1.89,t))*Math.cos(t*7))
    c.fillStyle='#ffd176';c.fillRect(start+c.measureText(input).width+4,707,4.2,39)
  }
  c.restore()
  paint(c,glass,null,6,'#10161eda')
  const signal=pulse(t,4.15,.114)
  spot(c,794,868,34+signal*17,34+signal*17,'#9ced6576','#aff73800')
  oval(c,794,868,7+signal*2,7+signal*2,'#a3f67f')
}

type Key=[index:number,x:number,y:number]
const left:Key[]=[[1,295,1103],[3,390,1077],[4,444,1156],[6,487,1077],[7,431,1156],[8,346,1103],[11,342,1077]]
const right:Key[]=[[0,625,1128],[2,646,1103],[5,633,1077],[9,574,1128],[10,681,1077],[12,725,1128],[13,858,1103]]
const strike=(index:number)=>index===13?4.15:2+index*.15

// The index pad, key contact and strike noise share one anchor. Lift the
// paw away from the board between keys and tuck it back under the shoulder.
function typing(c:C,t:number,hand:Key[],drop:number,board:HTMLImageElement){
  if(t<.93||t>5.32)return
  const far=hand===left
  const intro=1-ease(far?.98:1.12,far?1.88:1.84,t)
  const away=ease(far?3.83:4.24,far?4.97:5.27,t)
  const move=intro+away
  let i=0
  while(i<hand.length-1&&strike(hand[i+1][0])<t)i++
  const a=hand[i],b=hand[Math.min(i+1,hand.length-1)]
  const f=strike(a[0]),g=strike(b[0])
  const u=f===g?0:ease(f+.014,g-.012,t)
  const press=Math.max(pulse(t,f,.044),pulse(t,g,.044))
  const lift=1-press
  const x=mix(a[1],b[1],u)+move*(far?283:166)
  const y=mix(a[2],b[2],u)+move*drop
  c.save()
  if(press>.01){
    const [index,keyX,keyY]=t<(f+g)*.5?a:b
    const space=command[index]===' '
    const start=index===13?824:space?366:keyX-21
    const width=index===13?71:space?327:44
    c.save();c.globalAlpha*=press
    c.fillStyle='#21191a'
    c.fillRect(start,keyY-9,width,4)
    c.drawImage(board,start,keyY-9,width,20,start,keyY-9+3.7*press,width,20)
    spot(c,x,y,35,18,'#ffed9896','#ffc35300')
    c.restore()
  }
  spot(c,x+46,y+39,125,52,'#170a09b7','#180b0600')
  c.translate(x,y+4*press-18*lift-11*Math.sin(Math.PI*u))
  if(far){c.rotate(-1.35);c.scale(-1,1)}
  readAlong(c,0,0,far?.624:.661,far?-.02:-.32,press*.71,.25*lift)
  c.restore()
}

function eye(c:C,t:number,clip:HTMLCanvasElement,cold:number){
  const shut=Math.max(...[1.41,3.057,4.39,6.443,9.72].map(x=>windowed(t,x-.081,x-.014,x+.019,x+.107)))
  const track=keys(t,[[0,-6],[1.2,-12],[1.68,16],[2.88,18],[3.27,13],[4.1,17],[4.51,-14],[5.1,-13],[5.78,7],[6.6,-18],[7.51,-8],[7.91,3],[8.57,-9],[11,-14]])
  const top=382+shut*119-6*pulse(t,5.08,.52)*(1-shut)
  // Follow the side view on the painted cel. Keep the outer corner tucked
  // in the cheek as the upper lid travels down to it.
  paint(c,'M298 518 Q296 437 320 393 L320 365 Q332 350 351 365 Q373 384 368 452 Q367 473 344 506Z',
    tint(c,305,458,356,469,'#fff4d4','#fffbeb','#f8eacb'))
  const opening=new Path2D()
  opening.moveTo(306,508)
  opening.bezierCurveTo(mix(302,315,shut),mix(448,505,shut),mix(314,327,shut),top+18*(1-shut),339,top)
  opening.quadraticCurveTo(mix(374,345,shut),top+28*(1-shut),343,501)
  opening.quadraticCurveTo(319,505,306,508)
  opening.closePath()
  c.save();c.clip(opening)
  c.fillStyle=tint(c,331,374,326,500,'#9aa5af','#fffdf0','#fffbe9');c.fillRect(294,347,91,168)
  const x=312+3*ease(3.94,4.42,t),y=445+track*1.39
  oval(c,x,y,23,51,tint(c,x,y-32,x+5,y+58,'#100e14','#281615','#6e4228'),.2,4,'#110e12')
  oval(c,x-3,y-4,18,41,'#0d0a11',.22)
  c.save()
  c.globalAlpha*=.2+.18*cold
  c.drawImage(clip,x-5,y-31,26,24)
  c.restore()
  oval(c,x+13,y-13,5.9,10.2,'#fffce6',.27)
  oval(c,x+17,y,2,3.25,light(0xf1c380,0xaadafc,cold))
  c.restore()
  paint(c,opening,null,4.8,'#191315')
  c.save();c.translate(339,top);c.rotate(shut*.5);c.scale(1,1-.69*shut)
  paint(c,'M0 0 q-14 -7 -11 -17 q15 8 19 16 q13 14 12 32 Q12 10 0 0','#170f12')
  c.restore()
  paint(c,'M300 515 Q317 505 345 500',null,4.6,'#2e1e1b')
}

function spectator(c:C,cel:C,a:WinterArt,t:number,cold:number,clip:HTMLCanvasElement,
  x:number,y:number,k:number,w:number,h:number,small:boolean){
  const look=windowed(t,1.24,1.94,4.08,4.71)
  const follow=windowed(t,4.61,5.56,5.81,6.49)
  const delight=ease(6.62,8.16,t)
  const tilt=keys(t,[[0,.009],[1.21,.044],[1.84,-.064],[3.23,-.052],[4.12,-.061],[4.81,.083],[5.32,.06],[6.14,.016],[6.79,.069],[7.5,.107],[8.55,.074],[10.15,.092],[11,.071]])
  const breath=3.78*Math.sin(t*2.37)
  cel.clearRect(0,0,820,1024)
  cel.save();cel.translate(-162,0)
  cel.drawImage(a.viewer,0,0,1024,1024)
  cel.save();cel.globalCompositeOperation='source-atop'
  cel.globalAlpha=.18+.22*cold
  cel.fillStyle=tint(cel,205,308,630,475,light(0xffef98,0x81d9ff,cold),'#9dcee859','#89d2ff00')
  cel.fillRect(167,0,807,1024)
  cel.restore()
  eye(cel,t,clip,cold)
  cel.restore()
  const noseX=x+k*((small?mix(173,261,ease(.48,.87,w/h)):232)+54*look-31*follow+10*delight)
  const noseY=y+k*(425+57*look-10*delight+breath)
  const size=Math.max(k*(.882+.052*follow),h*.00054,(h-noseY)/(1024-560))
  c.save()
  c.translate(noseX+size*349,noseY+size*224)
  c.rotate(tilt+.004*Math.sin(t*4.02))
  c.scale(size,size)
  c.drawImage(cel.canvas,162-545,-749,820,1024)
  c.restore()
}

export function prepareWinter(assets:WinterArt){
  if(cache.has(assets.viewer))return
  // Prime the full resolution of the room and the case. A reduced decode
  // can otherwise sharpen abruptly when the dolly crosses half scale.
  const preview=sheet(480,270)
  preview.translate(-1320,-362)
  winter(preview,2200,1238,0,false,assets)
}

// For the credits: the room without paws and Skunky, or Skunky alone.
export const bake={part:'' as ''|'room'|'skunky'}
export function winter(c:C,w:number,h:number,age:number,low:boolean,assets:WinterArt){
  // In still mode use a matching diagonal sail position for the original,
  // the typed direction and the finished edit. Keep the framing locked.
  const t=low?(age<2?.075:age<4.5?4.08:10.05):age
  const small=w/h<1.12
  const {movie,cel,glow}=set(assets)
  const screen=movie.frame(t)
  const cold=ease(4.5,7.77,t)
  const push=bake.part?1.03:low?1.046:1+.032*ease(-.5,3.93,t)+.124*ease(4.46,8.91,t)-.025*ease(8.91,11.41,t)
  const k=push*(small?Math.min(.00101*w,.000659*h):Math.min(.000454*w,.000743*h))
  const cx=w*(small?.475:.685)
  const cy=h*(small?.598-.098*ease(.39,.68,w/h):.404)
  c.save()
  if(bake.part==='skunky'){spectator(c,cel,assets,t,cold,screen,cx,cy,k,w,h,small);c.restore();return}
  study(c,w,h,t,cx,cy,k,assets.study)
  c.save();c.translate(cx-650*k,cy-490*k);c.scale(k,k)
  spot(c,655,950,677,117,'#17090af5','#211316d4','#2e120400')
  spot(c,639,1211,723,107,'#150609dd','#150609b0','#230e0600')
  c.save();c.globalAlpha*=.2
  spot(c,570,545,699,640,light(0xf7dd8c,0x82cefe,cold),'#85cfff00')
  c.restore()
  c.drawImage(assets.monitor,0,0,1300,1300)
  // Project the average colour of the current picture onto the metal rim
  // and the keys immediately below it.
  glow.clearRect(0,0,11,9)
  glow.drawImage(screen,1,1,9,7)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=.15+.052*cold
  c.drawImage(glow.canvas,185,100,930,780)
  c.restore()
  display(c,screen,t,cold)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=.145+.089*cold
  c.drawImage(glow.canvas,101,955,1035,286)
  c.restore()
  const drop=Math.max(399,(h-cy)/k-481)
  if(bake.part==='room'){c.restore();c.restore();return}
  typing(c,t,left,drop,assets.monitor)
  typing(c,t,right,drop,assets.monitor)
  c.restore()
  spectator(c,cel,assets,t,cold,screen,cx,cy,k,w,h,small)
  c.restore()
}
