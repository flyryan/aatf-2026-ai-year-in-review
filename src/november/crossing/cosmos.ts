import {type C,TAU,ease,mix,oval,paint,pulse,sheet,spot,tint} from '../../overture/paint.ts'
import {fract} from '../../stage/math.ts'
import {universe} from '../../riemann/space.ts'
import {view} from '../../riemann/light.ts'
import {focus,dissolve,halo,rand,shine,track} from './stage.ts'
import {throughGlass} from './filing.ts'
import {lensOfGlass} from './mill.ts'
import {hit} from './timing.ts'
import type {Shot} from '../art.ts'
import {emptied} from '../../overture/kept.ts'

// One orbiting volume fills the star field inside the fractured pane.
// The discontinuity is deliberate. There is no pinprick of shadow in the
// gas phase and no gradual growth from zero at the change of phase.
export function stateOfGas(w:number,h:number,t:number){
  const f=focus(w,h)
  const [x0,y0]=throughGlass(w,h,t)
  const enter=ease(72.67,73.87,t)
  const leave=ease(79.49,80.37,t)
  const lens=lensOfGlass(w,h,t)
  const x=mix(mix(x0,f.x,enter),lens.x,leave)
  const y=mix(mix(y0,f.y,enter),lens.y,leave)
  const dist=track(t,[[72.62,.096],[74.25,.181,.021],[76.33,.226,.016],[77.1,.201],[78.5,.225,.034],[80.37,.302,.012]])
  const r=mix(f.span*dist,lens.r,leave)
  const heat=ease(73.2,hit.collapse,t)
  const dark=t>=hit.collapse
  const pitch=mix(.184,.975,ease(78.17,80.54,t))
  const roll=track(t,[[72.58,.016,-.1],[76.5,-.28,-.058],[77.92,-.318],[80.41,-.077,.16]])
  return {x,y,r,heat,dark,pitch,roll}
}
type Gas=ReturnType<typeof stateOfGas>

// Six octaves of seeded value noise make soft cloudlets with frayed edges.
// Use their density for opacity so the hotter knots shine through the veil.
function brushes(){
  const n=96
  const noise=new Float32Array(n*n)
  for(let m=3;m<=n;m*=2){
    const field=Array.from({length:(m+1)**2},(_,i)=>rand(m*583+13*i))
    for(let i=0;i<noise.length;i++){
      const x=(i%n)*m/n,y=Math.floor(i/n)*m/n
      const k=Math.floor(x)+(m+1)*Math.floor(y)
      const u=ease(0,1,fract(x)),v=ease(0,1,fract(y))
      noise[i]+=(mix(mix(field[k],field[k+1],u),mix(field[k+m+1],field[k+m+2],u),v)-.46)/m**.54
    }
  }
  for(let i=0;i<noise.length;i++){
    const r=Math.hypot(i%n-48,Math.floor(i/n)-48)/48
    noise[i]=Math.max(0,noise[i]+.47)*(1-ease(0,1,r))**1.64*188
  }
  return [[233,71,25],[255,162,57],[255,243,182],[102,165,244]].map(colour=>{
    const s=sheet(n,n),image=s.createImageData(n,n)
    for(let i=0;i<noise.length;i++){
      for(let k=0;k<3;k++)image.data[i*4+k]=colour[k]
      image.data[i*4+3]=noise[i]
    }
    s.putImageData(image,0,0)
    return s.canvas
  })
}

let steam:HTMLCanvasElement[]|undefined
emptied(()=>{steam=undefined})
function cloud(c:C,i:number,x:number,y:number,r:number,ry:number,angle:number,j=i,blend=0){
  steam??=brushes()
  c.save()
  c.translate(x,y);c.rotate(angle)
  const a=c.globalAlpha
  if(blend<1){
    c.globalAlpha=a*(1-blend)
    c.drawImage(steam[i],-r,-ry,2*r,2*ry)
  }
  if(blend>0){
    c.globalAlpha=a*blend
    c.drawImage(steam[j],-r,-ry,2*r,2*ry)
  }
  c.restore()
}
const gas=Array.from({length:767},(_,i)=>{
  const h=2*rand(i*71)-1,r=.13+2.07*rand(i*613)**.58
  return {a:TAU*rand(311*i),r,y:h*r,side:r*Math.sqrt(1-h*h),u:rand(49*i),v:rand(37*i)}
})

function heating(c:C,t:number,s:Gas){
  const heat=s.heat,time=t-hit.collapse
  const spin=.56*time+.12*time*time+heat*1.7+1.2*ease(-.83,0,time)
  const squeeze=1-.22*heat-.49*ease(-.18,0,time)
  const rise=ease(-3.72,-2.38,time)
  const k=Math.cos(.67+spin*.29),j=Math.sin(.67+spin*.29)
  c.save()
  c.globalCompositeOperation='screen'
  dissolve(c,.39+.47*heat,()=>{
    spot(c,0,0,286,286,'#ffad73dc','#d9575148','#b8493a13','#fc502700')
    spot(c,0,0,138+116*heat,138+116*heat,'#fff3b6de','#ff973988','#f2572000')
  })
  // Advect each point around an inclined axis, then project the far and
  // near arcs independently. The nearer material subtends a larger angle.
  for(let i=0;i<gas.length;i++){
    const {a,r,y,side,u,v}=gas[i]
    const az=a+spin/(.63+r)+.124*Math.sin(s.roll*7+u*12)
    const x=Math.cos(az)*side
    const q=Math.sin(az)*side
    const z=q*j+y*k
    const magnification=6.1/(6.1-z*squeeze)
    const scale=100*squeeze*magnification
    const px=x*scale,py=(q*k-y*j)*scale
    const radius=(.32+.64*v)*scale*(.78+.25*Math.sin(az*2+u))
    const bri=.21+.21*u+.39*heat
    // Each parcel changes colour on its own thermal clock. Only the
    // formation of the shadow should affect the whole image at once.
    const outer=r>1.65&&u>.78
    const base=v<.48?1:0
    const cold=outer?3:base,hot=outer?base:2
    const blend=outer?ease(.55+.17*v,.81+.18*v,heat):ease(r-.077,r+.077,.87+heat*.43)
    const colour=blend<.5?cold:hot
    if(i<382){
      c.globalAlpha=bri*(.62+.38*rise)
      cloud(c,cold,px,py,radius*1.25,radius*.68,az*1.38+u*4,hot,blend)
    }
    if(i>=155){
      c.globalAlpha=.44+.44*u
      const d=(.28+1.11*v**3)*magnification
      c.fillStyle=colour===3?'#93dbf4':colour===0?'#ff9349':'#fff4b9'
      c.fillRect(px,py,d,d)
      if(i%7===0){
        c.globalAlpha=.36+.4*v
        halo(c,px,py,6*d,6*d,colour===3?'cyan':'gold')
      }
    }
  }
  c.globalAlpha=.74*heat
  halo(c,-10,3,134,123,'white')
  halo(c,0,0,248,18+33*heat)
  c.restore()
}

const strands=Array.from({length:681},(_,i)=>{
  const u=rand(i*751),r=109+245*u*u
  const a=TAU*rand(i*89),rate=(.71+rand(i*15)*.26)*(123/r)**1.5
  return {r,a,rate,speed:rand(i*11),length:rand(i*157)**2,width:.44+3*rand(97*i)**4}
})
// Project the near side across the face. On the far side turn the paths
// up around the shadow, bending the inner arcs furthest. A faint second
// image appears on the lower limb. This is a visual model of the result.
function filament(c:C,t:number,s:Gas,front:boolean,secondary=false){
  const age=t-hit.collapse
  const n=secondary?220:strands.length
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<n;i++){
    const q=strands[i]
    const r=q.r
    const a=fract(q.a/TAU+age*q.rate*.375)*TAU
    const visible=front?a<Math.PI:a>=Math.PI
    if(!visible)continue
    const v=front?a:a-Math.PI
    const len=Math.min(Math.sin(v)*1.18,.028+.46*q.length)
    if(len<.006)continue
    const inner=(r-109)/245
    const projected=secondary?102+inner*71:front?s.pitch*r:mix(109+(r-109)*.336,r,s.pitch)
    const yScale=secondary?-1:1
    const power=Math.min(1,.33+.7*(1-Math.cos(a))*.5+.17*q.speed)
    const light=power*(1-inner)**1.74
    if(light<.021)continue
    const primary=q.speed<.34?'#f56729':q.speed<.6?'#ffb343':q.speed<.95?'#ffedab':'#fff7df'
    const path=new Path2D()
    for(let j=0;j<=8;j++){
      const b=a+len*(j/8-.5)
      const ripple=.011*Math.sin(b*6+r*.18+t*.78)+.008*Math.sin(b*13+r*.16-age*.67)
      const x=Math.cos(b)*r*(1+ripple)
      const y=Math.sin(b)*projected*yScale*(1+ripple)
      path.lineTo(x,y)
    }
    c.globalAlpha=light*(secondary?.33:.63)
    paint(c,path,null,q.width,primary)
    if(i%4===0){
      // In front of the black, in three widths: it fades out there and shows no hard round ends.
      const widths=front?[5,10,15]:[10]
      c.globalAlpha=light*(secondary?.033:.074)/widths.length
      for(const k of widths)paint(c,path,null,q.width*k,primary)
    }
  }
  c.restore()
}

function limb(c:C,t:number,s:Gas){
  c.save()
  c.globalCompositeOperation='screen'
  const age=t-hit.collapse
  const shock=pulse(age,.084,.172)
  // Luminous gas in a broad accretion band. A fixed cold side and a hot
  // side keep their illumination as the viewpoint arcs towards the pole.
  for(let j=1;j<=287;j++){
    const q=rand(j*28)
    const r=108+q*q*171
    const b=TAU*fract(rand(j*17)+age*.24*(109/r)**1.52)
    const y=b>Math.PI?mix(109+(r-109)*.337,r,s.pitch):s.pitch*r
    const x=Math.cos(b)*r
    const power=.58-.47*q
    c.globalAlpha=power*(.74+.26*Math.sin(age+j))
    const d=(35+54*q)*(.53+rand(j*241))
    cloud(c,j%4===0?2:1,x,Math.sin(b)*y,d,.39*d,Math.atan2(y*Math.cos(b),-r*Math.sin(b)),0,ease(26,84,x))
  }
  const color=tint(c,-117,-31,121,23,'#fff8d9','#ffd47e','#fe8a3a','#fc4b23')
  for(const [width,alpha] of [[93,.045],[49,.105],[23,.184],[11,.49],[4,.86],[1.7,1]]){
    c.globalAlpha=alpha
    oval(c,0,0,103,103,'transparent',0,width,color)
  }
  c.globalAlpha=.41+.51*shock
  halo(c,-102,-9,78,55)
  halo(c,-108,-4,231,4.16+4*shock,'white')
  c.restore()
}

function eventHorizon(c:C,t:number,s:Gas){
  const age=t-hit.collapse
  const shock=pulse(age,.07,.154)
  c.save()
  const glow=c.createRadialGradient(0,0,82,0,0,338)
  glow.addColorStop(0,'#ffb95ece')
  glow.addColorStop(.14,'#f9853fa0')
  glow.addColorStop(.47,'#b6342336')
  glow.addColorStop(1,'#db301500')
  c.globalCompositeOperation='screen'
  c.fillStyle=glow;c.fillRect(-339,-339,678,678)
  if(shock>.01)dissolve(c,.66*shock,()=>halo(c,0,0,382,314))
  c.restore()
  limb(c,t,s)
  filament(c,t,s,false)
  filament(c,t,s,false,true)
  const dark=c.createRadialGradient(12,4,18,2,0,103)
  dark.addColorStop(0,'#02020a');dark.addColorStop(.79,'#03030b')
  dark.addColorStop(.91,'#080511');dark.addColorStop(1,'#35131a')
  oval(c,0,0,100,100,dark,0,1.31,'#ffdda5')
  // The nearer half passes in front of the shadow. Keep the upper limb
  // unobscured so the sudden black centre always reads at phone scale.
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=1;i<96;i++){
    const r=115+rand(i*382)**2*79
    const a=Math.PI*fract(rand(i*43)+age*.639*(115/r)**1.5)
    const x=r*Math.cos(a),y=s.pitch*r*Math.sin(a)
    // At the two tangencies the same stream is already lit by the
    // outer band. Fade this foreground sample there before recycling it.
    c.globalAlpha=.38*ease(0,.19,Math.sin(a))
    cloud(c,i%4===0?2:1,x,y,44,13,Math.atan2(s.pitch*Math.cos(a),-Math.sin(a)))
  }
  c.restore()
  filament(c,t,s,true)
  shine(c,-104,2,39,.17+.31*shock)
}
export const cosmos:Shot=(c,w,h,t,a)=>{
  const v=view(w,h)
  const s=stateOfGas(w,h,t)
  c.save()
  c.scale(v.q,v.q)
  universe(c,a,v,s.x/v.q,s.y/v.q,t,(t-73)*.084,s.roll*.74)
  c.restore()
  c.fillStyle='#040a17a1'
  c.fillRect(0,0,w,h)
  c.save();c.translate(s.x,s.y)
  c.rotate(s.roll)
  c.scale(s.r/100,s.r/100)
  if(s.dark)eventHorizon(c,t,s)
  else heating(c,t,s)
  c.restore()
}
