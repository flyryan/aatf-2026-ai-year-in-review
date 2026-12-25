import {type C,TAU,ease,pulse,windowed,paint,sheet,spot,oval} from '../overture/paint.ts'
import {type Camera,point} from './cupola.ts'
import {type Paper,manuscript} from './catalogue.ts'
import {type Pose} from './manuscripts.ts'
import {alpha,star,rand} from '../september/stage.ts'
import {emptied} from '../overture/kept.ts'

// One sweep takes two beats to read across all three figures. The arc
// catches the top of each page a fraction before the bottom.
export const ignition=(p:Paper)=>39+1.48*(p.slot.x+3.42)/6.84+.021*(3.59-p.slot.y)
let haze:HTMLCanvasElement|undefined
emptied(()=>{haze=undefined})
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
  const rise=windowed(t,43.18,44.32,46.1,48.77)
  const rush=windowed(t,29.11,30.65,36.81,38.77)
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
      paint(c,path,null,(.98+i*.12)*k,i===0&&t>43?'#a7f7fb52':'#ffcf6576')
    }
  })
}

// Backlight the actual illuminated leaves. A cached falloff lets even a
// phone show the glow breaking along the edges of individual pages.
export function backlight(c:C,cam:Camera,t:number,leaves:Pose[]){
  if(t<27.94||t>49)return
  const {cx,cy,k}=cam
  c.save()
  c.globalCompositeOperation='lighter'
  const blink=pulse(t,31.04,.283)
  const hold=windowed(t,37.53,38.82,43.3,45.22)
  const dawn=pulse(t,45.34,.514)
  const {x,y}=cam.project(-.41,3.029,1.411)
  alpha(c,.69*blink+.32*pulse(t,31.045,.592),()=>{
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
    const rising=p.hero?pulse(t,30.73,.51):.61*pulse(leaf.y,12.78,1.27)*ease(28,30.41,t)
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
  if(t>38.6&&t<41.3){
    const {x,y}=cam.project(-.41,3.029,1.411)
    const shock=pulse(t,39.02,.117)+.23*pulse(t,39.14,.297)
    const outward=ease(38.93,40.45,t)
    const ring=k*(.025+1.161*(1-(1-outward)**1.77))
    const wave=windowed(t,38.93,39.1,39.451,40.52)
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
  if(t>38.6&&t<42.06){
    const crest=windowed(t,38.875,39.32,40.28,40.891)
    const lx=(t-39.74)*4.6216
    const {x,y}=cam.project(lx,3.59,0)
    alpha(c,.317*crest,()=>{
      spot(c,x,y,k*.129,k*.54,'#ffc65995','#ffc06431','#ffbc4500')
    })
    // Flecks of foil carried away by the first light.
    for(let i=0;i<84;i++){
      const ax=6.78*(rand(19*i)-.5)
      const age=(t-39.74-ax/4.6216)/.618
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
// Keep the light on the wave, even as the camera pulls back through
// it. Illuminated fibres shed by rotating leaves follow a shorter arc
// than the paper, so that they trail the foam rather than lead it.
export function surf(c:C,cam:Camera,t:number,leaves:Pose[]){
  const flood=windowed(t,28.2,30.68,36.73,38.91)
  if(flood<.001)return
  const k=cam.k
  c.save()
  const glowMap=glow()
  c.globalCompositeOperation='lighter'
  const arc=new Path2D(),dust=new Path2D()
  for(const {at,leaf,p,radius} of leaves){
    if(leaf.alpha<.052||radius<.0052*k)continue
    const r=Math.min(radius,k*.096),s=3.11*r
    const beam=pulse(t,p.release+.176,.418)+pulse(t,33.6+p.course*1.96,.57)
    if((p.seed%4===0||p.hero)&&beam>.05){
      c.globalAlpha=leaf.alpha*flood*.121*beam
      c.drawImage(glowMap,at.x-s,at.y-s,2*s,2*s)
    }
    const i=p.seed
    const a=3.52*t+p.spin
    const x=at.x+r*1.81*Math.sin(a),y=at.y-r*(.71+.92*Math.cos(a))
    const size=Math.min(2.72*k/1080,r*.059)
    const b=beam*(.4+rand(17*i))
    if(b>.21){
      arc.moveTo(x,y)
      arc.lineTo(x-.16*r*Math.cos(a),y-.13*r*Math.sin(a))
    }
    dust.moveTo(x+size,y);dust.arc(x,y,size,0,TAU)
    if((i%19)===7&&b>.51){
      c.globalAlpha=Math.min(1,b-.51)*flood
      star(c,x,y,r*.162,a)
    }
  }
  c.globalAlpha=flood
  paint(c,arc,null,k*.0013,'#ffdd9b7e')
  paint(c,dust,'#fff5bbb1')
  c.restore()
}

export function dawn(c:C,cam:Camera,t:number){
  const open=windowed(t,26.48,29.55,35.24,37.07)
  if(open===0)return
  const {w,h,k}=cam
  const top=cam.project(0,12.4,0)
  const origin=[top.x,Math.max(-.47*h,top.y)]
  const fan=pulse(t,31.14,1.437)
  c.save()
  c.globalCompositeOperation='screen'
  alpha(c,open*(.384+fan*.204),()=>{
    spot(c,origin[0],origin[1],k*.973,k*1.09,'#ffefbb','#65a8ca87','#08567c00')
    const [x,y]=origin
    const g=c.createRadialGradient(x,y,0,x,y,k*1.5)
    g.addColorStop(0,'#ffe1a877')
    g.addColorStop(.34,'#a7cfff2e')
    g.addColorStop(.68,'#a7bfff10')
    g.addColorStop(1,'#b0c7ff00')
    for(let i=0;i<38;i++){
      const a=TAU*rand(i+132)+.126*t
      c.save()
      c.translate(x,y);c.rotate(a)
      c.beginPath()
      c.moveTo(-k*.02,0);c.lineTo(-k*.08,k*1.64)
      c.lineTo(k*(.01+rand(i)*.14),k*1.64);c.lineTo(k*.03,0);c.closePath()
      c.restore()
      c.globalAlpha=open*.09*(1.6+Math.sin(.58*t+i))
      c.fillStyle=g;c.fill()
    }
  })
  c.restore()
}
