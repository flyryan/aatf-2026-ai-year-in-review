
import {type C,type Point,ease,mix,paint,sheet,tint,TAU,windowed} from '../overture/paint.ts'
import {mod,rand,sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,cubic,flare,lamp,lens,panorama,shot,stage} from './frame.ts'
import type {JulyArt} from './art.ts'

const ballpark:Point=[619,264],ink='#1a3340'

export function cityView(w:number,h:number,t:number){
  const small=w/h<1.12
  const start=shot(w,h,...ballpark,small?190:250,small?.5:.67,small?.613:.52)
  const middle=stage(w,h,580,206,833,376,.66,.51,.595)
  const end=stage(w,h,575,168,655,319,.666,.502,.605)
  const wide=dolly(start,middle,...ballpark,ease(54.34,58.23,t))
  const float=dolly(wide,end,577,174,ease(57.53,61.39,t))
  const next=shot(w,h,608,223,small?69:94,small?.5:.671,small?.61:.51)
  return dolly(float,next,608,223,ease(61.37,64.84,t))
}
export const ballparkAt=(w:number,h:number,t:number)=>at(cityView(w,h,t),...ballpark)

// A strip of curled paper turns under a diagonal draft. Advance along
// its curved surface, then project the two long edges through one lens.
function scrap(c:C,t:number,i:number){
  const z=rand(5.83*i+1)
  const speed=.084+.123*z
  const progress=mod(rand(i*10.13)+(t-56)*speed,1)
  const [x,y]=cubic([241,315],[548,198],[536,331],[957,-38],progress)
  const off=rand(7*i+53)-.5
  const rotation=-.37+off*.6+Math.sin(i+t*1.8)*.51
  const turn=t*(1.19+z*.93)+5.14*i
  const width=9+30*z**2
  const scale=.78+.28*Math.cos(turn)
  const depth=(q:number)=>Math.sin(turn+q*1.3)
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
const names=Array.from({length:18},(_,i)=>{
  const path=new Path2D()
  const u=i*1.287
  path.moveTo(-1,2)
  path.bezierCurveTo(-5,5,14+rand(u)*7,-14,6,0)
  path.bezierCurveTo(1,8,2,-7,7,-6)
  path.lineTo(9,1.5)
  for(let k=0;k<5;k++){
    const x=9+k*4,a=rand(6*i+k+1)
    path.bezierCurveTo(x-1.8,-1,x+2.7,1-a*7,x+3.83,-a*4+.88)
  }
  path.bezierCurveTo(41,-4,33,-13,27,4.4)
  path.quadraticCurveTo(26,6,37,-2)
  if(i%3)path.bezierCurveTo(24,-1.72,3,4,8,4.59)
  return path
})
let texture:C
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
    const u=sat((t-57.81-Math.floor(i/3)*.527-(i%3)*.152)/.245)
    if(!u)break
    pen.save();pen.translate(15+(i%3)*44,129+Math.floor(i/3)*14.52)
    pen.rotate(-.051+rand(32*i)*.025)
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
  const approach=ease(55.27,58.15,t),rest=ease(60.39,63.22,t)
  const wind=Math.sin(2.11*t)*(1-rest)
  const x=mix(783,570,approach)+9*wind+4*rest
  const y=mix(31,187,approach)-23*ease(57.49,61.68,t)-7*Math.cos(t*1.66)*(1-rest)
  const angle=mix(.61,-.193,approach)+.068*wind+.136*rest
  const s=.18+.79*approach
  const bend=(v:number)=>13*Math.sin(v*3.12+t*2.47)*(1.14-.81*rest)
  return {x,y,angle,s,bend,approach}
}
export function inkAt(w:number,h:number,t:number){
  const {x,y,s,bend,angle}=sheetPose(t)
  const dx=48+bend(.89),dy=88
  return at(cityView(w,h,t),x+s*(dx*Math.cos(angle)-dy*Math.sin(angle)),y+s*(dx*Math.sin(angle)+dy*Math.cos(angle)))
}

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
  if(t>61.37){
    c.save();c.translate(bend(.89),0)
    const draw=ease(61.37,62.91,t)
    c.beginPath();c.rect(-62,83,110*draw,16);c.clip()
    paint(c,'M-62 94 Q-14 85 48 88',null,.93,ink)
    c.restore()
    const v=ease(62.41,63.67,t)
    if(v)flare(c,bend(.89)+48,88,9*v,amber,v)
  }
  c.restore()
}

export function city(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?61.17:t,f=cityView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.rooftops,f,'#102136','#141624')
  for(let i=0;i<24;i++)lamp(c,rand(46*i)*787+109,250+342*rand(i+3)*.265,q,i,4)
  flare(c,...ballpark,32,amber,1-ease(55.06,56.52,q))
  for(let i=0;i<68;i++)scrap(c,q,i)
  petition(c,q)
  c.restore()
}
