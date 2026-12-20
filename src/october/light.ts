import {type C,TAU,ease,pulse,windowed,paint,sheet,spot,oval} from '../overture/paint.ts'
import {type Camera,point} from './cupola.ts'
import {type Paper,manuscript} from './catalogue.ts'
import {type Pose} from './manuscripts.ts'
import {alpha,star,rand} from '../september/stage.ts'

// One sweep takes two beats to read across all three figures. The arc
// catches the top of each page a fraction before the bottom.
export const ignition=(p:Paper)=>17.8+.8*(p.slot.x+3.42)/6.84+.019*(3.59-p.slot.y)
let haze:HTMLCanvasElement|undefined
export function glow(){
  if(haze)return haze
  const c=sheet(112,112)
  spot(c,56,56,56,56,'#fff6a7','#ffc14f65','#f478231c','#ed450a00')
  haze=c.canvas
  return haze
}

// Follow a scattering of actual sheets through space. Earlier positions
// are projected with the current lens so the trails never swim over the
// architecture when the camera banks under the skylight.
function stream(c:C,cam:Camera,t:number,leaves:Pose[]){
  const rise=windowed(t,19.107,19.72,20.83,21.41)
  const rush=windowed(t,15.719,16.246,16.78,17.52)
  if(rise+rush<.002)return
  const paths=[new Path2D(),new Path2D(),new Path2D()]
  for(const {p,at,leaf} of leaves){
    if(p.hero||rand(p.seed*17)<.816||leaf.alpha<.13)continue
    const tail=rise>0?.121:.054
    if(t-tail<p.release)continue
    const start=manuscript(p,t-tail),mid=manuscript(p,t-tail*.5)
    const a=cam.project(start.x,start.y,start.z)
    const b=cam.project(mid.x,mid.y,mid.z)
    if(a.depth<.8||b.depth<.8)continue
    const path=paths[p.j%3]
    path.moveTo(...point(a));path.quadraticCurveTo(...point(b),...point(at))
  }
  const k=cam.k/920
  alpha(c,rise+.71*rush,()=>{
    for(const [i,path] of paths.entries()){
      paint(c,path,null,(4+i)*k,'#ff9a290f')
      paint(c,path,null,(.98+i*.12)*k,i===0&&t>19.107?'#a7f7fb52':'#ffcf6576')
    }
  })
}

// Backlight the actual illuminated leaves. A cached falloff lets even a
// phone show the glow breaking along the edges of individual pages.
export function backlight(c:C,cam:Camera,t:number,leaves:Pose[]){
  if(t<15.36)return
  const {cx,cy,k}=cam
  c.save()
  c.globalCompositeOperation='lighter'
  const blink=pulse(t,16.208,.154)
  const hold=windowed(t,17.019,17.722,19.034,19.96)
  const dawn=pulse(t,20.282,.405)
  const {x,y}=cam.project(-.41,3.029,1.411)
  alpha(c,.69*blink+.32*pulse(t,16.217,.368),()=>{
    spot(c,x,y,k*.75,k*.525,'#fff2ab','#f4b3508d','#fb530000')
    spot(c,x,y,k*.47,k*.052,'#ffee92','#ef98383f','#ea741f00')
  })
  alpha(c,.124*hold+.361*dawn,()=>{
    spot(c,cx,cy,k*.743,k*.452,'#fff8c4','#f1b4487c','#ed6f0600')
  })
  const lamp=glow()
  for(const m of leaves){
    const {p,at,radius:r,leaf}=m
    if(leaf.alpha<.039)continue
    const sweep=hold>.001?pulse(t,ignition(p),.139):0
    const rising=p.hero?pulse(t,21.229,.44):.61*pulse(leaf.y,12.78,1.27)*ease(19.67,20.41,t)
    const a=.021*hold+.096*sweep+.18*rising
    if(a<.001)continue
    const spread=r*(2.18+1.54*sweep)
    c.globalAlpha=a*leaf.alpha
    c.drawImage(lamp,at.x-spread,at.y-spread,spread*2,spread*2)
  }
  c.globalAlpha=1
  stream(c,cam,t,leaves)
  c.restore()
}

export function afterglow(c:C,cam:Camera,t:number){
  const {k}=cam
  c.save()
  c.globalCompositeOperation='lighter'
  if(t>15.77&&t<17.61){
    const {x,y}=cam.project(-.41,3.029,1.411)
    const shock=pulse(t,16.202,.088)+.23*pulse(t,16.273,.237)
    const outward=ease(16.106,17.12,t)
    const ring=k*(.025+1.161*(1-(1-outward)**1.77))
    const wave=windowed(t,16.106,16.288,16.334,16.88)
    alpha(c,.77*shock,()=>{
      spot(c,x,y,.468*k,.169*k,'#fff6c3','#ffb24840','#ff660000')
      spot(c,x,y,.53*k,.014*k,'#fffde4','#ffca6186','#ff9c3600')
      star(c,x,y,k*(.021+.032*shock),cam.bank)
    })
    alpha(c,wave,()=>{
      const g=c.createRadialGradient(x,y,0,x,y,ring*1.07)
      g.addColorStop(0,'#ffe59600')
      g.addColorStop(.81,'#ffe59600')
      g.addColorStop(.927,'#ffc25b26')
      g.addColorStop(.938,'#fffabd52')
      g.addColorStop(1,'#8051f500')
      oval(c,x,y,ring*1.07,ring*1.07,g)
      const sparks=new Path2D()
      for(let i=0;i<181;i++){
        const a=i*TAU/181+rand(i)*.04
        const r=ring*(.52+.779*rand(i*78))
        const u=r*Math.cos(a),v=r*Math.sin(a)
        sparks.moveTo(x+u,y+v)
        const tail=.701+.297*rand(i*67)
        sparks.lineTo(x+u*tail,y+v*tail)
      }
      paint(c,sparks,null,.001*k,'#ffcf7972')
    })
  }
  if(t>17.43&&t<19.24){
    const crest=windowed(t,17.547,17.954,18.541,18.915)
    const lx=(t-18.2)*8.55
    const {x,y}=cam.project(lx,3.59,0)
    alpha(c,.317*crest,()=>{
      spot(c,x,y,k*.129,k*.54,'#ffc65995','#ffc06431','#ffbc4500')
    })
    // Flecks of foil carried away by the first light.
    for(let i=0;i<84;i++){
      const ax=6.78*(rand(19*i)-.5)
      const age=(t-18.2-ax/8.55)/.618
      if(age<0||age>1)continue
      const direction=i%2?1:-1
      const p=cam.project(ax+.45*age*Math.cos(i*23),3.59+direction*(1.51+age*(.52+rand(i)*1.28)),-.83*age)
      const r=k*(.00054+.00218*rand(i+78))
      c.globalAlpha=.87*Math.sin(age*Math.PI)
      oval(c,...point(p),r,r,'#fff9ca')
      if(i%9===3)star(c,...point(p),r*3.41)
    }
  }
  c.restore()
}
