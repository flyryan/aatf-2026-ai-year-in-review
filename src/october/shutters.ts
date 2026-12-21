import {type C,TAU,ease,pulse,paint,spot,tint,oval,windowed} from '../overture/paint.ts'
import {glass} from './cupola.ts'
import {alpha,edge,rand,star} from '../september/stage.ts'
import {polygon} from './studio.ts'

// The two moving edges of the quasi-Riemann strip close by one eighth
// each. Both lines follow the same inward travel. No plotted point ever
// leaves the centreline. All coordinates use the observatory painting.
export const span=428
export const gold='#fff7be',mint='#87f6ec'
export {glass}
const start=22.99,stop=26.49
export const closed=(t:number)=>ease(start,stop,t)
export const bound=(t:number)=>span*(.5-.125*closed(t))
export const lights=Array.from({length:31},(_,i)=>({
  x:glass.x,y:88+i*18.91+7*Math.cos(i*29),
  size:2.11+7.4*rand(39*i)**3
}))
export function contact(distance:number){
  return glass.ry*Math.sqrt(1-(distance/glass.rx)**2)
}

const brass=['#342025','#cd8c45','#ffeba0','#a26a32','#3d2620']

// A pair of carriages runs on the original brass lip. Their glass
// filaments stay taut as the chord of the circular opening lengthens.
function carriage(c:C,b:number,end:number,t:number){
  c.save()
  c.translate(b,end)
  const angle=Math.atan2(b*glass.ry/glass.rx,end*glass.rx/glass.ry)
  c.rotate(-angle)
  const lit=pulse(t,stop,.27)
  alpha(c,.27+.55*lit,()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,-8,57,51,'#ffd396','#db661100')
  })
  paint(c,'M-19 1L-16 -10L-9 -14H9L16 -10L19 1Z',tint(c,-19,0,20,0,...brass),2,'#271815')
  edge(c,[-18,-4],[18,-4],2,'#fbe398')
  c.rotate(angle)
  paint(c,'M-6 -7L-4 -27L0 -36L4 -27L6 -7Z',tint(c,-7,0,7,0,...brass),1.15,'#2b1b1b')
  oval(c,0,-12,6,6,tint(c,-6,-10,6,-15,...brass),0,1.5,'#2b1b1b')
  oval(c,0,-12,3.26,3.26,'#155850')
  edge(c,[-1.3,-13.18],[1,-12],1.64,mint)
  c.restore()
}

function curtain(c:C,b:number,t:number){
  const end=contact(b),lit=pulse(t,stop,.32)
  const gap=span*.5-b
  alpha(c,closed(t),()=>{
    c.fillStyle=tint(c,b,0,span*.5,0,'#00aebb44','#69cdd523','#061b2800')
    c.fillRect(b,-338,gap,676)
    edge(c,[span*.5,-235],[span*.5,235],1.41,'#95eded8c')
    for(let i=-8;i<=8;i++){
      const y=i*27,hi=i%4===0
      edge(c,[b,y],[span*.5,y],hi?1.61:.8,hi?'#96ece6ec':'#93eae86b')
      edge(c,[span*.5,y-4],[span*.5,y+4],1.09,'#9edbdd99')
    }
    alpha(c,ease(.27,.89,closed(t)),()=>{
      for(const y of [-108,0,108]){
        const x=b+.52*gap-5
        polygon(c,[[x,y],[x+9,y-7],[x+9,y+7]],'#cdf9f1')
      }
    })
  })
  c.save()
  c.globalCompositeOperation='screen'
  spot(c,b,0,123,357,'#23f3eb96','#008acc4a','#08abc900')
  c.fillStyle=tint(c,b-122,0,b+2,0,'#1babff00','#2ebde315','#6cf2f675')
  c.fillRect(b-122,-333,123,666)
  const g=tint(c,0,-313,0,313,'#74ffee00','#3be0fb','#b4fff8','#2beeb7','#a3fbff00')
  for(let i=0;i<49;i++){
    const p=i/49,s=rand(i*91),x=b-69*p*p
    const bend=p*(16+15*Math.sin(s*7+t*1.17))
    const ribbon=new Path2D()
    ribbon.moveTo(x,-328)
    ribbon.bezierCurveTo(x-bend,-183,x+bend,161,x+.37*bend,322)
    alpha(c,(1-.93*p)*(.146+.062*Math.sin(t*2+32*p)),()=>{
      paint(c,ribbon,null,.91+3.17*s,g)
    })
  }
  edge(c,[b,-end],[b,end],1.9+lit*2.41,mint)
  spot(c,b,0,6+4*lit,168+76*lit,'#dfffffea','#8cfff400')
  // Light echoes travel along the shutter. Only short parallel strokes
  // here, reserving the star shapes for the centreline.
  for(let j=0;j<9;j++){
    const x=b-3.1*j
    const y=348*Math.sin(.83*t+2.79*j)
    alpha(c,.31+.26*lit,()=>spot(c,x,y,2.3,89,'#a8fff9','#94faff00'))
  }
  c.restore()
  for(const vertical of [-1,1]){
    c.save();c.scale(1,vertical)
    carriage(c,b,end,t)
    c.restore()
  }
}

function guide(c:C,t:number){
  const reach=ease(21.913,22.656,t)
  const h=glass.ry*reach
  const lit=pulse(t,stop+.035,.354)
  c.save()
  c.globalCompositeOperation='screen'
  spot(c,0,0,166,1.15*h,'#ffd56e4b','#ffd98200')
  spot(c,0,0,35+21*lit,h+3,'#ffd581ae','#c4770600')
  edge(c,[0,-h],[0,h],1.82+lit*1.61,gold)
  for(const side of [-1,1]){
    const q=side*h*.983
    alpha(c,1-ease(.57,1,reach),()=>star(c,0,q,17))
  }
  c.restore()
  for(const [i,dot] of lights.entries()){
    const y=dot.y-glass.y
    const reveal=ease(Math.abs(y)-12,Math.abs(y)+13,h)
    const shimmer=.26+.59*pulse(t,22.303+dot.y*.00183,.368)+.15*Math.sin(2*t+i)
    const r=dot.size*(.97+.62*lit)
    alpha(c,reveal,()=>{
      oval(c,dot.x-glass.x,y,.412*r,.412*r,gold)
      star(c,dot.x-glass.x,y,r*shimmer)
    })
  }
  const rise=ease(25.338,28.689,t)
  star(c,0,108-268*rise,7+22.73*lit)
  alpha(c,lit*.49,()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,108-268*rise,228,9,'#fdcb86','#f6971200')
  })
}

export function sky(c:C,t:number,end:number){
  const on=windowed(t,22.04,22.97,end-.87,end)
  const axis=windowed(t,21.936,22.413,end-.763,end)
  if(on+axis<.002)return
  c.save();c.translate(glass.x,glass.y)
  c.beginPath();c.ellipse(0,0,glass.rx,glass.ry,0,0,TAU);c.clip()
  const b=bound(t)
  alpha(c,on,()=>{
    c.fillStyle=tint(c,-b,0,b,0,'#21988840','#0079b225','#0a8e903b')
    c.fillRect(-b,-338,2*b,676)
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      curtain(c,b,t)
      c.restore()
    }
  })
  alpha(c,axis,()=>guide(c,t))
  c.restore()
}
