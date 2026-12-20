import {type C,type Point,ease,mix,paint,oval,tint,spot,TAU,pulse} from '../overture/paint.ts'
import {alpha,at,edge,flecks,rem,star} from '../september/stage.ts'
import {box} from '../august/stage.ts'
import {clockwork} from '../september/clockwork.ts'
import {travel} from '../september/camera.ts'
import {insectScale,specimen} from './orbit.ts'
import {room,enter} from './studio.ts'
import type {Shot} from './art.ts'

function camera(w:number,h:number,t:number){
  const landing=1-ease(4.4,6.1,t),dive=ease(10.6,12.9,t)
  const k=travel(t,[[4,1.84],[5.4,1.09],[6.7,.977],[10.65,1.051],[11.35,1.28],[12.33,3.21],[13,4.53]])
  return room(w,h,500,375-99*landing+67*dive,496,644,k)
}
export function jar(w:number,h:number,t:number):Point{
  const f=camera(w,h,t),bug=specimen(t)
  const a=ease(9.93,11.3,t)
  return at(f,500+mix(bug.x*insectScale,0,a),mix(306+insectScale*bug.y,458,a))
}

// By the time we reach the front page it has turned square to the lens.
// Its picture becomes the live library view. Keep the picture in proportion
// as the browser chrome passes out of sight, even on a narrow screen.
export function pageFrame(w:number,h:number,t:number){
  const f=camera(w,h,t)
  const opened=ease(10.34,11.64,t)
  const y=mix(499+6*Math.sin(t*3),456,opened)
  const [cx,cy]=at(f,500,y)
  const unit=(w/f.width)*1.001*(1+1.32*opened)
  const expand=ease(11.32,11.69,t)
  const dive=ease(11.38,12.37,t)
  const scale=1-(1-dive)**1.32
  const width=w*(unit*mix(28,74,expand)/w)**(1-scale)
  const height=h*(unit*mix(20,50,expand)/h)**(1-scale)
  const x=mix(cx-17*unit*(1-expand),w/2,scale)-width/2
  const top=mix(cy+unit*mix(-6,4,expand),h/2,scale)-height/2
  return {x,top,width,height,expand,dive}
}

export function throughPage(c:C,incoming:C,w:number,h:number,t:number){
  if(t<=11.31)return
  const {x,top,width,height,expand,dive}=pageFrame(w,h,t)
  if(dive===1){c.drawImage(incoming.canvas,0,0);return}
  const ratio=Math.max(width/w,height/h)
  const unit=width/74
  c.save()
  c.globalAlpha*=ease(11.31,11.48,t)
  if(expand>.38)alpha(c,ease(.38,.99,expand),()=>{
    box(c,x-unit,top-unit*10,width+2*unit,height+11*unit,unit*3,'#623719')
    box(c,x,top-unit*10,width,height+10*unit,unit*2,'#194452')
    for(let i=0;i<3;i++)oval(c,x+unit*(6+5*i),top-unit*5,unit*1.5,unit*1.5,
      ['#ec856b','#eecc77','#99decc'][i])
    box(c,x+24*unit,top-7*unit,45*unit,4*unit,2*unit,'#7facb0')
  })
  c.beginPath()
  c.roundRect(x,top,width,height,unit*(1-dive)*1.7);c.clip()
  c.drawImage(incoming.canvas,x+(width-w*ratio)*.728,top+(height-h*ratio)*.575,w*ratio,h*ratio)
  c.restore()
}

// These are copies inside the glass. Each page turns with the track;
// only the last copy opens out to meet the camera.
function page(c:C,i:number,theta:number,t:number){
  const co=Math.cos(theta),si=Math.sin(theta)
  const open=i===0?ease(10.34,11.64,t):0
  const x=109*si*(1-open)
  const y=mix(470+29*co+6*Math.sin(t*3+i),456,open)
  const k=(.874+co*.127)*(1+1.32*open)
  c.save()
  c.translate(500+x,y);c.scale(k,k)
  c.transform(Math.max(.044,Math.abs(co)),.264*-si,0,1,0,0)
  box(c,-36,-29,73,61,4,'#100b16aa',1)
  box(c,-37,-31,74,60,3,tint(c,-32,-30,38,29,'#ffedba','#fff7dd','#e7c186'),1.4,'#63351c')
  box(c,-37,-31,74,10,2,'#194452',1,'#493732')
  for(let j=0;j<3;j++)oval(c,-31+5*j,-26,1.5,1.5,['#ec856b','#eecc77','#99decc'][j])
  box(c,-13,-28,45,4,2,'#7facb0')
  if(co>0){
    box(c,-31,-16,28,20,1,['#9bd4db','#384c6c','#de8258'][i%3])
    if(i%3===0){
      paint(c,'M-31 2L-23 -7L-16 -2L-11 -10L-3 2V4H-31Z','#438672')
      oval(c,-24,-11,2.7,2.7,'#fff6bd')
    }else if(i%3===1){
      for(let j=0;j<4;j++)box(c,-28+j*6,1,4,-(3+(j*7)%11),0,'#f1c77e')
    }else{
      oval(c,-17,-6,8,8,'#ffe8bf')
      paint(c,'M-19 -10V-2L-13 -6Z','#8c452f')
    }
    for(let j=0;j<8;j++){
      const y=-15+j*5
      edge(c,[j<4?2:-30,y],[j===7?14:j%2?27:31,y],j?1.6:2.75,j?'#846446':'#184959')
    }
  }
  c.restore()
}

export const firefly:Shot=(c,w,h,t,a)=>{
  const f=camera(w,h,t)
  enter(c,f,a.bell)
  const bug=specimen(t)
  const glowing=bug.map([-10,0,0]),x=500+glowing[0]*insectScale,y=306+glowing[1]*insectScale
  const color=.68+.08*Math.cos(11*t)
  spot(c,503,563,160,33,'#fff1a6d8','#ffc25446','#ffae4900')
  spot(c,500+(x-500)*.74,561,81,22,'#fffae1da','#ffde5c00')
  c.save()
  c.clip(new Path2D('M338 553V313C338 76 662 76 662 313V553C655 602 345 602 338 553Z'))
  c.globalCompositeOperation='screen'
  alpha(c,color,()=>{
    spot(c,x,y,194,192,'#ffe191de','#ffbe575d','#f4ac4200')
    spot(c,x<500?351:649,y*.7+138,31,190,'#fff6a27e','#ffb33a00')
  })
  c.globalCompositeOperation='source-over'
  const rot=mix(1.01*(t-10.9),0,ease(10.2,11.36,t))
  const ring=Array.from({length:7},(_,i)=>({theta:rot+i*TAU/7,i}))
    .sort((a,b)=>Math.cos(a.theta)-Math.cos(b.theta))
  const browser=(near:boolean)=>{
    for(const {theta,i} of ring)if((Math.cos(theta)>=0)===near){
      const show=ease(5.39,6.15,t-i*.095)
      alpha(c,show*(near?1:.64),()=>page(c,i,theta,t))
    }
  }
  browser(false)
  c.save()
  c.translate(500,306)
  c.scale(insectScale,insectScale)
  for(let j=1;j<16;j++){
    const f=specimen(t-j*.026)
    const p=f.map([-10,0,0])
    oval(c,...p,.21+j*.023,.21+j*.023,'rgba(255,239,153,'+(.54-.035*j)+')')
  }
  clockwork(c,bug,t)
  c.restore()
  browser(true)
  flecks(c,t,498,359,295,399,49)
  const glint=rem((t-4.9)*.228)
  alpha(c,.4+.19*Math.sin(t),()=>{
    c.globalCompositeOperation='screen'
    paint(c,'M361 544L355 337Q356 243 398 203Q368 271 392 547Z',tint(c,352,448,392,440,'#fffbe700','#ffefd95b','#ffefd900'))
    paint(c,'M640 559L653 551V324Q653 266 633 228Q648 371 620 549Z','#fff9d531')
    star(c,374+20*glint,214+305*glint,8.4*pulse(glint,.43,.19))
  })
  c.restore()
  c.restore()
}
