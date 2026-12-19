import {type C,type Point,type Ink,TAU,oval,paint,spot,tint,ease,mix,pulse,stops} from '../overture/paint.ts'
import {alpha,flare,edge,rand,star,arc} from './stage.ts'
import {track,sweep,trials,type Projection} from './orbit.ts'

type Job={depth:number,run:()=>void}

function globe(c:C,q:Projection,r:number,gas:boolean,t:number){
  const {p:[x,y],k}=q
  const s=r*k
  c.save();c.translate(x,y);c.scale(s,s)
  const a=Math.atan2(-y,-x),u=Math.cos(a),v=Math.sin(a)
  spot(c,0,0,1.44,1.44,'#ffde7f88','#ffc66440','#ffc45800')
  const rim=c.createLinearGradient(-u,-v,u,v)
  stops(rim,['#312239','#593635','#f6c679','#fffad7'])
  const sphere=oval(c,0,0,1,1,gas?'#cf7641':'#197692',0,.085,rim)
  c.save();c.clip(sphere);c.rotate(gas?.264:-.342)
  if(gas){
    for(let i=-10;i<=10;i++){
      const y=i*.1,curve=.08*(1-y*y),offset=.5*i+t*.8
      const stripe=new Path2D()
      stripe.moveTo(-1,y)
      for(let j=-17;j<=17;j++){
        const x=j/17
        stripe.lineTo(x,y+curve*(2.3*(1-x*x)+.31*Math.sin(9*x+offset)+.14*Math.sin(21*x-offset)))
      }
      paint(c,stripe,null,.065+.065*rand(i),['#fce5bc','#d8864b','#9b4429','#e58f4e','#f6b368'][Math.abs(i)%5])
    }
    oval(c,.46*Math.sin(t*1.3),.35,.23,.081,'#8d3f2f',.05,.034,'#e3b66d')
  }else{
    for(let i=0;i<18;i++){
      const y=(rand(i*32-7)-.5)*1.76,lon=i*2.39+t*.73
      if(Math.cos(lon)<0)continue
      const x=Math.sin(lon)*Math.sqrt(1-y*y)
      c.save();c.translate(x,y);c.scale(Math.cos(lon)*.35,.33);c.rotate(13*rand(i))
      paint(c,'M-.86-.56L-.1-.47L.19-.9L.31-.51L.85-.27L.69.41L.13.52L-.28.86L-.47.18Z',i%3?'#60c8bc':'#f2cb8b')
      c.restore()
    }
    for(let i=0;i<9;i++){
      const x=Math.sin(3.1*i+t*.867),y=Math.sin(i*47)*.81
      oval(c,x,y,.24+rand(i)*.21,.033,'#fffbea96',-.07+x*.19)
    }
  }
  c.restore()
  const light=c.createRadialGradient(.65*u,.65*v,.05,.42*u,.42*v,1.45)
  stops(light,['#fff9c67a','#ffdc6b21','#561c2800','#17234989','#061329db','#241c2ef3'])
  oval(c,0,0,1,1,light)
  paint(c,arc(0,0,.97,.97,a-1.11,a+1.13),null,.044,'#fff8c8')
  spot(c,.78*u,.78*v,.44,.44,'#fff7b98c','#ffda7500')
  c.restore()
}

function sun(c:C,t:number){
  const swell=pulse(t,182.14,.27)+.55*pulse(t,184,.23)+.69*pulse(t,186.5,.22)+pulse(t,188.38,.41)
  c.save()
  const s=1+.095*swell+.026*Math.sin(t*3.1)
  c.scale(s,s)
  c.save();c.globalCompositeOperation='lighter'
  spot(c,0,0,64,64,'#ffdb69cf','#ffab3c68','#ff8b221f','#ff982500')
  spot(c,0,0,134,134,'#f2a13979','#f8842b24','#ff8c2200')
  for(let i=0;i<53;i++){
    c.rotate(TAU/53)
    const u=1.35*rand(47*i)+.31*Math.sin(i*13+t*3)
    paint(c,'M-1 10L0 '+(18+13*u)+'L1 10Z','#ffbb4786')
  }
  c.restore()
  oval(c,0,0,16,16,stops(c.createRadialGradient(-2,-3,1,0,0,16),
    ['#fffef1','#fffad0','#fff6a8','#ffce5d','#ffab3f']),0,1.11,'#fff2af')
  for(let i=0;i<16;i++){
    const start=rand(41*i)*TAU+(t-181)*(i%2?-.41:.32)
    paint(c,arc(0,0,16.81+rand(i)*3,17,start,start+.42),null,.57,'#ffefb09d')
  }
  flare(c,0,0,56,'#ffe49a',.35+.42*swell)
  c.restore()
}

// Sort small pieces of the tracks in camera depth along with the planets.
// This is important where either planet passes behind a different ring.
export function orrery(c:C,t:number){
  const parts:Job[]=[]
  const queue=(depth:number,run:()=>void)=>parts.push({depth,run})
  const age=t-181.67
  const rise=ease(181.51,183.4,t),opening=ease(180.69,182.5,t)
  const tilt=mix(.28,1,rise)+.057*Math.sin(age*.72)
  const yaw=-.23+.368*Math.sin(age*.252)
  const brass=tint(c,-114,-48,111,48,'#f2ae43','#ffefb9','#ab5929','#e89a44','#ffe9a1','#b7602e','#ffe592')
  const gilded=tint(c,123,-40,-115,79,'#c09252','#ffefd3','#ffe3a3','#c77d4c','#fff197')
  function line(a:Point,b:Point,width:number,color:Ink){edge(c,a,b,width,color)}
  function orbit(radius:number,roll:number,pitch:number,id:number){
    const open=ease(181.51+radius*.002,182.67+radius*.006,t)
    if(open<=.001)return
    const r=radius*(.12+.88*open)
    const sample=track(roll+age*.033,pitch*tilt,yaw)
    const count=id===2?128:100,scale=id===2?1.78:id>2?.55:1.28
    const cut=id<2?sweep(id,t):0
    const zero=-.255
    const point=(phase:number,q=r)=>sample(q,phase+zero)
    const width=scale*open
    for(let j=0;j<count;j++){
      const a=j/count,b=(j+1)/count
      const p=point(a),q=point(b),depth=(p.depth+q.depth)/2
      queue(depth,()=>{
        const size=width*(p.k+q.k)*.5
        line(p.p,q.p,size*2.83,'#562d21')
        line(p.p,q.p,size*2.21,brass)
        line(p.p,q.p,size*.82,gilded)
        if(id===2||id<2&&j%5===0){
          const step=id===2?j%8?2.7:6.68:j%10?2.19:3.85
          const inner=point(a,r-step)
          line(p.p,inner.p,size*.71,brass)
        }
        // Each illuminated portion begins at the same mark. The raised
        // collet leaves that origin visible after the planets move.
        if(id<2&&j===0){
          const [x,y]=p.p
          oval(c,x,y,3.6*open,3.6*open,id?'#ffbc46':'#55ded4',0,.8,'#56341f')
          oval(c,x-.64,y-.64,1.41*open,1.41*open,'#fff9d7')
        }
        if(a<cut){
          const end=cut>=b?q:point(cut)
          line(p.p,end.p,size*6.2,id?'#ffc22942':'#62fff350')
          line(p.p,end.p,size*3.12,id?'#ffb729':'#30e6d9')
          line(p.p,end.p,size*1.62,id?'#fff5a2':'#b8fff4')
        }
      })
    }
    if(id<2){
      const p=point(cut),dest=trials[id].stop
      const k=ease(181.87+id*1.84,182.28+id*2.3,t)
      if(k>0)queue(p.depth+.25,()=>{
        globe(c,p,(id?14:10.2)*k,!!id,t)
        star(c,p.p[0]-p.k*5,p.p[1]-p.k*6,10*pulse(t,dest,.24),.13)
      })
    }else{
      for(let i=0;i<(id===2?8:3);i++){
        const p=point(i/(id===2?8:3)+(id===2?.02*age:.13*age))
        const r=(id===2?(i%2?2.14:3.8):2.35)*p.k*open
        queue(p.depth+.9,()=>{
          const [x,y]=p.p
          oval(c,x,y,r,r,tint(c,x-r*.6,y-r,x+r*.55,y+r,'#fffacd','#f7af42','#8d4625'),0,.53,'#5e3523')
          star(c,x-r*.36,y-r*.68,r*.66+r*1.7*pulse(t,183.3+.44*i,.151))
        })
      }
    }
  }
  c.save()
  c.lineCap='round'
  c.rotate(-.105*opening-.271*ease(186.91,191.91,t))
  orbit(68,-.194,.751,0)
  orbit(109,-.194,.751,1)
  orbit(139,-.23,.903,2)
  orbit(99,.945,.917,3)
  orbit(117,-.947,1.335,4)
  queue(0,()=>sun(c,t))
  parts.sort((a,b)=>a.depth-b.depth)
  for(const part of parts)part.run()
  c.restore()
}
