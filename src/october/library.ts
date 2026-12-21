import type {Art,Shot} from './art.ts'
import {type C,paint,spot,pulse,tint,oval,ease,type as label} from '../overture/paint.ts'
import {alpha,edge,flecks,lens,source,star} from '../september/stage.ts'
import {atDesk} from './reader.ts'
import {crane,deskCamera} from './cupola.ts'
import {stacks} from './stacks.ts'
import {chronometer} from './chronometer.ts'
import {dawn} from './light.ts'
import {seals,lookUp} from './august.ts'
import {manuscripts} from './manuscripts.ts'

// The August stack stays on the table. Only the loose corners lift
// in the draught. Ten inked leaves, ten pinpricks of gold on the cover.
function august(c:C,t:number){
  const wind=ease(22.6,24.54,t)
  spot(c,604,637,169,38,'#20120cd8','#28120a66','#210e0200')
  c.save()
  c.transform(1,.121,-.493,.376,555,568)
  for(let i=0;i<10;i++){
    c.save()
    c.translate((i%3)*2.6,-3.8*i);c.rotate((i%3-1)*.044)
    const a=i>=5?wind*(i-4)*(.43+.57*Math.sin(t*11-i*.66)):0
    const p=new Path2D()
    p.moveTo(0,0);p.lineTo(160,0);p.lineTo(160,212);p.lineTo(27,212)
    p.quadraticCurveTo(2,212-2*a,0,212-9*a);p.closePath()
    paint(c,p,tint(c,11,218,133,29,'#dda958','#fff7cf','#f6da9c'),1.5,'#875025')
    c.restore()
  }
  c.translate(0,-34);c.rotate(-.044)
  label(c,'AUGUST',80,46,22,'#8a3920','700 Jet','center')
  edge(c,[16,61],[144,61],2,'#ba8d51')
  for(const {x,y,inked,rise} of seals){
    const glow=ease(inked-.08,inked+.108,t)*(1-ease(rise,rise+.32,t))
    oval(c,x,y,10,16,'#12405a',0,2,'#905335')
    alpha(c,glow,()=>{
      oval(c,x,y,8,12,'#b4510a')
      spot(c,x,y,16,32,'#fff1a4','#feb531b6','#ffbd2e00')
      star(c,x,y,8+11*pulse(t,inked+.03,.15))
    })
  }
  for(let i=0;i<3;i++)edge(c,[27,158+12*i],[130-i*9,158+12*i],3.33,'#ba8d51')
  c.restore()
}

function cutout(){
  const shape=new Path2D('M0 0H476V326Q491 333 476 366V405L485 413 477 438V446L1000 489V523L477 467V538L1000 602V750H0Z')
  for(const x of [495.5,528,562,598,637,681,729,779,835,891,950]){
    const y=462.1+.106*(x-442),base=535+.126*(x-440)
    const w=11+.012*(x-495)
    shape.moveTo(x-w,y-1);shape.lineTo(x+w,y-1)
    shape.lineTo(x+w,y+11);shape.lineTo(x+.51*w,y+21)
    shape.quadraticCurveTo(x+.36*w,y+29,x+.809*w,base)
    shape.lineTo(x-.809*w,base)
    shape.quadraticCurveTo(x-.36*w,y+29,x-.51*w,y+21)
    shape.lineTo(x-w,y+11);shape.closePath()
  }
  return shape
}

function cornice(c:C,t:number){
  const wood=tint(c,0,-36,0,17,'#2e171c','#a8844c','#62452b','#392423','#1f1920')
  const gold=tint(c,404,-3,474,-19,'#35221b','#704225','#ebb970','#8b5435','#35221b')
  paint(c,'M0 -34H484V-7L476 1V14L411 7 0 20Z',wood,2,'#1e1418')
  edge(c,[0,-24],[481,-24],2,'#b08a55')
  edge(c,[0,-19],[467,-19],3.5,'#362121')
  paint(c,'M394 -39H486V-26H481L468 -15V-1H407V-15L394 -29Z',wood,2,'#25171b')
  paint(c,'M403 -26H479L468 -12H411Z',gold,2,'#2b171d')
  paint(c,'M417 -6H457L463 4H410Z',gold,1.7,'#28161c')
  oval(c,438,-34,28,5,'#26121988')
  oval(c,438,-48,15,15,tint(c,420,-56,452,-43,'#1f1514','#926034','#eeb268','#45241c'),0,2.1,'#201518')
  oval(c,441,-54,4,2,'#fad696',-.54)
  alpha(c,pulse(t,26.331,.143),()=>{
    c.globalCompositeOperation='screen'
    spot(c,441,-54,53,53,'#fdb647b4','#f89c1500')
  })
}

// The worktable, lamp, reader and rail occupy the same balcony. Leave the
// arch open to the moving bookcases beyond, including between the balusters.
function balcony(c:C,w:number,h:number,t:number,a:Art){
  const f=deskCamera(w,h,t)
  if(f.top+f.width*h/w< -68)return
  c.save()
  lens(c,f)
  c.save()
  c.clip(cutout())
  c.drawImage(source(a.desk),0,0,1000,750)
  c.restore()
  if(f.top<21)cornice(c,t)
  atDesk(c,a,12+(t-20)*.674,true)
  august(c,t)
  if(f.left<0){
    c.fillStyle='#071625'
    c.fillRect(f.left-2,-34,3-f.left,785)
  }
  if(f.left<125){
    c.fillStyle=tint(c,0,0,125,0,'#071625','#07162500')
    c.fillRect(-1,-34,126,797)
  }
  c.fillStyle=tint(c,0,678,0,750,'#07162500','#071625')
  c.fillRect(f.left-2,678,f.width+4,73)
  c.fillStyle='#071625';c.fillRect(f.left-2,750,f.width+4,f.width*h/w)
  flecks(c,t,510,375,613,414,67)
  alpha(c,pulse(t,24.24,.46)*.27,()=>{
    c.globalCompositeOperation='screen'
    spot(c,583,596,216,142,'#ffeb94','#ffae5500')
  })
  c.restore()
}

export const library:Shot=(c,w,h,t,a)=>{
  const cam=crane(w,h,t)
  stacks(c,cam,t,a)
  dawn(c,cam,t)
  if(t<28.45)balcony(c,w,h,t,a)
  lookUp(c,cam,t)
  manuscripts(c,cam,t,()=>chronometer(c,cam,t,a))
}
