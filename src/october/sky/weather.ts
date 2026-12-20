import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,windowed} from '../../overture/paint.ts'
import {alpha,cubic,edge,filament,flare,portrait,shot,xy} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {layer,rand,rem,set,star} from '../../september/stage.ts'

const start:Point=[394,378]
const coast:Point=[595,96]
const gold='#ffe5a1',aqua='#61f5f1',ivory='#fff9eb'

// A schematic based on the NHC's October 7 discussion no. 6. Both model
// families started over the same water. The advisory leaned east but did
// not forecast the precise spot where Isaias later came ashore.
export const physicsTrack=(u:number)=>cubic(start,[483,312],[478,194],[431,105],u)
export const aiTrack=(u:number)=>cubic(start,[552,336],[628,234],[622,106],u)
export const official=(u:number)=>cubic(start,[550,323],[565,206],[567,94],u)
export const isaias=(u:number)=>cubic(start,[552,320],[554,213],coast,u)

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
function route(c:C,point:(u:number)=>Point,p:number,color:string,dash:number[],w:number){
  if(p<=0)return
  const line=new Path2D()
  for(let i=0;i<=54;i++)line.lineTo(...point(i*p/54))
  c.save();c.setLineDash(dash)
  paint(c,line,null,w+3.1,'#0e2039b9')
  paint(c,line,null,w,color)
  c.restore()
  const [x,y]=point(p)
  oval(c,x,y,3.65,3.65,color,0,1.39,'#122238')
  if(p<1)flare(c,x,y,13,color)
}
function tracks(c:C,t:number){
  const diverge=ease(36,37.58,t),advisory=ease(38,39.74,t)
  alpha(c,1-ease(38.96,39.96,t)*.73,()=>{
    route(c,physicsTrack,diverge,gold,[10,7],2.67)
    route(c,aiTrack,diverge,aqua,[1,6.5],3.29)
    alpha(c,windowed(t,36.46,37.09,38.77,39.73),()=>{
      legend(c,'Physics',394,187,20,gold)
      legend(c,'AI',653,183,22,aqua)
    })
  })
  route(c,official,advisory,ivory,[],3.83)
  alpha(c,windowed(t,38.24,38.68,39.99,40.81),()=>{
    const [x,y]=official(.593)
    edge(c,[x,y],[x+27,y+6],1.78,ivory)
    legend(c,'Official',x+68,y+8,19,ivory)
  })
  alpha(c,ease(39.51,39.84,t),()=>{
    const [x,y]=coast
    edge(c,coast,[x+21,y-23],1.5,ivory)
    legend(c,'Destin',x+58,y-24,20,ivory)
    oval(c,x,y,4.2,4.2,gold,0,1.63,'#091929')
    const ripple=ease(39.72,40.58,t)
    alpha(c,1-ripple,()=>oval(c,x,y,6+ripple*35,6+ripple*35,'#ffc77d17',0,1.98,'#ffedac'))
    flare(c,x,y,17,'#ffe6ae',pulse(t,39.84,.17))
  })
}

export const gulf:Shot=(c,w,h,t,a)=>{
  const phone=portrait(w,h),ratio=w/h
  const advance=ease(37.69,39.89,t)
  const [x,y]=isaias(advance)
  const pull=travel(t,[[33.9,.36],[35,.56],[36,.9],[37.58,1],[39.81,.976],[41.43,.651],[43,.94]])
  const width=(phone?Math.max(426,668*ratio):Math.max(760,457*ratio))*pull
  const pan=ease(34.36,36.56,t),rise=ease(38.15,41.51,t)
  const focus=xy(xy(start,[521,230],pan),coast,rise)
  const f=shot(w,h,...focus,width,phone?.5:.69,phone?.631:.482)
  set(c,f,a['sky-gulf'],'#071629')
  for(const [u,v] of [[96,90],[151,55],[259,86],[435,62],[474,95],[569,94],[762,85],[806,213]]){
    const power=.5+.5*Math.cos(t*4.3+u)
    star(c,u,v,1+power**3*3.8)
  }
  const size=travel(t,[[34,1.07],[35.61,1.16],[37.58,.86],[39.84,.64],[41.66,1.65],[43,2]])
  wind(c,t,x,y,size,a.cyclone)
  alpha(c,1-ease(40.14,41.15,t),()=>tracks(c,t))
  // Follow the eye instead of the nearest forecast point. Its centre
  // becomes the luminous galactic centre in the next field.
  const night=ease(40.12,41.91,t)
  alpha(c,night,()=>{
    spot(c,x,y,149,149,'#fff8e7','#dbb4a786','#9c96da00')
    const arm=(u:number):Point=>{
      const theta=-u*5.86-t*.78
      return [x+u*164*Math.cos(theta),y+u*164*Math.sin(theta)]
    }
    filament(c,arm,0,night,'#ffe5ba',1.23)
    flare(c,x,y,44,'#ffe6a2')
  })
  c.restore()
}
