import {source} from '../overture/plates.ts'
import {type C,keys,mix,oval,paint,pulse,sheet,spot,tint,windowed} from '../overture/paint.ts'
import {emptied} from '../overture/kept.ts'
import {whole} from '../stage/whole.ts'
import {drawRoom} from './typingFrame.ts'

// Trace the original cel in its own coordinates. The neck turns behind the
// bandana, which stays attached to the same shoulders as the typing arms.
const head=new Path2D(`M711 372 L699 349
 Q688 344 679 347 C663 349 641 343 643 330 Q647 316 639 308
 C614 311 602 297 595 282 Q581 269 587 253 Q590 245 607 244
 C639 236 627 205 648 171 L671 143 Q651 147 631 160
 Q643 120 682 109 Q661 104 646 110 Q684 75 738 95
 Q727 80 714 73 Q752 72 782 99 Q779 87 786 75 Q794 100 812 111
 C836 90 873 130 854 160 Q862 179 879 187 L862 187
 C880 211 865 232 877 264 L865 254 Q853 281 853 300
 L847 295 L841 322 L798 369 Z`)
// The painted knot belongs to the torso. Keep it out of the moving head cel.
const readingCollar=new Path2D(`M540 20 H930 V280 L852 291 L844 305
 Q838 304 834 309 Q822 305 816 320 Q769 318 712 354
 L702 343 L665 355 L545 351 Z`)
const aboveScarf=new Path2D(`M558 26 H905 V280 Q874 280 847 311
 Q844 306 835 311 Q823 307 817 322
 Q772 319 712 356 Q708 350 705 349 L686 367 L609 367 L558 342 Z`)

function chin(d:number){
  const line=new Path2D()
  line.moveTo(639,306.5)
  line.bezierCurveTo(648-6*d,317-7*d,641-1*d,327-14*d,645,334-20*d)
  line.bezierCurveTo(651,345-22*d,666,350-23*d,684,345-18*d)
  line.quadraticCurveTo(704,344-17*d,713,361)
  return line
}

// Says whether the eye came from a sheet of its own.
function gaze(c:C,t:number,down:number,shine:number,blinks:number[]){
  // The eyelids lead the turn, and the pupil starts looking up at Enter
  // while the nose is still pointing at the keyboard.
  const close=Math.max(...[.936,4.47,5.304,8.78,...blinks].map(x=>windowed(t,x-.085,x-.019,x+.049,x+.153)))
  const there=Math.min(1,down*7+close*12)
  if(there<=0)return false
  return laid(c,socket,there,c=>eyeball(c,down,shine,close))
}

// All that eyeball() and grin() paint lies in here.
const socket=[644,178,66,87] as const
const mouth=[630,268,96,100] as const
let spare:C|undefined
emptied(()=>{spare=undefined})

// Lays a drawing over the painted face, `there` of it. For a picture or two it is only half there. Laid on
// stroke by stroke, one stroke would shine through the next, the white of the eye through its pupil. So it is
// painted whole on a sheet of its own, dot on dot. Says whether it came from that sheet.
function laid(c:C,[x,y,w,h]:readonly [number,number,number,number],there:number,draw:(c:C)=>void){
  if(there===1){draw(c);return false}
  const {a,b,c:g,d,e,f}=c.getTransform()
  const left=Math.floor(e+a*x+g*y+Math.min(0,a*w)+Math.min(0,g*h)),top=Math.floor(f+b*x+d*y+Math.min(0,b*w)+Math.min(0,d*h))
  const wide=Math.ceil(Math.abs(a*w)+Math.abs(g*h))+2,high=Math.ceil(Math.abs(b*w)+Math.abs(d*h))+2
  const q=spare??=sheet(wide,high),{canvas}=q
  if(canvas.width<wide||canvas.height<high){canvas.width=Math.max(wide,canvas.width);canvas.height=Math.max(high,canvas.height)}
  q.resetTransform();q.clearRect(0,0,canvas.width,canvas.height)
  q.setTransform(a,b,g,d,e-left,f-top)
  draw(q)
  c.save();c.resetTransform();c.globalAlpha=there
  c.drawImage(canvas,left,top)
  c.restore()
  return true
}
function eyeball(c:C,down:number,shine:number,close:number){
  const lid=1-close
  c.save();c.globalAlpha=1
  paint(c,'M648 227 Q655 180 670 183 Q701 188 703 230 L698 247 Q670 252 654 261Z',
    tint(c,677,189,687,247,'#f1e1c3','#f8eed7','#fcf2da','#fff8e1'))
  const a=659.6-1.66*close,bt=254-6*close
  const rise=199+39*close
  const eye=new Path2D()
  eye.moveTo(a,bt)
  eye.bezierCurveTo(mix(651,661,close),mix(234,245,close),mix(654,666,close),mix(210,241,close),671,rise)
  eye.bezierCurveTo(689-8*close,197+37*close,705-14*close,222+11*close,692+6*close,245.6-9*close)
  eye.quadraticCurveTo(675,246-8*close,a,bt)
  if(lid>.09){
    c.save();c.clip(eye)
    c.fillStyle=tint(c,672,200,668,246,'#a9a8b1','#f8f5ef','#fffdf4')
    c.fillRect(646,188,60,75)
    const x=665.4+1.2*down+shine*1.2,y=233+11.1*down-shine*3.6
    oval(c,x,y,9.45,19.65,tint(c,x,y-18,x,y+20,'#100a10','#251513','#763f22'),.056-.17*down,1.78,'#1a100f')
    oval(c,x-1.79,y-2.51,7.1,16.49,'#08070d',.047)
    oval(c,x+2.6,y-8.6,3,4.55,'#fffef5',.13)
    if(shine>0)oval(c,x+3.3,y+4,1.25*shine,1.93*shine,'#fff0bf')
    c.restore()
    paint(c,eye,null,1.64*lid,'#291915')
  }
  const lash=new Path2D()
  lash.moveTo(mix(663,657,close),mix(198,248,close))
  lash.quadraticCurveTo(mix(666,662,close),mix(195,239,close),671,rise-3.75)
  lash.bezierCurveTo(693-12*close,193+37*close,708-16*close,224+9*close,692+6*close,245.6-9*close)
  lash.bezierCurveTo(701-10*close,221+12*close,689-8*close,199+35*close,671,rise+1.6)
  lash.quadraticCurveTo(mix(665,662,close),mix(201,244,close),mix(663,657,close),mix(198,248,close))
  paint(c,lash,'#110d10')
  const low=new Path2D()
  low.moveTo(656,256-2*close)
  low.quadraticCurveTo(674,244-2*close,700,245-4*close)
  paint(c,low,null,1.65-.65*close,'#301e18')
  paint(c,'M671 191 Q682 182 695 205 Q682 187 671 191','#452f20')
  c.restore()
}

// The drawn mouth is a little narrower than the painted one. It comes over it in the first few pictures of
// the nod, and leaves in the last few.
function smile(c:C,down:number){
  const there=Math.min(1,down/.16)
  return there>0&&laid(c,mouth,there*there*(3-2*there),c=>grin(c,down))
}

function grin(c:C,down:number){
  // As he concentrates the open grin closes into a smaller upturned
  // smile. Keep the corner on the cheek and the tongue inside the mouth.
  c.save()
  const cheek=c.createRadialGradient(655,308,24,655,308,51)
  cheek.addColorStop(0,'#f3e8d8')
  cheek.addColorStop(.48,'#efe4d6ef')
  cheek.addColorStop(1,'#eadfce00')
  paint(c,'M641 306 Q660 304 675 281 L710 290 L720 343 L641 356Z',cheek)
  paint(c,chin(down),null,3.9,'#241718')
  const y=mix(329.4,305,down)
  const lips=new Path2D()
  lips.moveTo(639.6,306)
  lips.quadraticCurveTo(661,302,676,280)
  lips.bezierCurveTo(mix(678,671,down),mix(299,287,down),mix(664,658,down),mix(328,302,down),mix(650,643,down),y)
  lips.quadraticCurveTo(mix(650,643,down),mix(316,305,down),639.6,306)
  paint(c,lips,'#38181b',2.22*(1-down),'#281719')
  c.clip(lips)
  paint(c,'M650 331 Q653 303 679 299 L668 327Z',
    tint(c,657,303,663,323,'#943836','#e57869'),1.37,'#401917')
  c.restore()
  paint(c,'M637 306 Q660 303 674 280 M665 279 Q677 277 687 285',null,2.9,'#291819')
}

export function watch(c:C,t:number,room:HTMLImageElement,empty:HTMLImageElement,cold:number,behind?:(c:C)=>void,readLeft=0,
  perk=0,blinks:number[]=[]){
  const down=windowed(t,.812,1.19,4.4,4.86)
  const look=windowed(t,.826,1.06,4.28,4.61)
  const lift=keys(t,[[0,0],[4.3,0],[4.55,-.013],[4.88,.037],[5.37,.01],[6.7,.017],[8.32,.034],[10.8,.017]])
  // On the wider reading shot the page is beyond the left edge of the
  // keyboard. Follow the blink with a deeper nod around the scarf.
  const angle=-.103*down+lift+.006*Math.sin(2.94*t)-.145*readLeft+.052*perk
  c.save();c.clip(aboveScarf)
  c.drawImage(source(empty),0,0,1000,562.5)
  behind?.(c)
  paint(c,'M710 356 L700 331 L842 285 L844 343Z','#28252b')
  c.translate(769+lift*72-4.2*readLeft-5*perk,336+1.34*Math.sin(t*2.6)+1.72*down+3.4*readLeft-2.4*perk)
  c.rotate(angle);c.translate(-769,-336)
  c.clip(head)
  if(readLeft>0)c.clip(readingCollar)
  const jaw=chin(down)
  jaw.lineTo(920,364);jaw.lineTo(920,39);jaw.lineTo(555,39);jaw.lineTo(555,311)
  jaw.lineTo(630,310);jaw.closePath();c.clip(jaw)
  drawRoom(c,room)
  const eye=gaze(c,t,look,.83*cold+.47*pulse(t,5,.49),blinks),lips=smile(c,down)
  c.globalAlpha=.148*cold
  spot(c,602,260,134,191,'#99ceff','#c5e2ff00')
  c.restore()
  if(eye||lips)whole(c)
}
