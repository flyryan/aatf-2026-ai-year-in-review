import {type C,paint,tint,spot,oval,ease,windowed,within,sheet} from '../overture/paint.ts'
import {rand,star,edge,source,rem,type Frame} from './stage.ts'
import {waterline,reflection,crest,swim,type Stroke} from './swimming.ts'
import {emptied} from '../overture/kept.ts'

const rearFluke=new Path2D('M0 189L103 222L129 238L168 249L186 328L0 328Z')
const frontFin=new Path2D('M305 168Q308 148 335 148Q356 151 343 173Q326 195 325 204Q323 212 313 217L304 227L316 231L291 285L199 298L193 264L232 240L253 228L258 226Q273 199 277 195Z')
const farFin=new Path2D('M354 213L407 189L416 301H336Z')
const offSide=new Path2D('M354 218Q385 211 414 194L419 300H330Z')
const finBay=new Path2D('M243 225L268 221L325 221L326 261L276 292L196 295L213 236Z')
const tailBay=new Path2D('M0 215L95 233L124 245L167 245L170 331H0Z')
const body=new Path2D('M0 0H580V326H0Z')
body.addPath(finBay);body.addPath(tailBay);body.addPath(offSide)

function bodyAt(c:C,t:number,im:HTMLImageElement,p:Stroke){
  c.save()
  c.translate(p.x,p.y);c.rotate(p.pitch)
  c.scale(p.size,p.size);c.translate(-297,-164)
  const art=source(im)
  function pivot(mask:Path2D,u:number,v:number,bend:number){
    c.save();c.translate(u,v);c.rotate(bend);c.translate(-u,-v)
    c.clip(mask);c.drawImage(art,0,0,580,326.4);c.restore()
  }
  // Flukes push down after the body rises, then fold back into the next stroke.
  pivot(rearFluke,111,237,p.fluke)
  pivot(farFin,387,204,.127*Math.sin(p.phase-.28))
  c.save();c.clip(body,'evenodd');c.drawImage(art,0,0,580,326.4);c.restore()
  // Continue the pleats under the shoulder so the upstroke exposes belly.
  paint(c,'M239 223Q253 222 275 191Q302 171 312 156L334 167L333 222Q291 230 239 226Z',
    tint(c,304,166,315,225,'#263441','#495362','#716e78','#928e8c'))
  paint(c,'M241 226Q281 231 333 221M259 217Q298 218 336 207M277 206Q310 205 338 195M294 195Q312 194 339 182',null,.84,'#323844')
  pivot(frontFin,329,164,p.fin)
  for(const [a,b] of [[292,66],[319,72],[255,65],[277,81]])star(c,a,b,1.82+1.31*Math.sin(t*3+a))
  c.restore()
}

// Falling drops keep the velocity they had at release. They fall in world
// coordinates as the village pitches and the whale starts pulling ahead.
function streams(c:C,t:number){
  c.save()
  c.globalCompositeOperation='screen'
  const flow=swim(t).push
  for(let i=0;i<44;i++){
    const k=rem(t*.92+i*.618),age=k*.82
    const p=swim(t-age),s=Math.sin(p.pitch),b=Math.cos(p.pitch)
    for(const [u,v] of [[204,142],[236,159],[427,192]]){
      const wind=(54+flow*123)*age
      const x=p.x+p.size*((u-297)*b-(v-164)*s)+wind+(rand(i+u)-.5)*(10+21*k)
      const y=p.y+p.size*((v-164)*b+(u-297)*s)+203*k*k
      c.globalAlpha=(.21+.53*ease(.21,.6,k))*(1-k*k)
      const len=4+14*k
      edge(c,[x,y],[x-len*(.13+.38*flow)*k,y+len],.48+rand(i)*1.32,'#fff6e2')
    }
  }
  c.restore()
}

// Mirror the live pose at the waterline. Resolve the reflection in narrow
// horizontal rows to let the river's moving highlights break up its outline.
let mirror:C|undefined
emptied(()=>{mirror=undefined})
function reflected(c:C,t:number,im:HTMLImageElement,p:Stroke,frame:Frame){
  const strength=reflection(t)
  if(!strength)return
  const m=mirror??=sheet(768,476)
  m.clearRect(0,0,768,476)
  m.save();m.translate(-260,0)
  bodyAt(m,t,im,p)
  m.restore()
  const level=waterline(t)
  const scale=frame.w/frame.width,step=Math.max(1,Math.round(scale*.94))
  c.save()
  c.setTransform(1,0,0,1,0,0)
  const horizon=(level-frame.top)*scale
  const last=Math.min(frame.h,horizon+scale*172)
  for(let y=Math.floor(horizon);y<last;y+=step){
    const d=(y-horizon)/scale
    const long=Math.sin(.21*d-t*2.58+.88*Math.sin(.61*d+t*2.2))
    const short=Math.sin(1.64*d+t*5.7+long)+.47*Math.cos(2.93*d-3.78*t)
    const chop=(1+Math.min(1,d/113))*(long*2.5+short*1.86)
    const sample=level-(d*1.56+.002*d*d)+chop
    if(sample<0||sample>=level)continue
    const shift=1.84*chop+1.75*Math.sin(d*1.34+t*3)
    c.globalAlpha=strength*(.66+.105*long+.086*short)*(1-ease(96,167,d))
    within(c,m.canvas,0,sample,768,2.8,(260+shift-frame.left)*scale,y,768*scale,step)
  }
  c.restore()
}

export function whale(c:C,t:number,im:HTMLImageElement,frame:Frame){
  const p=swim(t)
  if(p.x-512*p.size>frame.left+frame.width)return
  reflected(c,t,im,p,frame)
  c.save()
  if(t<8.85){
    const surface=new Path2D('M0 -900H1200')
    for(let u=1200;u>=0;u-=3)surface.lineTo(u,crest(u,t))
    surface.closePath();c.clip(surface)
  }
  bodyAt(c,t,im,p)
  streams(c,t)
  c.restore()
  if(t<8.82)spray(c,t)
}
function spray(c:C,t:number){
  const level=ease(6.146,7.7,t)
  c.save();c.translate(0,waterline(t)-411)
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<=166;i++){
    const v=rand(i)*.69,u=(t-6.49-v)/1.42
    if(u<0||u>=1)continue
    const x=633+(rand(i+34)-.5)*(105+610*u)
    const y=408-(103+rand(i+21)*129)*4*u*(1-u)+u*104
    c.globalAlpha=.72*Math.sin(u*Math.PI)
    oval(c,x,y,(1.07+rand(i+66)*2.02)*(1-u*.6),(2.5+rand(6*i)*5.82)*(1-u*.5),'#fffbe8',Math.sign(x-633)*u*.57)
  }
  c.globalAlpha=level*(1-ease(7.195,8.81,t))
  spot(c,625,411,340,52,'#fff8d2','#f4cba860','#ffe4aa00')
  const foam=windowed(t,6.69,7.25,7.69,8.81)
  for(let j=0;j<119;j++){
    const r=rem(rand(j*79)+t*.84),x=664-167*ease(7.51,8.61,t)+(rand(37*j)-.5)*411
    const y=413+17*(rand(j+54)-.5)+2.8*Math.sin(x*.116+t*10)
    c.globalAlpha=.88*foam*Math.sin(r*Math.PI)
    oval(c,x,y,5+r*19,1+2*r,'#fffae1')
  }
  c.restore()
  c.restore()
}
