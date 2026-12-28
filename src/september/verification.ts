import modules from './imports.json' with {type:'json'}
import {type C,ease,type as text,spot,oval,TAU,windowed,pulse} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {star} from './entrance.ts'

// Each row contains distance from the root, maximum prerequisite depth,
// and the IDs of its local imports. The two fronts show the structure of
// the project. They don't claim to reproduce its wall-clock execution.
export const files=modules.length
const points=modules.map(([distance,rank,...links],i)=>{
  const first=modules.findIndex(m=>m[0]===distance)
  const count=modules.filter(m=>m[0]===distance).length
  const u=(i-first+.5)/count
  const wave=Math.sqrt((i+.5)/modules.length)
  const r=i===0?0:.227+.767*Math.sqrt((first+count*(.13+.74*rand(i+178)))/files)
  const theta=TAU*u+.53*distance+.035*rand(i*12)
  const z=i===0?0:(rand(i+42)-.5)*1.1*(1-.45*wave)
  const start=46.38+.181*distance+.047*Math.min(7,distance)+.133*rand(i)*Math.min(1,distance)
  const check=49.324+Math.sqrt((rank+.89*rand(i+44))/67)*2.78
  return {links,r,theta,z,start,check,lustre:rand(i+883),i,x:0,y:0,opacity:0,near:0}
})
const edgeCount=points.reduce((n,p)=>n+p.links.length,0)
export const edges=edgeCount
export const schedule=points.map(p=>p.check)

export function verification(c:C,t:number,x:number,y:number,r:number,printed:number,angle:number){
  const gather=ease(46.39,47.33,t)
  if(!gather)return
  const flatten=ease(50.94,55.15,t)
  const yaw=.186*(t-51)*(1-flatten),pitch=.471*(1-flatten)
  const sa=Math.sin(pitch),ca=Math.cos(pitch)
  const size=r*(.46+.54*gather)
  let visible=0
  for(const p of points){
    const u=ease(p.start,p.start+.573,t)
    const a=p.theta+yaw-.83*(1-u)
    const d=p.r*(1+.018*Math.sin(t*1.82+p.i)*(1-flatten))
    const X=Math.cos(a)*d,Y=Math.sin(a)*d,Z=p.z*(1-flatten)
    const depth=Z*ca+Y*sa
    const lens=1/(1+.314*depth)
    p.near=sat(.5-depth*.84)
    p.x=X*u*lens*size;p.y=(Y*ca-Z*sa)*u*lens*size
    p.opacity=u
    if(u>=.81)visible++
  }
  c.save()
  c.translate(x,y);c.rotate(angle)
  c.globalAlpha*=gather
  const strength=c.globalAlpha
  const outside=1-printed
  c.save()
  c.globalCompositeOperation='screen';c.globalAlpha*=outside
  spot(c,0,0,size*1.31,size*1.28,'#144b589e','#0450634e','#247d9b00')
  c.restore()
  // Gold as files open. Blue-green on the return to the root.
  for(let pass=0;pass<3;pass++){
    if(printed&&pass!==2)continue
    // The bright lines of a file that has just been checked go out in four steps.
    const leaving=pass===1?Array.from({length:4},()=>new Path2D()):[]
    c.beginPath()
    for(const p of points){
      if(p.opacity<.08)continue
      for(const j of p.links){
        const q=points[j]
        if(q.opacity<.08)continue
        if(pass===2&&t<p.check)continue
        if(pass===1&&t<q.check)continue
        const dx=q.x-p.x,dy=q.y-p.y
        const reach=pass===1?ease(q.check,q.check+.15,t):1
        const since=pass===1?(t-p.check-.02)/.04:0
        if(since>=4)continue
        const path=since>0?leaving[Math.floor(since)]:c
        const midX=(p.x+q.x)*.5,midY=(p.y+q.y)*.5
        const bend=.06+.086*p.lustre
        if(pass===1){
          path.moveTo(q.x,q.y)
          path.quadraticCurveTo(midX+dy*bend*reach,midY-dx*bend*reach,q.x-dx*reach,q.y-dy*reach)
        }else{
          c.moveTo(p.x,p.y)
          c.quadraticCurveTo(midX+dy*bend,midY-dx*bend,q.x,q.y)
        }
      }
    }
    c.globalAlpha=strength*(printed?.443:pass===1?.56:pass===2?.215:.193)
    c.strokeStyle=printed>.55?(pass===2?'#154458':'#815a22'):(pass===1?'#fffada':pass===2?'#69e5e3':'#f5af53')
    c.lineWidth=Math.max(.47,size*(printed?.00437:pass===1?.004:.00234))
    c.stroke()
    for(const [i,path] of leaving.entries()){c.globalAlpha=strength*.56*(.8-.2*i);c.stroke(path)}
  }
  for(const p of points){
    if(p.opacity<=0||!p.i)continue
    const flash=Math.max(pulse(t,p.start+.414,.18),pulse(t,p.check,.106))
    const checked=t>p.check
    const width=Math.max(.7,size*(.0036+.0037*p.lustre+.00274*flash))*(1+.46*printed)
    const alpha=strength*p.opacity
    c.globalAlpha=alpha*(.4+.33*p.lustre+.27*p.near)
    const ink=(printed>.51)?(p.lustre>.802?'#a07437':'#0c3b4e'):(checked?'#93eee2':'#ffe0a1')
    if((flash>.3||p.lustre>.86)&&outside>.005){
      c.globalAlpha=alpha*outside*(.22+.25*flash)
      oval(c,p.x,p.y,width*2.61,width*2.61,checked?'#57edd3':'#ff994a')
      c.globalAlpha=alpha
    }
    oval(c,p.x,p.y,width,width,ink)
    if(flash>.46&&p.lustre>.69)star(c,p.x,p.y,width*3.01*flash,.13)
  }
  c.globalAlpha=strength
  const checking=ease(51.862,52.28,t)
  const k=size
  c.save()
  c.globalAlpha*=outside*ease(47.06,47.36,t)
  spot(c,0,0,k*.603,k*.525,'#051b29','#041a26f5','#07172300')
  c.restore()
  if(checking<1){
    c.save()
    c.globalAlpha*=windowed(t,47.14,47.72,51.82,52.13)
    text(c,String(visible),0,.005*k,k*.226,'#fff0c9','900 Gotham','center')
    text(c,visible===1?'Lean file':'Lean files',0,k*.135,k*.083,'#ffe2a7','700 Gotham','center')
    c.restore()
  }
  if(checking>0){
    c.save()
    c.globalAlpha*=checking
    const ink=printed>.5?'#164f4e':'#a0ffdd'
    oval(c,0,0,k*.194,k*.194,printed>.5?'#fff4d3':'#0a353f',0,k*.009,ink)
    c.lineWidth=.037*k;c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink
    c.beginPath()
    c.moveTo(-.088*k,-.001*k)
    if(checking<=.33)c.lineTo((-.088+.058*checking/.33)*k,.063*k*checking/.33)
    else{
      c.lineTo(-.03*k,.063*k)
      c.lineTo((-.03+.131*(checking-.33)/.67)*k,(.063-.137*(checking-.33)/.67)*k)
    }
    c.stroke()
    c.restore()
  }
  c.globalAlpha=strength*outside
  star(c,0,0,k*(.078*pulse(t,52.046,.097)),t*.17)
  c.restore()
}
