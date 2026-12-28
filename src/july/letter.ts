
import {type C,type Point,ease,mix,paint,sheet,tint,TAU,windowed} from '../overture/paint.ts'
import {mod,rand,sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,cubic,flare,lamp,lens,panorama,shot,stage} from './frame.ts'
import {leaving} from './timing.ts'
import type {JulyArt} from './art.ts'
import {emptied} from '../overture/kept.ts'

const ballpark:Point=[619,264],ink='#1a3340'

export function cityView(w:number,h:number,t:number){
  const small=w/h<1.12
  const start=shot(w,h,...ballpark,small?190:250,small?.5:.67,small?.613:.52)
  const middle=stage(w,h,580,206,833,376,.66,.51,.595)
  const end=stage(w,h,575,168,655,319,.666,.502,.605)
  const wide=dolly(start,middle,...ballpark,ease(leaving[0],59.4,t))
  const float=dolly(wide,end,577,174,ease(58.7,61.6,t))
  const mark=inkPoint(t)
  const next=shot(w,h,...mark,small?69:94,small?.5:.661,small?.594:.508)
  return dolly(float,next,...mark,ease(61.45,64.32,t))
}
export const ballparkAt=(w:number,h:number,t:number)=>at(cityView(w,h,t),...ballpark)

// A strip of curled paper turns under a diagonal draft. Advance along
// its curved surface, then project the two long edges through one lens.
function scrap(c:C,t:number,i:number){
  const z=rand(5.83*i+1)
  const speed=.084+.123*z
  const progress=mod(rand(i*10.13)+(t-56)*speed,1)
  const [x,y]=cubic([241,352],[465,73],[636,409],[957,-38],progress)
  const off=rand(7*i+53)-.5
  const rotation=-.31+off*1.47+Math.sin(i+t*1.8)*.83
  const turn=t*(1.19+z*.93)+5.14*i+2.3*progress**2
  const width=(9+30*z**2)*(.64+.48*Math.sin(progress*Math.PI))
  const scale=.78+.28*Math.cos(turn)
  const depth=(q:number)=>Math.sin(turn+q*1.66)
  const x0=x+off*132+Math.sin(turn)*24
  const y0=y+off*287+Math.cos(turn*1.71)*14
  const side=(a:number,q:number):Point=>[
    width*(a*scale+.21*Math.cos(turn)*q),
    width*(.72*q*Math.cos(turn)+.26*depth(q)+a*.263*depth(0))]
  c.save();c.translate(x0,y0);c.rotate(rotation)
  c.globalAlpha*=windowed(progress,0,.14,.86,1)*(.55+.41*z)
  const shape=new Path2D()
  for(let n=0;n<=8;n++)shape.lineTo(...side(-.5,n/4-1))
  for(let n=8;n>=0;n--)shape.lineTo(...side(.5,n/4-1))
  shape.closePath()
  const light=Math.cos(turn-.67)
  const shade=light>0?'#ffedc1':'#e2c99d'
  paint(c,shape,tint(c,-width*.42,0,width*.43,width*.27,'#c5a982',shade,'#fcecc4','#cdad81'),.78,'#493833')
  if(i%3===1){
    paint(c,'M'+side(-.5,-1).join(' ')+'L'+side(0,.26).join(' ')+'L'+side(.5,-1).join(' '),null,.6,'#816853')
  }else if(light>0){
    for(let k=0;k<6;k++){
      const q=-.66+.161*k
      paint(c,'M'+side(-.37,q).join(' ')+'L'+side(k===5?.16:.36,q).join(' '),null,.49,'#604b418c')
    }
  }
  c.restore()
}

// The pen traces abstract initials, never a reproduction of a person's
// signature. Its leading edge and the camera's destination stay attached
// to the paper as that paper bends.
const initials=[
  'M-1 2Q7 -11 6 -3L5 1Q4 3 10 -5L9 1',
  'M4 1Q13 -12 9 -7T0 -2Q3 0 10 -5M5 -3Q6 3 10 1',
  'M0 -4C3 -10 14 -9 7 -6C-1 -2 11 -3 6 1Q2 4 1 -1L10 1',
  'M1 2C-5 1 13 -11 9 -8L3 1Q1 -3 9 -2L10 1',
  'M1 -6Q10 -11 0 1L8 -6L5 0Q7 2 10 1',
  'M10 -5C13 -11 0 -6 1 -1Q1 4 10 1'
]
const names=Array.from({length:18},(_,i)=>{
  const initial=(2*(i%3)+[0,3,5,2,1,4][Math.floor(i/3)])%6
  const path=new Path2D(initials[initial])
  const tail=(i+Math.floor(i/3)+Math.floor(i/4))%3
  const strokes=3+i%4
  let x=10
  for(let k=0;k<strokes;k++){
    const a=rand(6*i+k+1),w=2.38+a*2.91
    if(k===1&&i%3===1)path.bezierCurveTo(x+8,-15,x+2,4,x+w,0)
    else path.bezierCurveTo(x+1.7,-6*a,x+w*.57,-3.9*a,x+w,.85-1.6*a)
    x+=w
  }
  if(tail===0)path.quadraticCurveTo(x+3,-2,37,.46)
  else if(tail===1)path.bezierCurveTo(32,-8,26,5,37,-3)
  else path.bezierCurveTo(x-1,5,14,4,36,1.48)
  if(i%4===0)path.bezierCurveTo(24,-1.72,3,3.8,8,4.59)
  return path
})
let texture:C|undefined
emptied(()=>{texture=undefined},'july')
function page(t:number){
  const n=4
  const pen=texture??=sheet(158*n,222*n)
  pen.save();pen.scale(n,n)
  pen.fillStyle=tint(pen,0,0,155,222,'#ecce9e','#fff6dc','#ffedc7','#f7ddb0')
  pen.fillRect(0,0,158,222)
  pen.strokeStyle='#6e523543';pen.lineWidth=.7
  pen.strokeRect(6.7,6.7,144.6,208.6)
  pen.textBaseline='alphabetic';pen.textAlign='center';pen.fillStyle=ink
  for(const [i,v] of ['Pacing','the','Frontier'].entries()){
    pen.font='italic '+[32,21,34][i]+'px Georgia, serif'
    pen.fillText(v,79,[42,65,98][i],135)
  }
  paint(pen,'M35 108H123M76 108L79 105L82 108L79 111Z','#996d3a',.71,'#996d3a')
  for(let i=0;i<18;i++){
    const u=sat((t-58.92-Math.floor(i/3)*.42-(i%3)*.122)/.23)
    if(!u)break
    pen.save();pen.translate(15+(i%3)*44,126+Math.floor(i/3)*14)
    pen.rotate(-.088+rand(32*i)*.112)
    pen.transform(.82+rand(7*i+24)*.23,0,rand(i+19)*.44-.19,.75+rand(21*i)*.34,0,0)
    if(u<1){
      pen.beginPath();pen.rect(-4,-14,46*u,28);pen.clip()
    }
    paint(pen,names[i],null,.79+.21*rand(i),i%4===1?'#684931':ink)
    pen.restore()
  }
  pen.restore()
  return pen.canvas
}
function sheetPose(t:number){
  const approach=ease(56.42,59.3,t),rest=ease(60.39,63.22,t)
  const wind=Math.sin(2.11*t)*(1-rest)
  const x=mix(783,570,approach)+9*wind+4*rest
  const y=mix(31,187,approach)-23*ease(58.64,61.68,t)-7*Math.cos(t*1.66)*(1-rest)
  const angle=mix(.61,-.193,approach)+.068*wind+.136*rest
  const s=.18+.79*approach
  const bend=(v:number)=>13*Math.sin(v*3.12+t*2.47)*(1.14-.81*rest)
  return {x,y,angle,s,bend,approach}
}
const baseline=96
const inkEnd=48
const penY=(baseline+111)/222
function inkPoint(t:number):Point{
  const {x,y,s,bend,angle}=sheetPose(t)
  const dx=inkEnd+bend(penY)
  return [x+s*(dx*Math.cos(angle)-baseline*Math.sin(angle)),y+s*(dx*Math.sin(angle)+baseline*Math.cos(angle))]
}
export const inkAt=(w:number,h:number,t:number)=>at(cityView(w,h,t),...inkPoint(t))

function petition(c:C,t:number){
  const {x,y,angle,s,bend,approach}=sheetPose(t)
  if(approach<=0)return
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
  c.globalAlpha*=ease(0,.28,approach)
  const paper=page(t)
  const edge=new Path2D()
  for(let i=0;i<=74;i++)edge.lineTo(-79+bend(i/74),i*3-111)
  for(let i=74;i>=0;i--)edge.lineTo(79+bend(i/74),i*3-111)
  edge.closePath()
  paint(c,edge,'#f2d295',1.61,'#513422')
  for(let i=0;i<74;i++){
    const dx=bend(i/74)
    c.save();c.translate(dx-79,i*3-111)
    c.transform(1,0,(bend((i+1)/74)-dx)/3,1,0,0)
    c.drawImage(paper,0,i*12,632,12,0,0,158,3.27)
    c.restore()
  }
  c.clip(edge)
  const shadow=Math.cos(1.53*t)*43
  c.fillStyle=tint(c,0,-176+shadow,-47,173+shadow,'#5b2e1745','#fffdf006','#64360d29','#fffbe800','#e7ac6f27')
  c.fillRect(-113,-113,226,226)
  if(t>61.5){
    c.save();c.translate(bend(penY),baseline)
    const draw=ease(61.5,62.79,t)
    c.beginPath();c.rect(-62,-4,(62+inkEnd)*draw,10);c.clip()
    paint(c,'M-62 2 Q-14 -2 48 0',null,.93,ink)
    c.restore()
    const v=ease(62.77,63.67,t)
    if(v)flare(c,bend(penY)+inkEnd,baseline,9*v,amber,v)
  }
  c.restore()
}

export function city(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?61.17:t,f=cityView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.rooftops,f,'#102136','#141624')
  for(let i=0;i<24;i++)lamp(c,rand(46*i)*787+109,250+342*rand(i+3)*.265,q,i,4)
  flare(c,...ballpark,32,amber,1-ease(56.36,57.82,q))
  for(let i=0;i<68;i++)scrap(c,q,i)
  petition(c,q)
  c.restore()
}
