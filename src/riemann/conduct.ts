import {type C,type Point,TAU,ease,mix,windowed,pulse} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {type Vec} from './origami.ts'
import {type Flight,type Place,pitch,lightsAt,primelights,road,avenues,branch} from './causeway.ts'
import {silhouette,rate,slide,along,terraceEdge,climb,ignition,energy,highCrossings,overpass} from './viaduct.ts'
import {type View,dissolve,sparkle,halo,line} from './light.ts'

// The gold and vermilion lights follow two engraved grooves, leaving
// the numeral in the middle legible even on the instant of contact.
const splits=avenues.map(a=>({a,path:branch(a)}))
const courses=highCrossings.map(s=>({s,path:overpass(s)}))

export const parting=104.422
// The ray leaving the glass becomes the travelling light on the bridge.
export function passThrough(c:C,v:View,t:number,g:Flight,draw:()=>void){
  if(t<=parting)return
  if(t>=105.84){draw();return}
  const {w,h}=v
  const edge=ease(104.26,105.819,t)
  const reached=ease(104.84,105.62,t)
  const source=g.world(road(energy(t),0,.32))
  const x=mix(w*.5,source.x,reached),y=mix(h*.5,source.y,reached)
  const horizon=Math.hypot(w,h)
  const r=horizon*(.0071+.728*edge**2.39)*ease(parting,104.731,t)
  const aperture=new Path2D()
  const ray=(a:number)=>r*(1+(.085*Math.cos(8*a)+.013*Math.cos(16*a))*(1-reached))
  for(let i=0;i<168;i++){
    const a=TAU*i/168
    const d=ray(a)
    const u=x+Math.cos(a)*d,z=y+Math.sin(a)*d
    if(!i)aperture.moveTo(u,z);else aperture.lineTo(u,z)
  }
  aperture.closePath()
  c.save()
  c.clip(aperture)
  draw()
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  const mask=windowed(t,parting,104.68,105.48,105.83)
  dissolve(c,mask,()=>{
    const glow=c.createRadialGradient(x,y,0,x,y,r*1.61)
    glow.addColorStop(0,'#ffbe4600');glow.addColorStop(.346,'#fff8c01b')
    glow.addColorStop(.552,'#ffe790b1');glow.addColorStop(.621,'#fffbdfff')
    glow.addColorStop(.66,'#ffb114a1');glow.addColorStop(1,'#ffb93200')
    c.fillStyle=glow;c.fillRect(0,0,w,h)
    c.strokeStyle='#fff8c7';c.lineWidth=4+.048*r;c.stroke(aperture)
    for(let i=0;i<132;i++){
      const angle=i*2.39996+.19*t
      const d=ray(angle)*(1.043+.434*rand(i*378))
      const q=ray(angle)*(.94+.129*rand(i*96))
      line(c,[x+Math.cos(angle)*q,y+Math.sin(angle)*q],[x+Math.cos(angle)*d,y+Math.sin(angle)*d],.73+r*.0072*rand(i),'#ffedbb9c')
    }
  })
  dissolve(c,windowed(t,parting,104.67,104.92,105.629),()=>{
    halo(c,x,y,w*.778,h*.303)
    halo(c,x,y,r*1.1,r*1.1,'white')
    halo(c,x,y,.208*w,.303*h,'white')
    sparkle(c,x,y,.183*h)
  })
  c.restore()
}

export function channel(s:number,side:number):Vec{
  const w=ease(-3.18,2.61,s)*(1-ease(81.5,88.91,s))
  return road(s,side*(.066+w*1.977),.105+w*.22)
}
function striker(c:C,g:Flight,v:View,t:number){
  if(t>114.6)return
  const s=energy(t)
  const headScale=windowed(t,104.57,105.25,111.17,112.28)
  const r=1.51
  for(const sign of [-1,1]){
    const gold=sign===1
    const pos=(u:number)=>channel(u,sign)
    const f=g.world(pos(s))
    const k=g.f/f.z
    dissolve(c,headScale,()=>{
      let last:Point=[f.x,f.y]
      for(let i=1;i<=42;i++){
        const size=1-i/42
        const d=1-size
        const pt=g.pixel(pos(s-r*d*5.3))
        line(c,last,pt,k*.09*size+.38,gold?'#ffe186e2':'#ffaf87d2')
        if(i%4===1)halo(c,...pt,k*.69*size,k*.69*size,gold?'gold':'rose')
        last=pt
      }
      halo(c,f.x,f.y,1.68*k,1.68*k,gold?'gold':'rose')
      halo(c,f.x,f.y,.25*k,1.04*k,'white')
      sparkle(c,f.x,f.y,k*.231,-.126)
    })
  }
  for(const n of primelights){
    const t0=t-lightsAt(n)
    if(t0<-.072||t0>3.57)continue
    for(const sign of [-1,1]){
      const base=n*pitch,p=g.world(channel(base,sign)),k=g.f/p.z
      if(p.z<1||p.x<-2*k||p.x>v.w+2*k)continue
      const attack=pulse(t0,.031,.109)
      const lift=1-ease(.123,.89,t0)
      if(attack>.002)dissolve(c,attack,()=>{
        const center=g.pixel(road(base,0,.22))
        dissolve(c,.37,()=>halo(c,...center,k*2.63,k*2.34))
        halo(c,p.x,p.y,k*.412,k*3.87,'white')
      })
      dissolve(c,.287*windowed(t0,.021,.24,1.44,3.38),()=>halo(c,p.x,p.y,k*.81,k*1.06))
      if(lift>0&&t0>=0){
        for(let i=0;i<14;i++){
          const seed=i*17+n*66+sign
          const h=t0*(2.68+rand(seed)*4.37)
          const q=g.world(road(base+h*(rand(326*seed)-.41),sign*(1.988+h*.64*rand(seed*6)),.33+h-3.52*t0*t0))
          const hot=lift*(.21+.71*Math.sin(t0*7.8+seed)**2)
          const l=k*(.023+.047*rand(seed*419))
          dissolve(c,hot,()=>{
            halo(c,q.x,q.y,l*4,l*4)
            sparkle(c,q.x,q.y,l*1.794,.16*t)
          })
        }
      }
    }
  }
}

function run(c:C,g:Flight,P:Place,from:number,to:number,s:number,tail:number,span:number,color:string,show:number,side=1){
  if(s<from||s>to+tail||show<=.001)return
  const get=(d:number)=>P(d*side,0,.213)
  const v=g.world(get(Math.min(to,s)))
  if(v.z<3)return
  const k=g.f/v.z
  const heat=1-ease(to,to+tail,s)
  const count=48
  c.save()
  const opacity=c.globalAlpha*show
  const inc=tail/count
  let last:Point|undefined
  for(let j=0;j<=count&&s-j*inc>=from;j++){
    const d=s-j*inc
    if(d>to)continue
    const q=g.world(get(d))
    const p:Point=[q.x,q.y],power=(1-j/count)**1.17
    const thick=span*g.f/q.z
    if(last){
      c.globalAlpha=opacity*power*.67
      line(c,last,p,Math.max(1.24,thick*.226),color==='rose'?'#ffa07b':'#ffd869')
      c.globalAlpha=opacity*power
      line(c,last,p,Math.max(.87,thick*.06),'#fffadf')
    }
    c.globalAlpha=opacity*power*.7
    halo(c,...p,thick*1.34,thick*1.36,color)
    last=p
  }
  c.globalAlpha=opacity*heat
  halo(c,v.x,v.y,span*k*2.768,span*k*2.768,color)
  halo(c,v.x,v.y,span*k*6.04,span*k*.492,'white')
  sparkle(c,v.x,v.y,span*k*.883,.113)
  c.restore()
}
function column(c:C,g:Flight,p:Vec,t:number,seed:number,big=false){
  if(t<0||t>4.35)return
  const height=tip(p,big)[1]
  const base=g.world([p[0],p[1]+2,p[2]])
  const position=(s:number,angle:number,r:number)=>g.world([p[0]+Math.sin(angle)*r,p[1]+(height-p[1])*s,p[2]+Math.cos(angle)*r])
  const z=base.z
  if(z<.01)return
  const pulseIn=windowed(t,0,.082,.31,1.79)
  const k=g.f/z
  dissolve(c,pulseIn,()=>{
    halo(c,base.x,base.y,k*27,k*27)
    halo(c,base.x,base.y,k*39,k*.29,'white')
  })
  for(let j=0;j<3;j++){
    let last:Point|undefined
    for(let i=0;i<37;i++){
      const d=t/climb-i*.0121
      if(d>1||d<0)continue
      const a=d*7.68+j*TAU/3+seed*.241
      const r=(big?22.6:14.9)*(1-d**3)
      const q=position(d,a,r)
      const f=k*ease(0,.223,d)*(1-i/37)*(1-ease(.878,1,d))
      const p:Point=[q.x,q.y]
      if(last)line(c,p,last,Math.max(.21,f*.28),'#ffdc8b')
      last=p
      if(i%2===0)halo(c,...p,2.34*f,2.34*f)
    }
  }
  const crest=position(1,0,0)
  const cut=windowed(t,climb-.197,climb,1,3.86)
  dissolve(c,cut,()=>{
    halo(c,crest.x,crest.y,k*22,k*23)
    halo(c,crest.x,crest.y,k*54,k*2.27,'white')
    sparkle(c,crest.x,crest.y,k*5.38,.096*t)
    for(let i=0;i<23;i++){
      const y=t-.838-rand(i*38)*.229
      if(y<0)continue
      const q=position(.954+(y*.56-y*y*.421)*(.62+rand(i*14)),i*2.39,Math.sqrt(y)*(9+rand(i*433)*19.59))
      const size=k*(.216+.633*rand(seed+i*18))*Math.max(0,1-y*.68)
      halo(c,q.x,q.y,4.72*size,4.72*size)
      sparkle(c,q.x,q.y,size*1.31)
    }
  })
}

function chorus(c:C,g:Flight,t:number){
  if(t<110.97||t>126.14)return
  const s=energy(t)
  run(c,g,road,80.4,447,s,24,1.609,'gold',ease(111.093,111.393,t)*(1-ease(117.64,118.95,t)*.52))
  for(const {a,path} of splits){
    const s=(t-ignition(a.at))*rate(a)
    run(c,g,path,1,a.touch,s,Math.min(a.touch*.51,29),2.42,a.side===1?'rose':'gold',1)
    column(c,g,path(a.len),t-a.arrival,a.at)
  }
  for(const {s,path} of courses){
    // The through-line stops under each arch. A point of light rises to
    // the upper deck, then divides to meet the two towers on that level.
    const p=along(s,t),rise=t-slide(s,0)
    if(rise>-.729&&rise<.365){
      const [x,y,z]=road(s)
      const h=ease(-.729,0,rise)
      const pos=g.world([x,y+24*h,z])
      const k=g.f/pos.z
      const intensity=windowed(rise,-.729,-.574,.041,.365)
      dissolve(c,intensity,()=>{
        for(let i=1;i<=16;i++){
          const q=g.world([x,y+24*ease(-.729,0,rise-i*.0127),z])
          dissolve(c,(1-i/16)*.41,()=>halo(c,q.x,q.y,k*1.22,k*1.87))
        }
        halo(c,pos.x,pos.y,k*6.71,k*6.95)
        sparkle(c,pos.x,pos.y,k*1.941,t*.3)
      })
    }
    for(const side of [-1,1]){
      run(c,g,path,0,terraceEdge,p,53,3.92,'gold',.78,side)
      column(c,g,path(225*side),t-slide(s,terraceEdge),s*side,true)
    }
  }
  dissolve(c,windowed(t,122.87,123.49,123.67,124.31),()=>{
    const p=g.world(road(182,0,5.09))
    halo(c,p.x,p.y,204,122)
    halo(c,p.x,p.y,26,509)
    halo(c,p.x,p.y,352,19)
    sparkle(c,p.x,p.y,49)
  })
}
export function illumination(c:C,v:View,t:number,g:Flight){
  c.save()
  c.globalCompositeOperation='screen'
  c.lineCap='round'
  striker(c,g,v,t)
  chorus(c,g,t)
  gather(c,g,t)
  c.restore()
}

// Each district sends back the same light. The little spiral in each
// arc is retained in world space while the crane drops through it.
export const impact=123.75
export const source=road(182,0,5.09)
export function tip(p:Vec,big:boolean):Vec{
  const h=silhouette(p[0],p[2],p[1]+(big?46:13),big?19.1:11.75,!big)
  return [p[0],h.tip,p[2]]
}
export const responders=[
  ...splits.map(({a,path})=>({point:tip(path(a.len),false),lit:a.arrival+climb})),
  ...courses.flatMap(({path,s})=>[-1,1].map(side=>({
    point:tip(path(225*side),true),lit:slide(s,terraceEdge)+climb
  })))
].map(({point,lit},j)=>{
  const start=j<6 ? 119.94+j*.278 : lit+.082+.086*(j%2)
  return {point,lit,start}
})
function gather(c:C,g:Flight,t:number){
  if(t<118||t>=126)return
  const focus=g.world(source)
  const glow=windowed(t,121.87,123.67,123.78,124.95)
  for(let j=0;j<responders.length;j++){
    const {point:p,lit,start}=responders[j],v=g.world(p)
    if(v.z<2||t<lit)continue
    const speed=impact-start
    const a=(t-start)/speed
    const light=windowed(t,Math.max(lit,start-.36),start+.19,impact-.13,impact+.497)
    const rise=15+rand(j*6)*34
    const longitude=p[0]<0?-1:1
    const sample=(u:number,h=0)=>{
      const d=Math.max(0,u),f=(d*.71+.29*d**3)
      const height=4*f*(1-f)
      const z=g.world([
        mix(p[0],source[0],f)-longitude*height*(13-6*h),
        mix(p[1],source[1],f)+height*(rise+5.8*h),
        mix(p[2],source[2],f)+height*(11-7*h)
      ])
      return [z.x,z.y] as Point
    }
    dissolve(c,light,()=>{
      halo(c,v.x,v.y,22,22)
      sparkle(c,v.x,v.y,12,.28)
    })
    if(a<=0||a>1.093)continue
    const side=j%2
    const distance=sat(a)
    const [x,y]=sample(distance)
    const color=side?'gold':'rose'
    dissolve(c,windowed(a,0,.22,.89,1.07),()=>{
      let last=sample(0)
      for(let i=1;i<=47;i++){
        const u=i/47
        const h=sample(distance*u)
        line(c,last,h,u*2.31+.31,side?'#ffd89182':'#ffb9939a')
        line(c,last,h,.397+.81*u,'#fff4eab8')
        if(i%2)halo(c,...h,20*u**5,20*u**5,color)
        last=h
      }
      halo(c,x,y,43,43,color)
      halo(c,x,y,5,13,'white')
      sparkle(c,x,y,12.6,.18*t)
      for(let i=0;i<25;i++){
        const r=rand(j*2+i*546)
        const w=distance*(.14+.864*r)
        const v=sample(w,(rand(123*i+j*77)-.5)*2)
        const b=.21+1.45*rand(i*67+j)
        halo(c,...v,b*4.54,b*4.54,color)
        if(i%3===0)sparkle(c,...v,b*2.82,t)
      }
    })
  }
  dissolve(c,glow,()=>{
    halo(c,focus.x,focus.y,147,147)
    halo(c,focus.x,focus.y,551,24)
    halo(c,focus.x,focus.y,23,316)
  })
  const dt=t-impact
  if(dt<-.29)return
  const amplitude=pulse(dt,.074,.24)
  dissolve(c,amplitude,()=>{
    halo(c,focus.x,focus.y,714,617)
    halo(c,focus.x,focus.y,344,344,'white')
    halo(c,focus.x,focus.y,38,600,'white')
    sparkle(c,focus.x,focus.y,147,.1)
  })
  if(dt<0||dt>1.326)return
  const k=g.f/focus.z
  c.save()
  const opacity=c.globalAlpha
  for(let i=0;i<232;i++){
    const d=rand(i*151)*2-1,angle=i*2.39996
    const f=dt*(.8+.58*rand(i*94)),e=(1-(1-sat(f))**2.44)*(62+rand(i*261)*97)
    const q=.18+rand(i*688)*.932
    const z=g.world([source[0]+Math.sin(angle)*e,source[1]+e*.346*d+f*6,source[2]-Math.cos(angle)*e])
    if(z.z<14)continue
    const life=1-ease(.28,1,f)
    c.globalAlpha=opacity*life
    const span=q*k*life
    const l=1-.159*life
    if(t<124.5)line(c,[mix(focus.x,z.x,l),mix(focus.y,z.y,l)],[z.x,z.y],q,'#ffe492b6')
    halo(c,z.x,z.y,span*1.272,span*1.282,i%6===0?'rose':'gold')
    if(i%3===0)sparkle(c,z.x,z.y,span*.66)
  }
  c.restore()
}
