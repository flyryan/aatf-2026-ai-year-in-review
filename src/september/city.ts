import {type C,type Point,tint,oval,spot,ease,mix,pulse,windowed} from '../overture/paint.ts'
import {type Art,type Shot} from './art.ts'
import {alpha,edge,flare,star,source,rand,xy,set,portrait} from './stage.ts'
import {orrery} from './orrery.ts'
import {seal} from './accord.ts'
import {inspect} from './loupe.ts'
import {pane as windowPoint,scanY} from './aperture.ts'
import {onWatch} from './deck.ts'

const tilt=(t:number)=>ease(190.39,193.32,t)
export function sunPoint(w:number,h:number,t:number):Point{
  const tall=portrait(w,h)
  return xy(seal(w,h,t),[w*(tall?.5:.697),h*((tall?.632:.41)-1.12*tilt(t))],ease(181.42,182.63,t))
}

// One view down the river for both stories. The distant city, the
// hospital facade and the deck clear the lens at different depths.
function dusk(c:C,w:number,h:number,t:number,image:HTMLImageElement,up:number){
  const tall=portrait(w,h),pan=tilt(t)
  const width=Math.min(1065,Math.max(tall?326:766,w/h*502))*(1-.057*ease(181,199,t))
  const height=width*h/w
  const center=mix(529,465,pan)-12*Math.sin(.24*(t-180))
  const frame={w,h,width,left:center-width*.5,top:336-height*((tall?.78:.788)-.235*pan+.55*up)}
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

function scan(c:C,t:number,a:Art,phone:boolean,space:number){
  // Follow the curved bands of glass. Only the outer wall is scanned.
  const pane=new Path2D('M140 190Q156 116 302 117Q444 117 460 190V253L477 281V451H123V281L140 253Z')
  const found=ease(195.57,195.79,t)*(1-ease(200,200.55,t))
  const [cx,cy]=windowPoint
  const beam=(x:number)=>scanY(x,t)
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
    c.fillStyle='#ff9223d6';c.fillRect(-5.18,-8.5,10.36,17)
    for(let i=0;i<2;i++){
      const u=ease(195.71+i*.066,196.78+i*.16,t)
      const r=12+54*u
      alpha(c,(1-u)**1.6,()=>oval(c,0,0,r,r,'#ffd54110',0,1.7,'#ffcb67'))
    }
    flare(c,0,0,23,'#ffe085',.81*pulse(t,195.76,.24))
    c.globalCompositeOperation='source-over'
    inspect(c,t,a.ward,phone,space)
  })
  c.save();c.globalCompositeOperation='screen'
  const react=pulse(t,192.53,.36)+.4*pulse(t,198.32,.52)
  spot(c,300,165,53+31*react,51+31*react,'#62ffec85','#37ffff23','#63ffff00')
  c.restore()
}

// October looks back up from the hospital by the same tilt, in reverse.
export function city(c:C,w:number,h:number,t:number,a:Art,_low=false,up=0){
  const tall=portrait(w,h)
  dusk(c,w,h,t,a.city,up)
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
  const crossY=h*(cy+(1-tilt(t)+up)*1.1)-close*k*9
  c.save();c.translate(crossX,crossY);c.scale(k,k);c.translate(-300,-165)
  c.drawImage(source(a.ward),0,0,600,450)
  scan(c,t,a,tall,w/k)
  c.restore()
  c.save();c.translate(0,h*1.1*up);onWatch(c,w,h,t,a.nightwatch,tall);c.restore()
}
