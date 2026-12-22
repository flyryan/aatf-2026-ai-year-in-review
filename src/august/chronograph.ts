import {type C,type Point,type,oval,spot,ease,mix,paint,pulse,tint} from '../overture/paint.ts'
import {cues,watch} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,edge,flare,lens,mint,plate,view,zoom} from './stage.ts'

const hub:Point=[713,281]
const {first,next,rate,start,again}=cues.chip
const finish=start+first/rate,secondFinish=again+next/rate
const arcStart=-Math.PI*1.25,arcLength=Math.PI*1.5
const polar=(r:number,u:number):Point=>[r*Math.cos(arcStart+arcLength*u),r*Math.sin(arcStart+arcLength*u)]

function macro(w:number,h:number,t:number){
  const land=ease(70.08,72.18,t),move=ease(73.68,75.46,t),exit=ease(76.12,77.92,t)
  const f=view(w,h,...hub,774,396,.691,.515,.633)
  return zoom(f,...hub,.636+.468*land+.102*move+1.94*exit,-w*.42*exit,h*.165*exit)
}
export const die=(w:number,h:number,t:number)=>at(macro(w,h,t),...hub)
export const pinOut=(w:number,h:number,t:number)=>at(macro(w,h,t),889,253)

// A pulse travels from each pin, through a bend in the trace and into
// the die. The copper bends are registered to the painted circuit board.
const routes:Point[][]=[
  [[114,97],[195,97],[241,143],[434,143],[493,201],[548,201]],
  [[209,92],[243,92],[286,136],[441,136],[492,187],[548,187]],
  [[241,177],[428,177],[464,213],[548,213]],
  [[180,201],[425,201],[460,236],[548,236]],
  [[205,393],[422,393],[472,343],[548,343]],
  [[90,435],[161,435],[228,368],[419,368],[466,321],[548,321]],
  [[86,280],[349,280],[379,310],[407,310],[412,307],[548,307]],
  [[607,118],[607,88],[532,13]],
  [[643,118],[643,65],[578,0]],
  [[698,118],[698,87],[611,0]],
  [[755,118],[755,47],[708,0]],
  [[823,118],[823,72],[848,47],[848,0]],
  [[879,218],[951,218],[1000,169]],
  [[879,238],[956,238],[1000,194]],
  [[879,253],[963,253],[1000,216]],
  [[879,316],[963,316],[1000,353]],
  [[879,344],[944,344],[1000,400]],
  [[593,449],[593,493],[524,562]],
  [[642,449],[642,490],[570,562]],
  [[699,449],[699,506],[643,562]],
  [[756,449],[756,490],[828,562]],
  [[797,449],[797,490],[869,562]]
]
const circuits=routes.map((points,i)=>{
  const p=new Path2D()
  const nodes=i<7?points:points.slice().reverse()
  let distance=0
  for(const [j,[x,y]] of nodes.entries()){
    if(j)distance+=Math.hypot(x-nodes[j-1][0],y-nodes[j-1][1])
    p.lineTo(x,y)
  }
  return {p,distance,pin:nodes.at(-1)!,delay:(i*5%11)*.038}
})

function light(c:C,t:number){
  for(const [startAt,end,color] of [[start,finish,amber],[again,secondFinish,mint]] as const){
    const u=ease(startAt-.48,end,t)
    if(!u||t>end+.89)continue
    c.save();c.globalCompositeOperation='screen'
    for(const {p,distance,pin,delay} of circuits){
      const center=mix(-.4,1.38,u)-.73*delay
      if(center>-.25&&center<1.23){
        c.setLineDash([distance*.345,distance*2])
        c.lineDashOffset=(.26-center)*distance
        paint(c,p,null,6,color+'29');paint(c,p,null,1.26,color+'bb')
        c.setLineDash([])
      }
      flare(c,...pin,15.3,color,.69*pulse(center,.96,.176)+.25*pulse(t,end,.263))
    }
    spot(c,...hub,197,191,color+'2e',color+'00')
    c.restore()
  }
}

function face(c:C,t:number){
  const {elapsed,progress,second,rewind,done}=watch(t)
  c.save();c.translate(...hub)
  const color=second?mint:amber,scale=1-ease(76.21,77.05,t)
  box(c,-91,-91,182,182,9,tint(c,0,-91,0,91,'#152b33','#0e1b24','#0a111b'))
  c.globalAlpha*=scale
  for(let i=0;i<=60;i++){
    const u=i/60
    edge(c,polar(i%5?78:74,u),polar(82,u),i%5?.84:1.64,u<progress?color:'#62777b')
  }
  const dial=(p:number,r:number,ink:string,width:number)=>{
    c.beginPath();c.arc(0,0,r,arcStart,arcStart+arcLength*p)
    c.lineWidth=width;c.lineCap='round';c.strokeStyle=ink;c.stroke()
  }
  dial(1,68,'#374957',3.8)
  if(second)dial(1,73,'#ffcd724a',1.37)
  dial(progress,68,color+'44',9.2);dial(progress,68,color,3.8)
  const point=polar(68,progress)
  oval(c,...point,3.85,3.85,cream)
  flare(c,...point,done?15.4:10,color,.86)
  type(c,second?'Jalapeño':'GB300',0,-16,19,color,'700 Gotham','center',113)
  type(c,elapsed.toFixed(2)+'s',0,19,32,cream,'600 Jet','center',122)
  if(second){
    edge(c,[-47,34],[47,34],.83,'#accfd661')
    // Clear both ends of the arc and its outermost ticks.
    type(c,'GB300   5.99s',0,77,14.3,amber,'600 Jet','center',135)
  }else if(rewind>0){
    alpha(c,Math.sin(rewind*Math.PI),()=>paint(c,'M-3 32L-16 40L-3 48Z M10 32L-3 40L10 48Z',amber))
  }
  alpha(c,pulse(t,second?secondFinish:finish,.163),()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,3,87,68,color+'42',color+'00')
  })
  c.restore()
}
export const chip:Shot=(c,w,h,t,a,low)=>{
  const f=macro(w,h,t)
  c.save();lens(c,f);plate(c,f,a.chronograph)
  if(!low)light(c,t)
  face(c,t)
  c.restore()
}
