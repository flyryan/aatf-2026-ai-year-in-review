import {type C,type Point,oval,ease,spot,type,pulse,TAU} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {rand} from '../stage/math.ts'
import {carriageWindow} from '../july/passenger.ts'
import {watchFlight} from './traveller.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,cubic,flare,lens,plate,portrait,view,zoom} from './stage.ts'

export function camera(w:number,h:number,t:number){
  const rise=ease(5.04,7.7,t),dive=ease(10.92,12.88,t)
  // An upright picture has little room beside the storm. Leave it on the left,
  // where the forecast goes.
  const f=view(w,h,portrait(w,h)?596:625,274,962,555,.615,.493,.589)
  return zoom(f,630,266,1+.41*(1-rise)+.043*ease(7.8,11.13,t)+1.9*dive,0,(rise-1)*h*.25)
}
export const eye=(w:number,h:number,t:number)=>at(camera(w,h,t),630,266)
let plane:Glider|undefined
export function prepareOrbit(){
  plane??=new Glider(0,[
    [.69,1030,205,934],[1.33,827,121,635],[1.94,706,117,639],
    [2.57,580,148,1050],[3.2,450,119,1110],[3.88,268,58,915],[4.46,-67,13,712]
  ],62)
}

// All the wind traces follow the same tilted elliptical cloud deck.
// Inner parcels sweep around the eye more quickly than the outer bands.
function storm(c:C,t:number,cloud:HTMLImageElement,low:boolean){
  c.save();c.translate(630,266);c.rotate(-.204);c.scale(1,.467)
  spot(c,2,37,286,246,'#081e39ac','#0a2a4863','#10263500')
  c.save();c.rotate(.46-.123*t)
  c.drawImage(source(cloud),-280,-280,560,560)
  c.restore()
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<=136;i++){
    const r=28+rand(i*711)*197
    const a=rand(i)*TAU-t*(.19+63/r)
    const width=.08+.32*rand(i*94)
    c.lineWidth=.7+rand(i*109)*1.16
    c.globalAlpha=.09+.19*rand(i*142)
    c.strokeStyle=i%3?'#fcfaf4':'#ffebc4'
    c.beginPath()
    for(let j=0;j<=9;j++){
      const v=a+j/9*width,d=r+width*j*2.4
      c.lineTo(d*Math.cos(v),d*Math.sin(v))
    }
    c.stroke()
  }
  c.restore();c.restore()
  forecast(c,t,low)
}

// The forecast leads from today's eye over open sea, ahead of the storm. Two
// days are what the older models managed. The third is the news.
export const route=(u:number):Point=>cubic([630,266],[570,306],[500,362],[424,398],u)
export const start=cues.days[0]-1.14
const away=[11.1,11.6] as const
function forecast(c:C,t:number,low:boolean){
  const p=low?1:Math.min(1,Math.max(0,(t-start)/3.42))
  if(!p)return
  alpha(c,low?1:1-ease(...away,t),()=>{
    c.lineCap='round'
    const line=(from:number,to:number,width:number,color:string)=>{
      if(to<=from)return
      c.beginPath()
      for(let i=0;i<=30;i++)c.lineTo(...route(from+(to-from)*i/30))
      c.lineWidth=width+3.4;c.strokeStyle='#0a283cd8';c.stroke()
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    line(0,Math.min(p,2/3),2.65,cream)
    line(2/3,p,4.2,amber)
    if(!low)flare(c,...route(p),26,cream,.93*(1-ease(cues.days[2],cues.days[2]+.4,t)))
    for(let i=0;i<=3;i++){
      const at=i?cues.days[i-1]:start,shown=low?1:ease(at-.05,at+.22,t)
      if(!shown)continue
      const [x,y]=route(i/3),news=i===3
      oval(c,x,y,news?8.5:5.6,news?8.5:5.6,news?amber:cream,0,2,'#122636')
      if(i&&!low)flare(c,x,y,news?92:49,amber,pulse(t,at+.04,news?.3:.177))
      alpha(c,shown,()=>{
        // The names stand on the side away from the headline's shade.
        const [wide,tall,size]=news?[104,42,24]:[74,31,17.4]
        const left=x+(news?14:10),top=y+8
        box(c,left,top,wide,tall,6,news?amber:'#061727eb',1.2,news?'#122636':'#ffdb9eea')
        type(c,i?'Day '+i:'Today',left+wide/2,top+tall/2+.36*size,size,news?'#0d2233':cream,news?'900 Gotham':'700 Gotham','center')
      })
    }
  })
}

export const orbit:Shot=(c,w,h,t,a,low)=>{
  const f=camera(w,h,t)
  c.save();lens(c,f);plate(c,f,a.earth)
  const sun=.47+.22*Math.cos(t*.88)
  alpha(c,sun,()=>{
    c.globalCompositeOperation='screen'
    spot(c,470,182,139,101,'#fff5ceab','#ffae633c','#ffce5b00')
    spot(c,470,182,204,4,'#fff9e336','#e68f1e00')
  })
  storm(c,t,a.cyclone,low)
  if(!low){
    prepareOrbit()
    const p=plane!.pose(t-5.25)
    if(p)drawGlider(c,p)
  }
  c.restore()
}

// Rising through the clouds masks the change of altitude while the
// passenger and the window remain continuous on the near plane. As the
// camera dives into the eye, they pass out of the picture on the right.
export const gone=11.62
export function rider(c:C,w:number,h:number,t:number,a:HTMLImageElement,low:boolean){
  c.save()
  const s=portrait(w,h)?1-.26*ease(.02,2.52,t):1
  const size=Math.min(w*(portrait(w,h)?.796:.401),h*.716)
  const pass=low?0:ease(gone-.9,gone,t)**1.4*1.3*size*s
  c.translate(w*(1-s)+pass,h*(1-s));c.scale(s,s)
  carriageWindow(c,w,h,80+t,low,a,1,s,watchFlight(t,low))
  c.restore()
}
