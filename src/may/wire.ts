import {type C,TAU,ease,oval,paint,pulse,sheet,spot,tint,type,within} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {whole} from '../stage/whole.ts'
import type {Art} from './art.ts'
import {emptied} from '../overture/kept.ts'

// One strip feeds out of the upper rollers, over the enamel and past
// the lower guide. Distance is measured on the paper. A mark retains
// its distance from the loose edge on both passes through the machine.
const strikes=[.067,.141,.211,.289,.459,.543,.628,.756,.842,.925,1.013]
const replies=[.077,.16,.253,.417,.505,.59,.686,.773]
function feed(t:number,beats:number[]){
  return beats.reduce((v,at)=>v+ease(at,at+.081,t),0)/beats.length
}
export function paperFeed(t:number){
  const first=feed(t-1.4,strikes),reply=feed(t-6,replies)
  const travel=242*first+120*reply
  const length=14+travel
  return {first,reply,travel,length,origin:length-376}
}

// The fresh paper crowns over the exit bar, hangs down the front and
// then bends out over the tray. Keep the two rails smooth at the joins.
export function paperPoint(s:number){
  const top=1-ease(0,100,s)
  const curve=ease(142,270,s)
  // Ease the tangent around the lower guide rather than creasing the strip.
  const turn=s<224?0:s>268?s-246:(s-224)**2/88
  const x=282-1.48*s+(s>100?1.28*s-64:.0064*s*s)-31*curve-.39*turn
  const y=293+s-.0027*Math.min(56,s)*(112-Math.min(56,s))-.35*turn
  return {x,y,skew:.063+s*.000267-.005*top}
}

function report(stock:HTMLImageElement){
  const c=sheet(690,1128)
  c.scale(3,3)
  c.fillStyle='#fff2d2';c.fillRect(0,0,230,376)
  c.save();c.globalAlpha=.36
  c.drawImage(stock,0,0,230,376)
  c.restore()
  // Pin-feed holes and the tear line are part of the same paper as the ink.
  for(const x of [5,225]){
    for(let y=7;y<376;y+=12){
      oval(c,x,y+.58,1.95,1.82,'#fff9e5')
      oval(c,x,y,1.86,1.82,'#9d774b')
      oval(c,x,y-.41,1.7,1.28,'#695039')
    }
  }
  c.strokeStyle='#99683b9e'
  c.lineWidth=.9;c.setLineDash([3.5,3])
  c.beginPath();c.moveTo(9,129);c.lineTo(221,129);c.stroke()
  c.setLineDash([])
  c.save();c.translate(115,48)
  c.fillStyle='#ce761d';c.beginPath();c.arc(0,0,16,-Math.PI,0);c.fill()
  for(let i=0;i<13;i++){
    c.save();c.rotate(-Math.PI*i/12);c.fillRect(19,-1.2,8+4*(i%2),2.4);c.restore()
  }
  c.fillStyle='#223b4e';c.fillRect(-80,4,160,1.9);c.restore()
  type(c,'OpenAI',115,79,25,'#244161','700 Gotham','center')
  type(c,'Daybreak',115,115,36,'#14395a','900 Gotham','center',198)
  c.translate(0,120)
  c.fillStyle='#573321';c.fillRect(12,22,206,1.7)
  type(c,'Google',115,57,32,'#272730','700 Gotham','center')
  type(c,'ZERO-DAY',115,100,39,'#982d23','900 Gotham','center',208)
  c.fillStyle='#982d23';c.fillRect(13,112,204,2)
  type(c,'THREAT INTELLIGENCE',115,137,16,'#372827','600 Jet','center',199)
  c.fillStyle='#533f33'
  for(let j=0;j<6;j++){
    let x=16
    for(let i=0;i<7;i++){
      const w=Math.min(214-x,10+29*rand(i+653*j))
      if(w<5)break
      c.fillRect(x,153+j*9,w,2.5)
      x+=w+5
    }
  }
  c.fillRect(13,214,204,1.5)
  return c.canvas
}

let strip:HTMLCanvasElement|undefined
function print(c:C,stock:HTMLImageElement,length:number,origin:number){
  if(!strip)strip=report(stock)
  const width=230
  const section=3
  // Make both boundaries and the moving cross-section explicit. The
  // curl can clear the bottom roller without ever changing the type.
  const paper=new Path2D()
  const at=(s:number,right:boolean)=>{
    const {x,y,skew}=paperPoint(s)
    const u=right?width:0
    paper.lineTo(x+u,y+skew*u)
  }
  for(let s=0;s<length;s+=section)at(s,false)
  at(length,false);at(length,true)
  for(let s=length-section;s>0;s-=section)at(s,true)
  at(0,true);paper.closePath()
  const {x,y,skew}=paperPoint(length)
  const over=ease(239,341,length)
  const shade=4+7*over
  c.save()
  c.translate(shade*.77,shade)
  c.shadowColor='#170d0ab3';c.shadowBlur=8
  paint(c,paper,'#100b0c6e')
  c.restore()
  c.save()
  paint(c,paper,'#ffefce',2.22,'#37261e')
  c.clip(paper)
  // Sample stock and print together, with static light across the
  // convex bend. A half-pixel overlap covers antialiasing at the seams.
  for(let s=0;s<length;s+=section){
    const p=paperPoint(s),q=paperPoint(s+section)
    c.save()
    const skew=(q.skew+p.skew)*.5
    const dy=(q.y-p.y+width*.5*(q.skew-p.skew))/section
    c.transform(1,skew,(q.x-p.x)/section,dy,p.x,p.y+width*.5*(p.skew-skew))
    within(c,strip,0,(s-origin)*3,690,3*(section+.6),0,0,width,section+.6)
    c.restore()
  }
  c.fillStyle=tint(c,250,291,230,523,'#764d2f38','#fff8e503','#ffffff0f','#f0b43400','#85420b13','#61341324','#ffecc00c')
  c.fillRect(30,280,520,490)
  c.restore()
  whole(c)
  // The free end rolls toward us. Its underside catches the lamp.
  const lift=ease(9,85,length)*(1-.63*over)
  const depth=3.8+12*lift
  c.save()
  c.transform(1,skew,0,1,x,y)
  const lip=new Path2D()
  lip.moveTo(0,0);lip.quadraticCurveTo(-12,-1,-12,-depth)
  lip.bezierCurveTo(65,-depth+1.7,139,-depth-3,218,-depth)
  lip.quadraticCurveTo(218,-1,230,0)
  lip.quadraticCurveTo(109,1.6,0,0);lip.closePath()
  paint(c,lip,tint(c,0,-depth,0,0,'#fff6dc','#f8e3bf','#c6a679'),1.36,'#513823')
  c.restore()
}

function carriage(c:C,x:number,y:number,rx:number,ry:number,k:number){
  c.save()
  c.translate(x,y);c.scale(rx,ry)
  c.rotate(k*3.76)
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    oval(c,0,.67,.035,.125,'#43271c')
    oval(c,.025,.67,.018,.127,'#edc98189')
  }
  c.restore()
}

// Measured in the printer's 820-unit drawing. Both long sides recede
// across the tabletop. The lamp is just behind the left foot, so the
// cast shadow falls to the right while the feet stay in hard contact.
let shadow:HTMLCanvasElement|undefined
emptied(()=>{strip=shadow=undefined})
export const printer={x:347,y:40,k:.433} as const
function footprint(){
  if(shadow)return shadow
  const c=sheet(1880,500)
  c.scale(2,2);c.translate(0,-546)
  const base=new Path2D('M40 634Q40 645 53 650L459 738Q482 743 498 736L742 613Q750 609 746 598L492 575L93 596Z')
  const feet=new Path2D(
    'M40 631Q39 646 52 650Q78 658 91 659L131 640L80 622Z '+
    'M402 704L414 727Q477 746 499 736L542 715L550 688L460 675Z '+
    'M675 616L712 627L745 611L749 593L691 595Z')
  // Paint shadow only. Blur is in backing pixels, so cache the projection
  // at a fixed resolution and move it in the same transform as the feet.
  c.save();c.translate(-1100,0)
  for(const [shape,x,y,blur,ink] of [
    [base,73,12,23,'#29130a6e'],[base,24,7,10,'#210e099b'],
    [base,3,3,5,'#160c08d2'],[feet,2,2,1.6,'#10090aef']
  ] as const){
    c.shadowColor=ink;c.shadowBlur=2*blur
    c.shadowOffsetX=2*(1100+x);c.shadowOffsetY=2*y
    c.fill(shape)
  }
  c.restore()
  shadow=c.canvas
  return shadow
}

export function wire(c:C,t:number,a:Art){
  const {travel,length,origin}=paperFeed(t)
  c.save()
  c.translate(printer.x,printer.y);c.scale(printer.k,printer.k)
  c.drawImage(footprint(),0,546,940,250)
  c.drawImage(a.teleprinter,0,0,820,820)
  print(c,a.stock,length,origin)
  carriage(c,727,309,23,38,travel/242)
  carriage(c,638,542,31,55,travel/184)
  const alert=pulse(t,1.52,.36)+pulse(t,2.38,.39)+.17*ease(1.3,1.54,t)*(1-ease(4.51,6,t))+.68*pulse(t,6.16,.28)+.47*pulse(t,6.85,.31)
  if(alert){
    c.save();c.globalAlpha*=Math.min(1,alert)
    c.globalCompositeOperation='screen'
    spot(c,504,129,153,140,'#ffb14bde','#ed54287b','#fa321600')
    spot(c,504,128,45,56,'#fff5ac','#ff6b1595','#ff260000')
    oval(c,504,129,6.4,7,'#fff8db')
    spot(c,509,181,117,17,'#ec6226a4','#df4e1c00')
    c.restore()
  }
  c.restore()
}
