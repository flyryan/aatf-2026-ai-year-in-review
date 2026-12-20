import {type C,type Point,TAU,oval,tint,pulse,mix,ease} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {type Vec,plus,mul,delta,cross,unit,dot} from './origami.ts'
import {type View,dissolve,halo,line,pen,sparkle,track} from './light.ts'
import {closeCamera} from './closeup.ts'

// A single, closed glass shell right up to Saha's word "shatters".
// Every pair of neighbours shares an edge, and afterwards each facet
// rotates around its own centre of mass as it passes the camera.
export const shatter=71.7
type Triangle=[Vec,Vec,Vec]
function shell(){
  const polar=(i:number,half:number):Vec=>{
    const a=TAU*(i+half*.5)/5
    return mul([2*Math.cos(a),2*Math.sin(a),half*2-1],1/Math.sqrt(5))
  }
  const faces:Triangle[]=[]
  function split(p:Vec,q:Vec,r:Vec,depth:number){
    if(depth===0){faces.push([p,q,r]);return}
    const a=unit(plus(p,q)),b=unit(plus(q,r)),d=unit(plus(r,p)),n=depth-1
    split(p,a,d,n);split(a,q,b,n);split(d,b,r,n);split(a,b,d,n)
  }
  for(let i=0;i<5;i++){
    const p=polar(i,0),q=polar((i+1)%5,0),a=polar(i,1),b=polar((i+1)%5,1)
    split([0,0,-1],q,p,2);split([0,0,1],a,b,2)
    split(p,q,a,2);split(q,b,a,2)
  }
  // One displacement per shared vertex. The bevels on the cut glass
  // are intentionally uneven, but adjacent faces still fit exactly.
  const vary=([x,y,z]:Vec)=>unit([x+.114*(rand(x+52*y+7*z)-.5),y+.132*(rand(y*7+z*31+x)-.5),z+.12*(rand(z*47+x*5+y)-.5)])
  return faces.map((points,i)=>{
    const f=points.map(vary) as Triangle
    const m=mul(plus(f[0],plus(f[1],f[2])),1/3)
    return {f,m,axis:unit([rand(i*81)-.5,rand(i*57)-.5,rand(i*51)-.5]),id:i,
      seed:rand(i*49),speed:.71+1.7*rand(i*31),rate:(i%2?1:-1)*(.87+3.38*rand(i*59))}
  })
}
export const facets=shell()
const spin=(v:Vec,axis:Vec,t:number)=>plus(plus(mul(v,Math.cos(t)),mul(cross(axis,v),Math.sin(t))),mul(axis,dot(axis,v)*(1-Math.cos(t))))
const orient=(v:Vec,t:number):Vec=>spin(spin(v,[0,1,0],.3296*t-.32),[0,0,1],-.395+.043*t)
const f=4.68
function projection(p:Vec,r:number):Point{return [p[0]*r*f/(f+p[2]),p[1]*r*f/(f+p[2])]}
export function crystalCentre(v:View,t:number){
  const {w,h,portrait:p}=v
  const eye=closeCamera(v,Math.min(t,69.3)),leave=ease(68.48,70.41,t)
  const x=mix(eye.x,w*(p?.5:.679),leave)
  const y=mix(eye.y,h*(p?.623:.515),leave)
  const m=Math.min(w,p?h*.75:h)
  const r=track(t,[[68.39,.046,.15],[69.16,.248,.24],[70.29,.315,.015],[71.7,.343,.054],[73.8,.598,.175],[77,1.42,.4]])*m
  return {x,y,r}
}
const lamp=unit([-.64,-.72,-.36]),blue=unit([.86,.59,-.53]),gold=unit([.74,-.86,.19])
function facing(p:Vec,q:Vec,r:Vec){
  const n=unit(cross(delta(q,p),delta(r,p)))
  return n[2]<0?n:mul(n,-1)
}
export function shard(i:number,t:number){
  const {f:vertices,m,axis,speed,seed,rate}=facets[i]
  const flight=t-shatter
  const u=Math.max(0,flight-.36*seed)
  const turn=Math.min(flight,.36*seed)
  const radial=orient(m,turn)
  const distance=u*speed*(.49+.48*ease(0,.39,u))
  const shift:Vec=[(seed-.5)*.15*u,.06*u*u,-.234*u*speed]
  const center=plus(mul(radial,1+distance),shift)
  const [p,q,r]=vertices.map(v=>plus(center,spin(orient(delta(v,m),turn),axis,rate*u)))
  return {p,q,r,center,seed,u}
}

function shellLight(c:C,t:number,r:number){
  const s=t-shatter
  const reveal=ease(68.5,69.61,t)*(1-ease(-.03,.42,s))
  dissolve(c,reveal,()=>{
    const glaze=c.createRadialGradient(0,0,r*.15,0,0,r*1.033)
    for(const [a,col] of [[0,'#20669a0b'],[.53,'#3079b51d'],[.83,'#87dfff46'],[.926,'#62ccf97a'],[.981,'#defcffe8'],[1,'#1a79ca24']] as const)glaze.addColorStop(a,col)
    oval(c,0,0,r*1.036,r*1.036,glaze)
  })
}

function etching(c:C,t:number,r:number,front:boolean){
  const dt=t-shatter
  if(dt>1.69)return
  c.save()
  c.globalCompositeOperation='screen'
  for(let ring=0;ring<4;ring++){
    const count=ring===0?204:127
    const slant=[1.298,1.311,-.807,-1.27][ring]+dt*.223
    const az=[-.41,1.197,.41,1.837][ring]+dt*.052
    const point=(theta:number,dist:number)=>spin(spin([Math.cos(theta)*dist,Math.sin(theta)*dist,0],[1,0,0],slant),[0,0,1],az)
    for(let j=0;j<count;j++){
      const a=(j/count)*TAU,seed=rand(j*371+ring)
      const d=Math.max(0,dt-seed*.22)
      const mag=1.012+d*(.28+2.71*seed)
      const b=point(a,mag)
      if((b[2]<0)!==front||b[2]<-4.24)continue
      const p=projection(b,r),q=projection(point(a+TAU/count,mag),r)
      const size=(ring===0?1.6:.71)*(front?1:.5)
      c.globalAlpha=(front?.86:.38)*(1-ease(.03+seed*.29,1.31+seed*.36,d))*ease(68.7,69.84,t)
      line(c,p,q,size,ring===0?'#ffe685':'#a6ecfa')
      if(j%3===0&&ring===0)line(c,p,projection(point(a,mag*(j%12===0?1.038:1.018)),r),1.18,'#ffc174')
      if(j%12===0){
        halo(c,...p,14*size,14*size,ring===0?'gold':'cyan')
        sparkle(c,...p,size*(3+9*seed),t*.19)
      }
    }
  }
  c.restore()
}

function faces(c:C,t:number,r:number,front:boolean){
  const pieces=[]
  const flight=t-shatter
  for(let i=0;i<facets.length;i++){
    const piece=shard(i,t)
    const {p,q,r:w,center}=piece
    if(front!==(center[2]<0)||Math.min(p[2],q[2],w[2])<-4.24)continue
    pieces.push(piece)
  }
  pieces.sort((a,b)=>b.center[2]-a.center[2])
  c.save()
  c.lineJoin='round'
  const reveal=ease(68.55,69.42,t)
  for(const {p,q,r:w,center,u,seed} of pieces){
    const a=projection(p,r),b=projection(q,r),d=projection(w,r)
    if(Math.min(Math.abs(a[0]),Math.abs(b[0]),Math.abs(d[0]))>2820)continue
    const n=facing(p,q,w)
    const weight=reveal*(1-ease(2.21+seed*.64,3.57+seed*1.42,u))*ease(-4.18,-2.72,center[2])
    if(weight<.002)continue
    const lit=sat(dot(n,lamp)),cool=sat(dot(n,blue)),amber=sat(dot(n,gold))
    const rim=(1+n[2])**2
    const linePower=lit**6+.82*cool**8+.88*amber**6
    const alpha=(front?.9:.57)*weight
    const pigment=amber>.73?'#f7b657':cool>.6?'#55c6ff':lit>.57?'#aedff5':seed>.63?'#335994':'#5d8bb5'
    const foil=amber>.77?'#fff5c4':lit>.84?'#fff':'#bfeeff'
    const scale=2.3/(f+center[2])
    const poly:Point[]=[a,b,d]
    const open=ease(0,.36,u)
    c.globalAlpha=alpha*(.09+.22*rim+.31*linePower+.13*open+.17*seed)
    const path=pen(c,poly,pigment)
    c.globalAlpha=alpha*(.104+.39*rim+.55*linePower+open*.19)
    c.lineWidth=(1.51+open*.65)*scale;c.strokeStyle=foil;c.stroke(path)
    if(linePower>.22||u>.01){
      const e=projection(center,r),shine=lit**36+cool**32+amber**24
      const x=mix(e[0],a[0],.84),y=mix(e[1],a[1],.84)
      c.globalAlpha=alpha*(.17*open+.52*linePower)
      const gl=tint(c,a[0],a[1],e[0],e[1],foil,'#64aade88','#8ecfff11')
      pen(c,[a,b,e],gl)
      c.globalAlpha=alpha*(.21*open+.77*linePower)
      line(c,a,b,(2.17+shine)*scale,foil)
      line(c,b,[x,y],.94*scale,'#a9ebff')
      if(open>.01){
        const ix=mix(a[0],e[0],.135),iy=mix(a[1],e[1],.135)
        const dx=mix(d[0],e[0],.135),dy=mix(d[1],e[1],.135)
        c.globalAlpha=alpha*open*(.33+.37*linePower)
        pen(c,[a,d,[dx,dy],[ix,iy]],tint(c,...a,...d,'#cefbff','#788dd9aa','#fff9dd'))
        line(c,d,a,1.67*scale,'#e3faff')
      }
      if(shine>.036){
        c.globalCompositeOperation='screen'
        c.globalAlpha=alpha*shine
        const v=(38+seed*114)*scale
        halo(c,...a,v,v,amber>.61?'gold':'cyan')
        if(seed>.51)sparkle(c,...a,v*.38,flight*.29+seed)
        c.globalCompositeOperation='source-over'
      }
    }
  }
  c.restore()
}
function bead(c:C,t:number,r:number){
  const blow=pulse(t,shatter+.1,.217)
  const born=pulse(t,68.82,.44)
  const size=81+born*126+75*pulse(t,71.266,.44)+157*blow
  const level=1-ease(72.04,74.44,t)
  c.save()
  c.globalCompositeOperation='screen'
  dissolve(c,level,()=>{
    halo(c,0,0,size*2.5,size*2.5)
    halo(c,0,0,size*3.81,6+size*.13,'white')
    halo(c,0,0,size*.07,size*1.8)
    sparkle(c,0,0,size*.91,.19*Math.sin(t-69))
    sparkle(c,0,0,size*.55,.63,'#ffed95')
    halo(c,0,0,size*.77,size*.77,'white')
  })
  if(t>shatter&&t<74.73){
    const d=t-shatter
    const flight=1-Math.exp(-d*1.93)
    const rad=r*2.45*flight
    dissolve(c,level*.61,()=>{
      oval(c,0,0,rad,rad,'#0000',0,1.8,'#ffe493')
      oval(c,0,0,rad*1.018,rad*1.018,'#0000',0,29,'#ffac5930')
    })
    for(let i=0;i<397;i++){
      const a=TAU*rand(i*51),q=d-rand(i*61)*.19
      if(q<0)continue
      const u=rad*(.1+1.4*rand(i*13))*ease(0,.21,q)
      const x=Math.cos(a)*u,y=Math.sin(a)*u
      const v=rand(i*377)
      c.globalAlpha=level*(.41+.58*v)
      line(c,[x,y],[x*(.98-.12*blow),y*(.98-.12*blow)],.62+v*1.5,'#ffec9b')
      if(v>.61)halo(c,x,y,19*v,19*v,i%3?'gold':'white')
    }
  }
  c.restore()
}
export function glass(c:C,v:View,t:number){
  const {x,y,r}=crystalCentre(v,t)
  c.save()
  c.translate(x,y)
  if(t>=68.47){
    shellLight(c,t,r)
    faces(c,t,r,false)
    etching(c,t,r,false)
  }
  dissolve(c,ease(68.34,68.85,t),()=>bead(c,t,r))
  if(t>=68.47){
    etching(c,t,r,true)
    faces(c,t,r,true)
  }
  c.restore()
}
