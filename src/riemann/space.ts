import {type C,TAU,mix,ease,cover,tint} from '../overture/paint.ts'
import {fract,rand} from '../stage/math.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import type {Art} from './art.ts'

const firmament=Array.from({length:957},(_,i)=>({
  a:TAU*rand(i*109),z:rand(i*9307),r:Math.sqrt(rand(i*171)),
  size:1.1+3.5*rand(i*79)**9,kind:i%5<2?'cyan':'white'
}))
// A real vanishing point. Move toward the constellation nearest the
// camera as the rest of the sky wheels slowly overhead.
export function universe(c:C,art:Art,v:View,cx:number,cy:number,t:number,flight:number,bank:number){
  const {w,h}=v
  c.save();c.translate(w*.5,h*.5);c.rotate(bank*.28)
  const r=Math.min(w,h)
  const a=Math.abs(Math.sin(bank*.28)),b=Math.abs(Math.cos(bank*.28))
  const width=(w*b+h*a)*1.24,height=(h*b+w*a)*1.22
  c.translate(-width*.5+(cx-w*.5)*.19,-height*.5+(cy-h*.5)*.17)
  cover(c,art.sidereal,width,height,.54+.09*Math.sin(t*.14),.44+.087*Math.cos(t*.1))
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  const sky=c.globalAlpha
  for(const [i,s] of firmament.entries()){
    const z=fract(s.z-flight),d=r*.88/(z+.29)*s.r,f=s.a+bank
    const x=cx+Math.cos(f)*d,y=cy+Math.sin(f)*d
    if(x<-12||x>w+12||y<-12||y>h+12)continue
    const fade=ease(0,.082,z)*(1-ease(.86,.99,z))
    const amp=fade*(.67+.33*Math.cos(2.8*t+s.z*11+i))
    const power=(1.16-.5*z)*s.size
    c.globalAlpha=.82*amp*sky
    if(s.size<1.68){
      c.fillStyle=i%3===0?'#ffffda':'#97d1ff'
      c.fillRect(x,y,power,power)
    }else{
      halo(c,x,y,power*3,power*3,s.kind)
      sparkle(c,x,y,power*1.54,bank)
    }
  }
  c.restore()
}

const bokeh=Array.from({length:387},(_,i)=>({
  radius:rand(i*81)**.86,spiral:rand(i*3)*TAU,seed:rand(i*2611),
  power:rand(i*93)**3,side:rand(i*61),color:i%11===0?'rose':i%6===0?'cyan':'gold'
}))
export function sparks(c:C,x:number,y:number,r:number,t:number,bank:number,velocity:number,opacity:number){
  if(opacity<.003)return
  c.save()
  c.translate(x,y)
  c.globalCompositeOperation='screen'
  for(const [i,s] of bokeh.entries()){
    const phi=s.spiral+bank+s.seed*2.1+velocity*t/(1+s.radius*.51)
    const a=.52+s.radius*.93+.036*Math.sin(s.side*13+t*.64)
    const z=.82+.39*Math.cos(phi*2+s.seed*5)
    const d=r*a*z
    const u=Math.cos(phi)*d,v=Math.sin(phi)*d
    const m=(.68+4.46*s.power)*(.69+.31*Math.cos(s.side*27+t*3.8))
    c.globalAlpha=opacity*(.38+.61*s.side)
    halo(c,u,v,3.8*m,3.8*m,s.color)
    if(i%3===0)sparkle(c,u,v,1.94*m,.23*t,'#fff7c9')
  }
  c.restore()
}

// A fan of luminous strings. Each has a bright core, a translucent
// envelope and a head that propagates from the centre out to the lens.
// The iris and the sun at the far end of the journey share this motif.
const threads=Array.from({length:109},(_,i)=>({
  a:(i+.72*rand(11*i))*TAU/109,seed:rand(73*i),
  radius:.6+.7*rand(41*i),width:rand(823*i)**2,side:i%2===0?1:-1
}))
export function sunburst(c:C,v:View,x:number,y:number,t:number,polarity=1){
  if(t<-.29||t>2.62)return
  const r=Math.hypot(v.w,v.h)*.62,minor=Math.min(v.w,v.h)
  const light=ease(-.24,.08,t)
  const stay=1-ease(.83,2.58,t)
  const open=ease(-.12,.83,t)
  const curl=ease(.13,1.47,t)
  const tilt=ease(.76,2.24,t)
  c.save()
  c.translate(x,y)
  c.globalCompositeOperation='screen'
  dissolve(c,stay*light,()=>{
    const gamma=minor*(.16+.95*open)
    halo(c,0,0,gamma*.8,gamma*1.7)
    halo(c,0,0,20+200*open,r)
    halo(c,0,0,gamma*2,11+39*open)
    sparkle(c,0,0,62+open*124,polarity*curl*1.5)
  })
  if(t>-.018){
    c.save()
    const hot=ease(-.018,.27,t)
    const reach=minor*(.06+.92*open)
    const glow=tint(c,0,-r,0,r,'#ae3f2600','#ff934d','#fff68b','#ff9f36','#f7512000')
    for(const [i,s] of threads.entries()){
      const u=ease(s.seed*.27-.011,.88+s.seed*.36,t)
      if(u===0)continue
      const len=(1-(1-u)**4)*s.radius*r*(1+tilt*.86)
      const brightness=(.55+.43*Math.sin(s.seed*42+t*8))*hot*stay
      const arc=.66*s.seed+.53
      const phi=(i>54?3:1)*Math.PI/2
      const star=new Path2D()
      const start=ease(.74+s.seed*.39,2.01+s.seed*.56,t)
      let endX=0,endY=0
      for(let j=0;j<=18;j++){
        const z=start+(1-start)*j/18,d=z*z*len
        const theta=mix(phi,s.a,ease(0,.28+s.seed*.16,t))+
          polarity*(.168*s.seed+arc*(1-.76*z)*curl+.29*tilt-.047*z*Math.sin(2.4*t+i))
        const px=Math.cos(theta)*d,py=Math.sin(theta)*d
        if(j===0)star.moveTo(px,py)
        else star.lineTo(px,py)
        endX=px;endY=py
      }
      const width=(.61+s.width*4.77)*(.83+.66*u)
      c.globalAlpha=.12*brightness
      c.lineWidth=width*10;c.strokeStyle=i%7?'#ffab31':'#80e4f5';c.stroke(star)
      c.globalAlpha=.26*brightness
      c.lineWidth=width*3.55;c.strokeStyle=glow;c.stroke(star)
      c.globalAlpha=brightness
      c.lineWidth=width;c.strokeStyle=i%7?'#fff1a5':'#c2fbff';c.stroke(star)
      c.globalAlpha=.73*brightness
      halo(c,endX,endY,12+7*width,12+7*width)
      sparkle(c,endX,endY,2.4*width,t+phi)
    }
    c.restore()
    const ring=ease(-.01,1.48,t)
    const center=(1-ease(.45,1.82,t))*hot
    dissolve(c,center*.69,()=>halo(c,0,0,r*1.2,r*1.2))
    dissolve(c,center,()=>{
      halo(c,0,0,reach*.79,reach*.75,'white')
      halo(c,0,0,r*.81,minor*(.042+open*.108),'white')
    })
    for(let i=0;i<3;i++){
      const size=(1-(1-ring)**3)*r*(.89+.23*i)
      dissolve(c,center*(.55-.16*i),()=>{
        c.beginPath();c.arc(0,0,size,0,TAU)
        c.strokeStyle='#ffca76';c.lineWidth=6-i;c.stroke()
        c.strokeStyle='#fee0b43d';c.lineWidth=35;c.stroke()
      })
    }
    for(let i=0;i<435;i++){
      const shift=rand(i*37)*.43
      if(t<=shift)continue
      const a=rand(i*81)*TAU+.32*curl+.11*Math.pow(t-shift,2)*polarity
      const d=(t-shift)*minor*(.17+1.44*rand(i*116))
      const m=(1.1+13.8*rand(i*27)**6)
      c.globalAlpha=stay*(.43+.55*rand(i*16))
      const ux=d*Math.cos(a),uy=d*Math.sin(a)
      if(m>5)halo(c,ux,uy,m*3.55,m*3.55)
      line(c,[ux,uy],[ux*.952,uy*.952],m*.21,i%4===1?'#ffcc87':'#fff6b4')
      if(m>6)sparkle(c,ux,uy,m*.87,a+t)
    }
  }
  c.restore()
}
