import {type C,TAU,ease,mix,oval,paint,pulse,spot,tint,type,windowed} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import type {JuneArt} from './art.ts'
import {cues} from './timing.ts'
import {watchRadius} from './station.ts'

const gold=['#663d27','#ffd483','#fff2bb','#b57533','#643721']
const blue='#10243b'
export const seconds=7*3600+32*60+41
const parts=(n:number)=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60]
const duration=(n:number)=>parts(n).map((v,i)=>String(v).padStart(i?2:1,'0')+'hms'[i]).join(' ')

// Only one dial. The first sweep represents the passing weeks, the second
// shows elapsed time from the run log. Come back to twelve between them.
export function reading(t:number){
  const weeks=ease(35.27,38.89,t),rewind=ease(39.19,cues.calendar,t)
  const u=ease(40.18,cues.hands,t),elapsed=Math.round(u*seconds)
  const h=weeks*3.8*(1-rewind)+elapsed/43200
  const m=weeks*8.38*(1-rewind)+elapsed/3600
  const text=t<cues.calendar?'4–5 weeks':duration(elapsed)
  return {h,m,text,elapsed,rewind}
}
function pointer(c:C,turns:number,length:number,width:number){
  c.save();c.rotate(TAU*turns);c.scale(width/10,length/151)
  const shape='M-4 38L-6 -74Q-6 -81 -10 -94Q-17 -108 0 -152Q17 -108 10 -94Q6 -81 6 -74L4 38Z'
  c.save();c.translate(4,5);paint(c,shape,'#060b19ad',3,'#090e1c50');c.restore()
  paint(c,shape,tint(c,-9,3,11,3,...gold),1.62,'#522811')
  oval(c,0,-108,5.1,11.21,'#14223a',0,1,'#fff2b1')
  paint(c,'M0 -5V-74',null,1.63,'#ffe9a7')
  c.restore()
}
function dial(c:C,t:number,a:JuneArt){
  c.drawImage(a.watch,-500,-606,1000,1000)
  const {h,m,text,rewind}=reading(t)
  oval(c,0,0,258,258,'#091e3021',0,2.7,'#f2ce88')
  for(let i=0;i<60;i++){
    const angle=i*TAU/60,x=Math.sin(angle),y=-Math.cos(angle)
    const long=i%5===0
    c.save();c.rotate(angle)
    c.fillStyle=long?'#fdd278':'#d5bf85'
    c.fillRect(long?-2.4:-.78,-249,long?4.8:1.56,long?18:7)
    c.restore()
    if(long)type(c,(i/5||12).toString(),207*x,207*y+11,33,'#f8dfa2','bold Georgia','center')
  }
  oval(c,0,0,178,178,'#06162a11',0,1.26,'#ad915986')
  oval(c,0,0,171,171,'#14284115',0,1.37,'#ad915964')
  for(let i=0;i<12;i++){
    c.save();c.rotate(i*TAU/12)
    paint(c,'M0 -182L4 -175L0 -168L-4 -175Z','#ffda84')
    c.restore()
  }
  pointer(c,h,117,14);pointer(c,m,164,9.8)
  oval(c,0,0,16,16,tint(c,-12,-9,13,11,...gold),0,1.9,'#291521')
  oval(c,0,0,7,7,'#5f3821',0,2,'#f8d589')
  oval(c,-2,-3,3,2,'#ffe8b2')
  // A recessed register is readable through the crystal without turning
  // the comparative times into a second clock.
  c.save()
  c.globalAlpha=t<cues.calendar?ease(35.34,36.13,t)*(1-rewind):ease(39.92,40.21,t)
  const size=t<cues.calendar?41.2:35
  const face='M-154 73Q0 50 154 73L144 132Q0 149 -144 132Z'
  paint(c,face,blue,5.1,'#442718')
  paint(c,face,tint(c,0,62,0,135,'#18283c','#0c192a','#1e344a'),2.6,'#ecc57a')
  type(c,text,0,114.1,size,'#fff3ce','600 Jet','center',268)
  c.restore()
  c.save()
  c.clip(new Path2D('M-269 0a269 269 0 1 0 538 0a269 269 0 1 0 -538 0'))
  const x=-138+447*ease(39.31,41.2,t)
  c.fillStyle=tint(c,x-92,0,x+126,-116,'#ffe4a400','#ffedbe13','#fff0cc28','#fff5ca00')
  c.fillRect(-270,-270,541,541)
  c.restore()
  for(const [i,q] of cues.checks.entries()){
    const p=pulse(t,q+.062,.14)
    if(p<.006)continue
    const b=TAU*(.79+i*.124),x=Math.sin(b)*288,y=-Math.cos(b)*288
    c.save();c.globalCompositeOperation='lighter'
    c.globalAlpha=p;c.drawImage(a.specimen.flare,x-107,y-107,214,214)
    c.restore()
  }
}

// The pages curl around their top binding. Project each strip from a
// cylindrical bend so the edge travels ahead of the centre at release.
function leaf(c:C,i:number,u:number){
  c.save()
  const sign=i%2===0?1:-1
  const angle=u*2.49+i*.34
  const y=-160-322*Math.sin(u*2.45)+122*Math.cos(angle)
  const x=sign*(38+464*Math.sin(u*1.57))
  const mag=(.67+.68*u)*(.91+.23*rand(17+i))
  c.translate(x,y);c.rotate(sign*(-.51+u*1.72)+.19*i)
  c.scale(mag,mag)
  c.globalAlpha*=windowed(u,0,.14,.64,1)*.95
  const roll=1.48+2.03*Math.sin(5.42*u+.46*i)
  const point=(r:number,f:number)=>{
    const theta=roll*(f-.49)
    const d=120/(roll||1)
    const z=d*(1-Math.cos(theta))+r*11*roll
    const p=460/(460+z)
    return [p*(r*56+6*f),p*((roll?Math.sin(theta)*d:120*(f-.49))+r*13*f)] as const
  }
  for(let j=0;j<16;j++){
    const v=j/16
    const shape=new Path2D()
    for(const [r,f] of [[-1,v],[1,v],[1,v+.069],[-1,v+.069]])shape.lineTo(...point(r,f))
    shape.closePath()
    paint(c,shape,j<3?'#ae513b':'#ffeecb')
    const shadow=.47*Math.max(0,.84-Math.cos(roll*(v-.4)))
    paint(c,shape,'rgba(76,39,17,'+shadow+')')
    if(j>4&&j%2===0){
      const ruled=new Path2D()
      ruled.moveTo(...point(-.78,v));ruled.lineTo(...point(.78,v))
      paint(c,ruled,null,1.03,'#86603891')
    }
  }
  for(let j=0;j<6;j++){
    const p=point(-.71+j*.28,.072)
    oval(c,p[0],p[1],2.5,2.4,'#532e2b')
  }
  c.restore()
}

function calendars(c:C,t:number){
  const q=t<39.19?t:mix(39.19,34.23,ease(39.19,39.95,t))
  for(let i=0;i<21;i++){
    const u=(q-35.08-.177*i)/1.83
    if(u>0&&u<1)leaf(c,i,u)
  }
}

// Strands travel behind the case and re-emerge across its lower rim.
// The light exits toward the laboratory in the direction of travel.
function ribbons(c:C,t:number,foreground:boolean){
  const enter=ease(34.97,37.8,t),drift=ease(41.49,46,t),fast=ease(46.38,48.36,t)
  const life=enter*(1-ease(48.05,48.96,t))
  if(life<.01)return
  c.save();c.globalCompositeOperation='lighter'
  const time=t-35
  for(const side of [-1,1]){
    if((side===1)!==foreground)continue
    const color=side===1?'#ffad42':'#4beaff'
    const p=(u:number,i:number)=>{
      const x=995*u+227*fast
      const theta=3.36*u-1.91*time+i*.093
      const amp=42+22*drift+8*Math.sin(1.2*time)
      const y=side*(286+42*Math.cos(u*5+time*.8))-.235*x+amp*Math.sin(theta)+i*2.3
      return [x,mix(y,-121+111*Math.sin(3*u+time+i*.06),fast)] as const
    }
    for(let i=-8;i<=8;i++){
      const shape=new Path2D()
      for(let j=-137;j<=89;j++)shape.lineTo(...p(j/41,i))
      c.globalAlpha=life*(i===0?.86:.12+rand(i+31)*.26)
      if(!i){
        paint(c,shape,null,5.7,'#fff4ce')
        c.globalAlpha=life*.081;paint(c,shape,null,29,color)
        c.globalAlpha=life*.042;paint(c,shape,null,67,color)
      }else paint(c,shape,null,1.14+.58*rand(i+3),color)
    }
    for(let j=0;j<129;j++){
      const u=mod(rand(45*j+7)*2.85+time*(.22+rand(j+9)*.17),2.85)-1.58
      const [x,y]=p(u,(rand(j+192)-.5)*36)
      c.globalAlpha=life*(.13+rand(13*j+8)*.56)
      oval(c,x,y,1+rand(j*21)*6,1.3,color,-.15)
    }
  }
  c.restore()
}

export function bezel(w:number,h:number,t:number){
  const small=w/h<1.12,x=w*(small?.5:.698),y=h*(small?.622:.519)
  const main=watchRadius(w,h)*(1-.148*ease(35.25,37.52,t)+.092*ease(39.32,42.64,t))
  return {x,y,main,r:main/341}
}

export function afterglow(c:C,w:number,h:number,t:number){
  const {x,y,r}=bezel(w,h,t)
  c.save();c.translate(x,y);c.scale(r,r)
  ribbons(c,t,false);ribbons(c,t,true)
  c.restore()
}

export function watch(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<40.03?38.85:44.09
  const {x,y,r,main}=bezel(w,h,t)
  c.save()
  c.fillStyle='#081729';c.fillRect(0,0,w,h)
  spot(c,x,y,main*2.43,main*2.48,'#19586a','#16374d','#112434','#08172900')
  spot(c,x-main*.61,y-main*.88,main*1.96,main*2.04,'#ffd68773','#fed57913','#ffcc7300')
  c.translate(x,y);c.scale(r,r)
  for(let i=0;i<118;i++){
    const xx=1386*rand(i+43)-695,yy=mod(1298*rand(17*i+61)-9.5*t,1288)-638
    const d=rand(i*63)*2.67
    oval(c,xx,yy,d,d,i%3?'#ffdda756':'#98edff76')
  }
  calendars(c,t);ribbons(c,t,false)
  spot(c,0,12,394,395,'#000d1d','#031423f4','#00142300')
  dial(c,t,a)
  ribbons(c,t,true)
  c.restore()
}
