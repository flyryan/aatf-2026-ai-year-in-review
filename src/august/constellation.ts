import {type C,type Point,ease,oval,paint,spot,pulse,type,windowed} from '../overture/paint.ts'
import {railway} from './causeway.ts'
import {sketch,stars} from './triangles.ts'
import {model,atRest} from '../march/windmill.ts'
import {flight} from '../july/flock.ts'
import type {AugustArt} from './art.ts'
import {type Frame,type Shot,alpha,amber,at,cream,edge,flare,lens,plate,portrait,view,xy,zoom} from './stage.ts'

export function viaduct(w:number,h:number,t:number){
  const rise=ease(-.35,5.97,t),up=ease(4.41,7.32,t)
  // Start further left, where the train comes onto the bridge, and go with it.
  const follow=75*(1-ease(-1.6,.64,t))
  const f=view(w,h,560-follow,221,1073,604,.596,.384,.542)
  return zoom(f,527-follow,168,.938+.135*rise+.783*up,0,h*(rise*.094+up*.217))
}
export const vanishing=(w:number,h:number,t:number)=>at(viaduct(w,h,t),527,168)

const gold='#ffbc4a',ice='#69f1ff'
function thread(c:C,a:Point,b:Point,blue:boolean){
  // The blue lines have a fine broken core. They can be followed
  // independently of color, including at a crossing between stars.
  const color=blue?ice:gold
  edge(c,a,b,6.6,'#051b2cd1')
  edge(c,a,b,11,color+'20')
  edge(c,a,b,6,color+'57')
  edge(c,a,b,3.55,color)
  if(blue)c.setLineDash([4.7,5.3])
  edge(c,a,b,1.55,blue?'#104369':'#fff3b7')
  if(blue)c.setLineDash([])
}

function puzzle(c:C,w:number,h:number,t:number,low:boolean){
  const phone=portrait(w,h),rise=ease(.8,5.66,t)
  const size=phone?Math.min(w*.353,h*.185):Math.min(w*.14,h*.23)
  const x=w*(phone?.5:.626),y=h*((phone?.449:.28)+.023*(rise-.5))
  const em=phone?Math.min(.042*w,.025*h):Math.min(w*.021,h*.035)
  const {enter,spark,strokes,fills,change}=sketch(t,low)
  const power=low?1:windowed(t,.71,1.12,5.31,5.86)
  alpha(c,power,()=>{
    spot(c,x,y,size*1.62,size*.87,'#041935ef','#082445ba','#08254000')
    const baseline=h*(phone?.313:.105)
    alpha(c,low?1:windowed(t,.93,1.35,5.13,5.54),()=>{
      type(c,'Two-color example  ·  '+(change<.5?5:6)+' stars',x,baseline-em*1.19,em*.79,amber,'600 Jet','center')
      const result=(s:string)=>type(c,s+' single-color triangles',x,baseline,em*.95,cream,'700 Gotham','center',w*(phone?.89:.38))
      alpha(c,1-ease(0,.5,change),()=>result('No'))
      alpha(c,ease(.5,1,change),()=>result('At least two'))
    })
    c.translate(x,y)
    const scale=size/150*(.976+.055*rise)
    c.scale(scale,scale)
    c.lineCap='round'
    const hits=stars.map(()=>0)
    for(const {from,to,at,length,gold} of strokes){
      if(!length)break
      const a=stars[from],b=stars[to],tip=xy(a,b,length)
      alpha(c,1-.74*fills[0].light,()=>thread(c,a,tip,!gold))
      hits[to]=low?0:Math.max(hits[to],pulse(t,at+.018,.126))
      if(length<1)flare(c,...tip,21,cream,.96)
    }
    for(const {corners,gold,light} of fills){
      alpha(c,light,()=>{
        const p=new Path2D()
        for(const v of corners)p.lineTo(...stars[v])
        paint(c,p,gold?'#ffad29aa':'#0abacc8c')
        corners.forEach((v,i)=>thread(c,stars[v],stars[corners[(i+1)%3]],!gold))
      })
    }
    stars.forEach(([x,y],i)=>alpha(c,i===5?enter:1,()=>{
      const beat=hits[i]+(i<5?spark*.68:0)
      spot(c,x,y,23,23,'#fff5dcbe','#ffdd885c','#ffc98000')
      oval(c,x,y,5.4,5.4,'#fff4dc',0,1.6,'#8b5328')
      flare(c,x,y,19+beat*23,cream,.91)
    }))
  })
}

// July ends inside this landscape. Its marble holds the same bridge, train
// and flight of paper, on the same clock.
export function coast(c:C,f:Frame,t:number,a:Pick<AugustArt,'causeway'|'plaster'>){
  plate(c,f,a.causeway)
  model(c,a.plaster,372,302,.34,atRest-1.47*(t+3.65))
  alpha(c,.43,()=>{
    c.globalCompositeOperation='screen'
    spot(c,589,219,135,111,'#ffeaab','#fddb7281','#ffab6300')
    spot(c,589,219,282,5,'#fff0bde2','#ffca8500')
  })
  railway(c,t)
  flight(c,80+t)
}

export const astra:Shot=(c,w,h,t,a,low)=>{
  const f=viaduct(w,h,t)
  c.save();lens(c,f);coast(c,f,t,a);c.restore()
  puzzle(c,w,h,t,low)
}
