import {type C,type Point,TAU,paint,tint,oval,spot,ease,mix,pulse,windowed} from '../overture/paint.ts'
import {type Shot} from './art.ts'
import {alpha,edge,flare,star,source,rand,xy,set,portrait} from './stage.ts'
import {orrery} from './orrery.ts'
import {seal} from './accord.ts'
import {onWatch} from './deck.ts'

const tilt=(t:number)=>ease(190.39,193.32,t)
export function sunPoint(w:number,h:number,t:number):Point{
  const tall=portrait(w,h)
  return xy(seal(w,h,t),[w*(tall?.5:.697),h*((tall?.632:.41)-1.12*tilt(t))],ease(181.42,182.63,t))
}

// One view down the river for both stories. The distant city, the
// hospital facade and the deck clear the lens at different depths.
function dusk(c:C,w:number,h:number,t:number,image:HTMLImageElement){
  const tall=portrait(w,h),pan=tilt(t)
  const width=Math.min(1065,Math.max(tall?326:766,w/h*502))*(1-.057*ease(181,199,t))
  const height=width*h/w
  const center=mix(529,465,pan)-12*Math.sin(.24*(t-180))
  const frame={w,h,width,left:center-width*.5,top:336-height*((tall?.78:.788)-.235*pan)}
  set(c,frame,image,'#061528')
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=1;i<=98;i++){
    const x=rand(i*83)*980+10,y=rand(i*32)*384-172
    const blink=.5+.5*Math.sin(t*1.7+i*171)
    oval(c,x,y,.33+.72*blink,.33+.72*blink,'#fff0d1ad')
    if(i%9===1)star(c,x,y,1+4*blink**3)
  }
  // Pin the highlights to the bridge lamps and the river, leaving the
  // shore still as the light breaks up in the current.
  for(const [x,y] of [[271,359],[344,367],[421,393],[499,423],[705,417],[801,459],[735,216]]){
    const k=.5+.5*Math.sin(3.2*t+x)
    spot(c,x,y,7+6*k,7+5*k,'#ffbc538a','#ff982600')
    star(c,x,y,.96+2.61*k)
  }
  for(let i=0;i<112;i++){
    const x=431+444*rand(51*i),y=453+(x-431)*.17+(rand(i*21)-.5)*43
    const p=.5+.5*Math.sin(i+5.8*t)
    alpha(c,p**3*.59,()=>edge(c,[x-4*p,y],[x+p*6,y],.73,'#ffda8f'))
  }
  c.restore();c.restore()
}

// Under the lens the one amber pane resolves into an already-open lock.
// Leave it open. The story is the discovery of a risk to personal data.
function inspection(c:C,t:number){
  const open=ease(195.83,196.83,t)
  if(!open)return
  c.save();c.scale(open,open)
  spot(c,0,0,79,79,'#ff8a398f','#e5782145','#dc702000')
  const metal=tint(c,-34,-37,31,38,'#794825','#ffd580','#fffad5','#c78d48','#653325','#ebbf6a')
  oval(c,0,0,44.5,44.5,metal,0,1.4,'#452738')
  oval(c,0,0,41,41,tint(c,-32,-36,31,40,'#357088','#102f46','#172234','#402738'),0,1.16,'#653a20')
  c.save();c.lineCap='round';c.lineJoin='round'
  const shackle='M-11-1V-17A12 12 0 0 1 13-17V-10'
  paint(c,shackle,null,8.5,'#251823')
  paint(c,shackle,null,5.84,tint(c,-13,-18,14,-19,'#a77542','#fff5d7','#b57543','#ffc97d'))
  paint(c,'M-12-8V-18Q-11-28-2-29',null,1.3,'#fff6d4')
  paint(c,'M-18-3Q-18-5-15-5H15Q18-5 18-2V21Q18 24 15 24H-15Q-18 24-18 21Z',
    tint(c,0,-5,0,24,'#fffacf','#ffcf66','#faa148','#b56429','#ffb552'),1.8,'#321829')
  edge(c,[-15,-3],[14,-3],1,'#fff8b2')
  oval(c,0,6,4.3,4.3,'#361d2b')
  paint(c,'M-1.7 7L-3.2 17H3.2L1.7 7Z','#361d2b')
  c.restore()
  // A sliver of light sweeps over the convex surface as the lens settles.
  const sheen=ease(196.71,198.32,t)
  c.save()
  c.clip(oval(c,0,0,40,40,'#88baff08'))
  const x=mix(-69,61,sheen)
  c.fillStyle=tint(c,x-24,16,x+20,2,'#cbf2ff00','#d4f2ff45','#fff8e000')
  c.fillRect(-41,-41,82,82)
  c.restore()
  flare(c,28,-31,14,'#e4feff',.63*pulse(t,198.32,.18))
  c.restore()
}

function scan(c:C,t:number){
  // Follow the curved bands of glass. Only the outer wall is scanned.
  const pane=new Path2D('M140 190Q156 116 302 117Q444 117 460 190V253L477 281V451H123V281L140 253Z')
  const y=mix(137,299.7,ease(192.49,195.71,t))
  const found=ease(195.52,195.79,t)
  const cx=270,cy=301
  const beam=(x:number)=>y+.00147*(x-300)**2
  alpha(c,windowed(t,192.4,192.91,195.74,196.47),()=>{
    c.clip(pane)
    c.globalCompositeOperation='screen'
    for(let x=122;x<477;x+=3){
      const v=beam(x)
      const wash=tint(c,x,v-51,x,v,'#209cc600','#14adba26','#64f2f689')
      c.fillStyle=wash;c.fillRect(x,v-51,3.2,51)
      edge(c,[x,v],[x+3,beam(x+3)],1.19,'#b4fffa')
    }
    for(let i=0;i<=8;i++){
      const x=170+32.5*i
      const k=.43+.37*Math.cos(t*6+i*1.31)
      spot(c,x,beam(x),23,9,'#6fffff73','#6fffff00')
      oval(c,x,beam(x),1+k,1+k,'#b9ffff')
    }
  })
  alpha(c,found,()=>{
    c.translate(cx,cy)
    c.globalCompositeOperation='screen'
    spot(c,0,0,42,42,'#ff8f2ab6','#ff572045','#ff500000')
    c.fillStyle='#ff9223d6';c.fillRect(-8,-8,16,16)
    for(let i=0;i<2;i++){
      const u=ease(195.71+i*.066,196.78+i*.16,t)
      const r=12+54*u
      alpha(c,(1-u)**1.6,()=>oval(c,0,0,r,r,'#ffd54110',0,1.7,'#ffcb67'))
    }
    flare(c,0,0,23,'#ffe085',.81*pulse(t,195.76,.24))
    c.globalCompositeOperation='source-over'
    inspection(c,t)
  })
  c.save();c.globalCompositeOperation='screen'
  const react=pulse(t,192.53,.36)+.4*pulse(t,198.32,.52)
  spot(c,300,165,53+31*react,51+31*react,'#62ffec85','#37ffff23','#63ffff00')
  c.restore()
}

export const city:Shot=(c,w,h,t,a)=>{
  const tall=portrait(w,h)
  dusk(c,w,h,t,a.city)
  const [x,y]=sunPoint(w,h,t)
  const size=Math.min(w*(tall?.953:.549),h*(tall?.506:.841))/310
  if(y+size*194>0){
    c.save();c.translate(x,y);c.scale(size,size)
    orrery(c,t)
    c.restore()
  }
  if(t<190.52)return
  const close=ease(193,200,t)
  const cy=tall?mix(.562,.598,ease(.48,.99,w/h)):.371
  const k=h*((1.058-cy)/285)*(1+.068*close)
  const crossX=w*(tall?.43:.641)-close*k*10
  const crossY=h*(cy+(1-tilt(t))*1.1)-close*k*9
  c.save();c.translate(crossX,crossY);c.scale(k,k);c.translate(-300,-165)
  c.drawImage(source(a.ward),0,0,600,450)
  scan(c,t)
  c.restore()
  onWatch(c,w,h,t,a.nightwatch,tall)
}
