import {type C,type Point,type Ink,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed} from '../overture/paint.ts'
import {banks,onPanel,toggle} from './relay.ts'
import {dolly,lens,shot} from '../march/camera.ts'
import {studyRoom} from '../may/study.ts'
import {workflows} from '../may/workflows.ts'
import {dust,passingPier} from './camera.ts'
import {bevel} from './train.ts'
import {events} from './timing.ts'
import type {JuneArt} from './art.ts'

function tangent(c:C,x:number,y:number){
  const [u,v]=onPanel(x,y),a=onPanel(x+1,y),b=onPanel(x,y+1)
  c.transform(a[0]-u,a[1]-v,b[0]-u,b[1]-v,u,v)
}
function shape(points:Point[]){
  const p=new Path2D()
  for(const [x,y] of points)p.lineTo(...onPanel(x,y))
  return p
}
function box(c:C,x:number,y:number,w:number,h:number,r:number,fill:Ink,edge:Ink='#24171c',n=1.5){
  const b=new Path2D();b.roundRect(x,y,w,h,r)
  paint(c,b,fill,n,edge)
}

function housing(image:HTMLImageElement){
  const c=sheet(image.width,image.height)
  c.drawImage(image,0,0);c.scale(image.width/1000,image.width/1000)
  const edge=shape([[-255,-192],[255,-192],[255,192],[-255,192]])
  paint(c,edge,tint(c,359,180,747,510,'#103038a1','#0c233880','#0b2533ae'))
  for(const {x,y,side,line,lamps} of banks){
    paint(c,shape(line),null,6.3,'#1c1922')
    paint(c,shape(line),null,3.8,tint(c,369,112,473,497,'#f9dc8c','#b37539','#e8bf73','#a05528'))
    const p=shape([[x,y-17],[240*side,y-17],[240*side,y+17],[x,y+17]])
    p.closePath()
    paint(c,p,'#13212a',6.4,'#182128')
    paint(c,p,'#162f34',2.7,tint(c,161,104,841,433,...bevel))
    for(const {a,b} of lamps){
      c.save();c.translate(a,b);c.rotate(-.14);c.scale(1,.928)
      oval(c,0,0,8.7,8.7,tint(c,-5,-6,3,6,'#f2d187','#a26a3a','#5e4334','#be9360'),0,1.65)
      oval(c,0,0,6.35,6.35,tint(c,0,-6,0,6,'#384f4d','#0d161c','#273039'),0,1.54)
      oval(c,-2,-2.64,2.7,1.66,'#fffcdf84',-.4)
      c.restore()
    }
  }
  c.save();tangent(c,0,0)
  box(c,1,-58,51,116,6,'#0e1828a8','#0711218c',3)
  box(c,-28,-62,56,121,7,tint(c,-27,-35,24,45,...bevel),'#261e15',3.4)
  box(c,-22,-56,44,110,3,tint(c,0,-48,0,50,'#755038','#9c6c43','#542e20'))
  box(c,-19,-39,38,77,6,'#101822')
  for(const y of [-47,46]){
    oval(c,0,y,6,6,tint(c,-4,y-4,4,y+4,...bevel),0,1.4)
    paint(c,'M-3 '+(y+3)+'l6 -6',null,1.3)
  }
  c.restore()
  return c.canvas
}

function bulb(halo:string,lit:string){
  const c=sheet(108,108)
  c.translate(54,54);c.scale(2,2)
  spot(c,0,0,27,25,halo,halo+'68',halo+'18',halo+'00')
  oval(c,0,0,6.19,5.9,tint(c,0,-6,0,6,halo,lit,halo),-.16,.87,'#fbde92')
  oval(c,-1.75,-2.47,2.87,1.53,'#ffffffdc',-.47)
  return c.canvas
}
let panel:ReturnType<typeof housing>|undefined
let amber:HTMLCanvasElement,green:HTMLCanvasElement
export function prepareSwitch(image:HTMLImageElement){
  if(panel)return
  panel=housing(image)
  amber=bulb('#ff490f','#ffea91')
  green=bulb('#47f3be','#f2ffbd')
}

function relay(c:C,t:number){
  c.save();tangent(c,0,0)
  const {x,y,active}=toggle(t)
  const g=tint(c,-14,-15,10,15,...bevel)
  oval(c,0,1,14,14,g,0,1.4)
  oval(c,0,1,10,10,'#170d12')
  const arm='M0 0L'+x+' '+y
  paint(c,'M0 0L'+(x-10)+' '+(y+13),null,18,'#100d138e')
  paint(c,arm,null,15,'#1b1515')
  paint(c,arm,null,11.4,'#a2652d')
  c.save();c.translate(-2,-1.61)
  paint(c,arm,null,4.5,'#ffe9a5');c.restore()
  oval(c,x,y,15.5,15.9,tint(c,x-13,y-12,x+12,y+9,...bevel),0,2)
  oval(c,x+1.7,y+1.7,10.9,11.3,tint(c,x-7,y-6,x+6,y+6,'#ffce7e','#d87333','#903f26'),0,1.4)
  oval(c,x+.12,y-5.08,5.2,2.74,'#fff8bead',-.44)
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.4*windowed(t,3.16,4.21,4.9,5.23)+.53*pulse(t,4.96,.132)
  spot(c,x,y,101,92,active>.9?'#d2ff94':'#ffc24b','#febe2000')
  c.restore()
}

function contacts(c:C,t:number){
  for(const {line,lamps,end} of banks){
    const start=events.toggle+(end-events.toggle)*.42
    const lit=ease(start,end,t)
    const fail=windowed(t,2.32,3.21,4.76,5.11)
    if(lit>0||fail>0){
      c.save();c.globalCompositeOperation='screen'
      c.globalAlpha=lit?lit*.93:fail*.46
      paint(c,shape(line),null,lit?3.64:2.94,lit?'#9dffbe':'#ff7a2e')
      c.restore()
    }
    if((t>start&&t<end)||(t>2.77&&t<4.82)){
      const p=t>start?lit:1-ease(2.77,4.71,t)
      const z=p*(line.length-1),i=Math.min(line.length-2,Math.floor(z)),u=z-i
      const a=line[i],b=line[i+1]
      const [x,y]=onPanel(mix(a[0],b[0],u),mix(a[1],b[1],u))
      c.drawImage(t>start?green:amber,x-22,y-22,44,44)
    }
    for(const {a,b,fail,restore} of lamps){
      const back=ease(restore-.042,restore+.055,t)
      c.save()
      const flash=.75+.25*Math.sin((t-fail)*7.1)
      c.globalAlpha=back>.01?.88+.12*back:Math.max(.15,flash)*ease(fail-.18,fail+.19,t)
      if(c.globalAlpha>.01){
        c.drawImage(back>.01?green:amber,a-27,b-27,54,54)
        if(t>restore-.051&&t<restore+.18){
          c.globalAlpha*=pulse(t,restore+.034,.068)*.83
          c.globalCompositeOperation='screen'
          c.drawImage(green,a-38,b-38,76,76)
        }
      }
      c.restore()
    }
  }
  relay(c,t)
}

function consoleRoom(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  const small=w/h<1.12,z=small?.5:.685,cy=small?.63:.53
  const pull=windowed(t,1.38,4.85,5.08,8.38)
  const full=shot(w,h,668,361,small?Math.max(663,w/h*837):Math.max(994,w/h*611),z,cy)
  const macro=shot(w,h,683,343,small?Math.max(449,w/h*557):Math.max(624,w/h*333),z,cy)
  const f=dolly(full,macro,682,344,pull)
  if(!low)f.left+=ease(7.86,9.62,t)*.37*f.width
  c.save();lens(c,f)
  studyRoom(c,a.study,f)
  spot(c,722,537,348,106,'#151015de','#2b11079e','#180a0b00')
  paint(c,'M402 480L545 581L935 477L748 418Z','#120b1368')
  const cable='M819 447C931 473 963 532 1022 532Q1140 537 1380 683'
  paint(c,cable,null,14,'#14111a')
  paint(c,cable,null,9,'#3e4041')
  c.save();c.translate(-.3,-2.9);paint(c,cable,null,2.3,'#c3996476');c.restore()
  c.save();c.translate(365,176);c.scale(.557,.557)
  prepareSwitch(a.panel)
  c.drawImage(panel!,0,0,1000,750)
  contacts(c,t)
  c.restore()
  const glow=ease(5.05,7.61,t)
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.41+.41*glow
  spot(c,657,539,188,69,glow>.3?'#68f1bc52':'#ff771837','#e4843800')
  spot(c,474,138,151,126,'#ffe69360','#fcde7800')
  c.restore()
  dust(c,f,t,31);c.restore()
}

export function switchboard(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low){consoleRoom(c,w,h,t<events.toggle?3.42:7.91,true,a);return}
  const k=ease(.02,1.56,t)
  passingPier(c,w,h,(t-.085)/1.38,()=>{
    c.save();c.translate(w*.122*k,0);workflows(c,w,h,13+t,false,a);c.restore()
  },()=>{
    c.save();c.translate(-w*.136*(1-k),0);consoleRoom(c,w,h,t,false,a);c.restore()
  },1)
}
