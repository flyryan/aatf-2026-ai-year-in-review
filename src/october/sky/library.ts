import type {Shot} from '../art.ts'
import {type C,type Point,ease,oval,pulse,sheet,spot,tint,windowed} from '../../overture/paint.ts'
import {alpha,box,edge,filament,shot} from '../../august/stage.ts'
import {flecks,rand,set,source,star} from '../../september/stage.ts'
import {composition,count,facts,spiral,volume} from './catalog.ts'
import {counter} from './receipt.ts'

export const room:Shot=(c,w,h,t,a)=>{
  const {x,y,unit}=composition(w,h)
  const fall=ease(47.61,50.06,t)
  const lean=ease(53.8,57.83,t)
  const width=w/unit*(1-.09*lean-.047*ease(49,54,t))
  const f=shot(w,h,612+51*fall+36*lean,24+266*fall+83*lean,width,x/w,y/h)
  set(c,f,a['sky-study'],'#231522')
  flecks(c,t,548,291,646,469,84,.73)
  const glow=.61+.17*Math.sin(.87*t)+.19*pulse(t,55.85,.66)
  c.globalCompositeOperation='screen'
  spot(c,431,304,136,138,'#ffbd60d5','#ff85382b','#ff9d2300')
  alpha(c,glow,()=>spot(c,467,450,187,66,'#ffb84d9d','#ffba5a00'))
  c.restore()
}

// Keep a reduced atlas for the small moving covers. Resampling a 1,280px
// sheet for every 30px book shimmers on some accelerated canvas paths.
const small=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
function miniature(cel:HTMLImageElement){
  const cached=small.get(cel)
  if(cached)return cached
  const g=sheet(320,320)
  g.imageSmoothingQuality='high'
  g.drawImage(source(cel),0,0,320,320)
  small.set(cel,g.canvas)
  return g.canvas
}
// All six covers are on one transparent contact sheet. Keep the narrow
// spaces between them out of the sampled area to avoid adjacent bindings.
export function cover(c:C,cel:HTMLImageElement,i:number,tiny=false){
  const im=tiny?miniature(cel):source(cel),k=im.width/820
  const left=36+257*(i%3),top=49+377*Math.floor((i%6)/3)
  c.drawImage(im,left*k,top*k,235*k,346*k,0,-148,200,296)
}

function binding(c:C,t:number,i:number,cel:HTMLImageElement,v:ReturnType<typeof volume>){
  alpha(c,v.visible*v.open,()=>{
    const size=v.width/200
    const breadth=Math.cos(v.yaw),thickness=33*Math.sin(v.yaw)
    c.translate(v.x,v.y);c.rotate(v.roll);c.scale(size,size)
    const left=-100*breadth,right=100*breadth
    const x=thickness>0?Math.max(left,right):Math.min(left,right)
    const gilt=tint(c,x,0,x+thickness||1,0,'#713719','#ffe491','#d2a457','#97482a')
    box(c,Math.min(x,x+thickness),-143,Math.abs(thickness),286,3,gilt,3,'#351c17')
    for(let j=1;j<4;j++){
      const p=x+thickness*j/4
      edge(c,[p,-141],[p,142],1.86,'#985329')
    }
    c.translate(left,0);c.scale(breadth,1)
    // A small six-line catalog slip rises from each cover as the facts
    // are gathered. It returns inside the book before the cover opens.
    const index=windowed(t,49.83+i*.037,50.28+i*.037,54.46,54.94)
    if(index>0){
      c.save();c.translate(98,-126-index*84)
      box(c,-54,0,108,123,3,'#ffecbf',2,'#422315')
      for(let j=0;j<facts;j++)edge(c,[-40,11+j*8],[12+rand(i*7+j)*29,11+j*8],3.4,'#704c2a')
      c.restore()
    }
    cover(c,cel,i,v.width<58)
    if(v.depth<0)alpha(c,-v.depth*.35,()=>box(c,4,-145,192,290,8,'#1c1425'))
  })
  alpha(c,(1-v.open)*v.visible,()=>star(c,v.x,v.y,4.5+2.6*Math.sin(t*3.6+i),t+i))
}
function wake(c:C,t:number){
  const point=(v:number):Point=>{
    const {x,y}=spiral(t,v)
    return [x,y]
  }
  const appear=ease(48.04,49.58,t)
  const retire=ease(54.59,55.71,t)
  if(appear<=retire)return
  filament(c,point,retire,appear,'#ffd881',1.71,136)
  for(let i=1;i<117;i++){
    const k=rand(19*i)
    if(k>appear||k<retire)continue
    const [x,y]=point(k)
    const life=.5+.5*Math.sin(t*4+i)
    const a=x+(rand(i*21)-.5)*54,b=y+(rand(i*32)-.5)*33
    if(i%9===0)star(c,a,b,life*4.16)
    else oval(c,a,b,life*1.34,life*1.34,'#ffedb8')
  }
}

// The books and their beacons stay in front of both rooms as we tilt
// down from the telescope. A single orbiting book takes over at 55.85.
export const shelf:Shot=(c,w,h,t,a)=>{
  const {x,y,unit}=composition(w,h)
  c.save();c.translate(x,y);c.scale(unit,unit)
  alpha(c,ease(47.13,48.31,t),()=>{
    wake(c,t)
    const order=Array.from({length:count},(_,i)=>({i,v:volume(t,i)}))
      .sort((a,b)=>a.v.depth-b.v.depth)
    let hero
    for(const {i,v} of order){
      if(i===count-1&&t>55.12)hero=v
      else binding(c,t,i,a['sky-bindings'],v)
    }
    counter(c,t)
    if(hero&&t<55.85)binding(c,t,count-1,a['sky-bindings'],hero)
  })
  c.restore()
}
