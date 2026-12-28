import type {Shot} from '../art.ts'
import {type C,type Point,ease,oval,paint,pulse,spot} from '../../overture/paint.ts'
import {alpha,edge,flare,portrait,shot,xy} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {layer,rand,rem,set,star} from '../../september/stage.ts'

const gold='#ffe5a1',aqua='#71fff8',ivory='#fff9eb'
const coast:Point=[595,103]

// Isaias, 7 October 2026, 18 UTC. ATCF gives hours, tenths north and
// tenths west. Register these to Destin on the illustrated Gulf plate.
// The two forecasts run in twelve-hour steps, just past the coastline.
// https://ftp.nhc.noaa.gov/atcf/aid_public/aal092026.dat.gz (AVNI, GDMI)
// https://ftp.nhc.noaa.gov/atcf/btk/bal092026.dat (BEST, six-hourly)
// https://www.nhc.noaa.gov/archive/2026/al09/al092026.update.10100129.shtml
function track(samples:[number,number,number][]){
  const x:Point[]=[],y:Point[]=[]
  for(const [hour,north,west] of samples){
    x.push([hour,coast[0]+3.43*(865-west)])
    y.push([hour,coast[1]+3.8*(304-north)])
  }
  const duration=samples.at(-1)![0]
  return (u:number):Point=>[travel(u*duration,x),travel(u*duration,y)]
}
export const gfs=track([
  [0,225,933],[12,229,920],[24,237,906],[36,251,892],[48,276,882],[60,309,879]
])
export const deepMind=track([
  [0,225,933],[12,232,918],[24,240,901],[36,256,886],[48,281,874],[60,309,870]
])
export const isaias=track([
  [0,225,933],[6,227,923],[12,231,915],[18,234,906],[24,239,898],
  [30,248,890],[36,258,884],[42,270,876],[48,285,871],[54,302,866],[55.5,304,865]
])
const start=isaias(0),forecastEnd=deepMind(1),pinRadius=3.85
const labels=[
  {point:gfs(.848),side:-1,name:'GFS model',color:gold},
  {point:deepMind(.848),side:1,name:'DeepMind',color:aqua}
]

function wind(c:C,t:number,x:number,y:number,scale:number,pic:HTMLImageElement){
  c.save();c.translate(x,y);c.scale(scale,scale)
  const turn=-.49*(t-35)
  c.rotate(turn)
  spot(c,3,8,113,106,'#05142996','#0d4a7761','#09142d00')
  alpha(c,.79,()=>layer(c,pic,0,0,216))
  c.lineCap='round'
  // The inner rain bands overtake the slower streamlines at the edge.
  for(let i=0;i<118;i++){
    const r=13+118*rand(i*19)
    const theta=rand(i*12)*6.28+(t-35)*(.18-7/r)
    const len=.028+.41*rand(i*21)
    const arc=new Path2D()
    arc.arc(0,0,r,theta,theta+len)
    const a=rem(i*.173+t*.52)
    alpha(c,Math.sin(a*Math.PI)*(.41-.002*r),()=>paint(c,arc,null,.4+rand(i*73)*1.2,'#fffce8'))
  }
  oval(c,0,0,8.5,8.5,'#0618275f',0,1.2,'#fff2ceba')
  c.restore()
}

export function legend(c:C,words:string,x:number,y:number,size:number,color:string){
  c.save()
  c.font='700 '+size+'px Gotham, sans-serif';c.textBaseline='middle';c.textAlign='center'
  c.lineJoin='round';c.strokeStyle='#091928dc';c.lineWidth=size*.29
  c.strokeText(words,x,y);c.fillStyle=color;c.fillText(words,x,y)
  c.restore()
}

// The dash pattern stays fixed on the map as the camera moves. White is
// reserved for the actual path of the eye, never another forecast.
function route(c:C,point:(u:number)=>Point,p:number,color:string,dash:number[],w:number){
  if(p<=0)return
  const line=new Path2D()
  for(let i=0;i<60*p;i++)line.lineTo(...point(i/60))
  line.lineTo(...point(p))
  c.save();c.setLineDash(dash)
  paint(c,line,null,w+2.6,'#061625bf')
  paint(c,line,null,w,color)
  c.restore()
  const [x,y]=point(p)
  // The pin comes with the first stretch of its route. Its spark goes out over the last.
  alpha(c,ease(0,.02,p),()=>{
    oval(c,x,y,pinRadius,pinRadius,color,0,1.33,'#09182a')
    flare(c,x,y,12,color,1-ease(.96,1,p))
  })
}

export function gulfFrame(w:number,h:number,t:number){
  const phone=portrait(w,h),ratio=w/h
  const pull=travel(t,[[34,.34],[35,.54],[36.53,.962],[37.87,1],[39.71,.89],[41.44,.57],[42.65,.542],[43.98,.257]])
  const width=(phone?Math.max(456,774*ratio):Math.max(760,509*ratio))*pull
  const pan=ease(34.54,36.62,t),rise=ease(38.98,41.54,t)
  const focus=xy(xy(xy(start,[507,251],pan),[571,147],rise),coast,ease(42.42,43.82,t))
  const frame=shot(w,h,...focus,width,phone?.5:.696,phone?.631:.48)
  const em=width*Math.min(phone?.046:.0205,(phone?.031:.038)/ratio)
  // As the camera closes in, keep the date and city above the forecast
  // pin even on a nearly square screen.
  const landfallY=Math.min(coast[1]-2.54*em,forecastEnd[1]-pinRadius-em)
  return {frame,em,landfallY,leaders:labels.map(({point,side,name,color})=>{
    const end:Point=[point[0]+side*.96*em,point[1]+.39*em]
    return {point,name,color,end,x:end[0]+side*3*em}
  })}
}

function captions(c:C,t:number,{leaders,em,landfallY}:ReturnType<typeof gulfFrame>){
  alpha(c,ease(37.12,37.64,t),()=>{
    for(const {point,end,x,name,color} of leaders){
      edge(c,point,end,.21*em,'#08213a')
      edge(c,point,end,.09*em,color)
      oval(c,...point,.2*em,.2*em,color,0,.085*em,'#07182b')
      legend(c,name,x,end[1],em,color)
    }
  })
  alpha(c,ease(40.71,41.2,t),()=>{
    const [x,y]=coast
    const leader:Point=[x+.66*em,landfallY+1.11*em]
    edge(c,coast,leader,.18*em,'#162138')
    edge(c,coast,leader,.087*em,ivory)
    legend(c,'Landfall · Oct 9',x+1.4*em,landfallY-1.14*em,.84*em,ivory)
    legend(c,'Destin, Florida',x+1.4*em,landfallY,em,ivory)
    oval(c,x,y,.2*em,.2*em,ivory,0,.079*em,'#091929')
    const ripple=ease(41.44,42.22,t)
    alpha(c,1-ripple,()=>oval(c,x,y,4+ripple*29,4+ripple*29,'#fff29b12',0,1.56,ivory))
    flare(c,x,y,17,'#ffe6ae',pulse(t,41.44,.17))
  })
}

export const gulf:Shot=(c,w,h,t,a)=>{
  const map=gulfFrame(w,h,t)
  set(c,map.frame,a['sky-gulf'],'#071629')
  for(const [u,v] of [[96,90],[151,55],[259,86],[435,62],[474,95],[569,94],[762,85],[806,213]]){
    const power=.5+.5*Math.cos(t*4.3+u)
    star(c,u,v,1+power**3*3.8)
  }

  const forecasts=ease(36,37.58,t),actual=ease(38.6,41.44,t)
  const [x,y]=isaias(actual)
  const size=travel(t,[[34,1.08],[35.62,1.28],[37.58,.91],[40.35,.637],[41.46,.415],[42.51,.445],[44,1.63]])
  wind(c,t,x,y,size,a.cyclone)
  alpha(c,1-ease(42.39,42.94,t),()=>{
    route(c,gfs,forecasts,gold,[8.5,7],2.62)
    route(c,deepMind,forecasts,aqua,[1,5.18],3.48)
    route(c,isaias,actual,ivory,[],2.97)
    captions(c,t,map)
  })
  c.restore()
}
