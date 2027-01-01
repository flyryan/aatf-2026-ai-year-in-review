import {type C,type Point,type Set,ease,mix,sat,rand,sheet,spot,oval,rect,line,pen,tint,paint,text,dissolve,portrait,TAU} from './stage.ts'
import {glow} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {emptied,gone} from '../overture/kept.ts'
import {letter,page,drop} from './letter.ts'
import {place,see,nearer,reach,plank,planks,gates,hangs,thick,lamp as hung,edge,start,end,forward,type Place,type See} from './bridge.ts'
import {at as walkAt,walker,light,pool} from './walker.ts'

// December 29 and 30: 18 million lines of Lean without a name, and the letter from 1967 that
// they answer. A page of it blows against the glass of the cab. Its ink becomes two shores at
// night, lamps go on in pairs, and code falls on the threads between them until there is a bridge.
// All times are the shot's own.
export const cues={
  flies:32,slaps:32.8,fills:33.4,
  // Seventeen pages. The last one has the drawing on it.
  pages:[33.7,34,34.26,34.49,34.69,34.86,35.01,35.14,35.25,35.35,35.44,35.52,35.59,35.66,35.72,35.78,35.9],
  sinks:[36,37.4],
  pairs:37.6,beat:.4,
  code:[40.4,45.6],towers:[41.6,42.8,44,45.2],
  lanterns:48,walks:[45.4,54.4],
  snows:52.8,back:54.4
} as const
// y² + y = x³ − x² has N solutions modulo a prime p, and p − N is the number at q^p when
// q ∏ (1 − qⁿ)² (1 − q¹¹ⁿ)² is multiplied out. These are the first twelve primes. That the two
// always agree was known long before. It is an example of what Langlands had in mind.
export const primes=[2,3,5,7,11,13,17,19,23,29,31,37] as const
export const numbers=[-2,-1,1,-2,1,4,-2,0,-1,0,7,3] as const
// Of eight checks six had passed on December 30, and two had come to no result.
export const checks={all:8,passed:6} as const

const gold='#ffd27a',sea='#8ff0e4'
let code:C|undefined,wash:C|undefined
export const past=()=>{gone(code,wash,laid?.g);code=wash=laid=undefined;drop()}
emptied(past,'december')
function layer(w:number,h:number){
  const g=wash??=sheet(w,h)
  if(g.canvas.width!==w||g.canvas.height!==h){g.canvas.width=w;g.canvas.height=h}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h)
  return g
}
const grow=(a:number,b:number,u:number)=>a*(b/a)**u

// ------------------------------------------------------------------ the letter
type Page=readonly [x:number,y:number,wide:number,angle:number]
const tall=page.high/page.wide
// The middle, and how wide.
function sheetAt(c:C,n:number,[x,y,wide,angle]:Page,lift=0,flip=1,art?:Set['a']){
  const high=wide*tall
  c.save();c.translate(x,y);c.rotate(angle)
  if(lift>=0){
    const d=wide*(.012+.16*lift),s=wide*(.012+.09*lift)
    c.fillStyle=`rgba(24,10,4,${.2-.1*lift})`
    for(const k of [1,.5]){const p=new Path2D();p.roundRect(-wide/2+d-s*k,-high/2+d*1.1-s*k,wide+2*s*k,high+2*s*k,s*k+1);c.fill(p)}
  }
  c.scale(1,flip)
  c.drawImage(letter(),n*page.wide,0,page.wide,page.high,-wide/2,-high/2,wide,high)
  if(art){const A=wide*sketch.wide;c.drawImage(source(art['strait-ink']),-A/2,wide*sketch.y-A*9/32,A,A*9/16)}
  c.strokeStyle='#9c7a4a70';c.lineWidth=Math.max(.5,wide*.0016);c.strokeRect(-wide/2,-high/2,wide,high)
  c.restore()
}
// How wide a page is that covers the whole picture, standing in its middle.
export const filling=(w:number,h:number)=>Math.max(w,h/tall)*1.05
// Out of the snow, against the glass, and flat on it. `x`, `y` and `wide` are where it sticks.
export function flying(c:C,t:number,x:number,y:number,wide:number,near:number){
  if(t<cues.flies)return
  const left=Math.max(0,cues.slaps-t),far=1/(1+left*left*34+left*7),since=t-cues.slaps
  const sway=left*wide,tumble=left>0?Math.cos(left*9.4):1
  // It gives a little when it hits, and its lower edge goes on trembling.
  const give=since>0?1+.05*Math.exp(-since*9)*Math.cos(since*38):1,calm=1-near
  const angle=mix(-.075,0,near)+left*2.6*Math.sin(left*5+.4)+calm*.008*Math.sin(t*31)
  dissolve(c,ease(cues.flies,cues.flies+.12,t),()=>{
    sheetAt(c,0,[x+sway*(.5*Math.sin(left*7)-.35),y+sway*(.6*Math.sin(left*4.6+1)-.5),wide*far*give,angle],-1,Math.abs(tumble)<.08?.08*Math.sign(tumble||1):tumble)
    c.save();c.translate(x,y);c.rotate(angle)
    if(since>=0){
      const high=wide*tall
      // The night outside, until the lamp of the desk takes over.
      c.fillStyle=`rgba(24,34,78,${.34*calm})`;c.fillRect(-wide*give/2,-high*give/2,wide*give,high*give)
      const f=high*(.05+.018*Math.sin(t*43)+.012*Math.sin(t*71))*calm
      if(f>.5){c.fillStyle='#fff7e0';c.globalAlpha*=.55;c.beginPath();c.moveTo(wide*.5,high*.5);c.lineTo(wide*.5-f*1.9,high*.5);c.lineTo(wide*.5,high*.5-f*1.4);c.fill()}
    }
    c.restore()
  })
}

// -------------------------------------------------------------------- the desk
const over=.3,sketch={wide:.92,y:.2}
function table(w:number,h:number){
  const up=portrait(w,h),W=Math.max(w*1.06,h*1.06*16/9),H=W*9/16,at=up?.65:.605
  const x=Math.max(w-W,Math.min(0,w*(up?.45:.62)-at*W)),y=Math.max(h-H,Math.min(0,h*(up?.68:.62)-.67*H))
  const high=H*(up?.42:.56)
  return {W,H,x,y,mid:[x+at*W,y+.67*H] as Point,wide:high/tall}
}
const lies=(i:number,{mid,wide}:ReturnType<typeof table>):Page=>i===16?[...mid,wide,0]
  :[mid[0]+wide*.17*(rand(i*7+3)-.5),mid[1]+wide*.13*(rand(i*13+5)-.5),wide,.2*(rand(i*5+2)-.5)]
function desk(c:C,s:Set,t:number){
  const {w,h,a}=s,d=table(w,h)
  c.fillStyle='#1c120c';c.fillRect(0,0,w,h)
  c.drawImage(source(a['strait-desk']),d.x,d.y,d.W,d.H)
  cues.pages.forEach((lands,i)=>{
    const u=sat((t-lands+over)/over)
    if(u<=0||i===0&&t<cues.fills)return
    const to=lies(i,d),[x,y,wide,angle]=to,n=i===16?2:i%2
    if(i===0){
      // The page of the window: it falls away from us.
      const v=sat((t-cues.fills)/(lands-cues.fills)),e=v*v*(3-2*v),k=grow(filling(w,h),wide,e),p=(k-filling(w,h))/(wide-filling(w,h))
      sheetAt(c,0,[mix(w/2,x,p),mix(h/2,y,p),k,angle*p],1-e);return
    }
    const e=1-(1-u)**2,far=(1-e)
    sheetAt(c,n,[x+far*wide*(.5+.5*rand(i)),y+far*h*.75,wide*(1+.34*far),angle+far*(rand(i*3)-.2)],far,1,n===2?a:undefined)
  })
}
// Into the drawing, along a straight line: the pen's strait ends exactly on the painted one.
function sinking(s:Set,t:number,p:Place){
  const {w,h}=s,d=table(w,h),[x,y]=d.mid,A=d.wide*sketch.wide,ax=x-A/2,ay=y+d.wide*sketch.y-A*9/32
  const k=p.W/A,u=sat((t-cues.sinks[0])/(cues.sinks[1]-cues.sinks[0])),z=k**(u*u*u*(u*(6*u-15)+10))
  return {A,ax,ay,z,k,fx:(p.x-k*ax)/(1-k),fy:(p.y-k*ay)/(1-k)}
}

// ------------------------------------------------------------------ the strait
const lines=['theorem main','import Mathlib','open Complex','have h := key n','intro x hx','simp [trace]','exact h.symm','rw [step_one]','apply ext','lemma local','norm_num','cases h','by_contra h','obtain h','use n','ring_nf'] as const
const row={wide:560,high:44}
function write(k=1){
  const c=sheet(row.wide*k,row.high*k*lines.length);c.scale(k,k)
  lines.forEach((words,i)=>{
    const [first,...rest]=words.split(' '),y=row.high*(i+.76)
    text(c,first,6,y,36,'#ffd98c','600 Jet')
    c.save();c.font='600 36px Jet, monospace';const at=6+c.measureText(first+' ').width;c.restore()
    text(c,rest.join(' '),at,y,36,'#c9fff6','600 Jet')
  })
  return c
}
const script=()=>(code??=write()).canvas
const long=(i:number)=>12+lines[i%lines.length].length*21.8

export const lands=(i:number)=>cues.code[0]+.75+(cues.code[1]-cues.code[0]-.75)*(i/(planks-1))**.82
const lamps=numbers.map((n,i)=>{
  return {n,lights:+(cues.pairs+i*cues.beat).toFixed(2)}
})
export const lightsAt=lamps.map(l=>l.lights)
// Six stand at the left of the bridge and six at its right, so that their threads run beside it.
// Upright there is less room: every second one stands a step nearer to us.
function posts(p:Place,on:number){
  const u=p.H*.0135,v=p.H*.0062,gate=(p.out+p.post/2)*p.meter*edge/gates[0]/p.w,L=p.cx/p.w-gate,R=p.cx/p.w+gate,shoreZ=reach(p,p.shore)
  const row=(i:number,[a,b,c,d]:readonly number[])=>p.w*(i<6?mix(a,b,i/5):mix(c,d,(i-6)/5))
  const front=p.up?[.055,L-.045,R+.045,.945]:[L-.155,L-.024,R+.024,Math.min(.962,R+.155)],back=p.up?[.055,L-.02,R+.02,.945]:[L-.115,L-.01,R+.01,R+.115]
  // Their numbers are still on the picture when we have gone as far as we go.
  const step=.03*Math.min(1,p.h/p.w*.75)
  return lamps.map((l,i)=>{
    const x=row(i,front),X=row(i,back),fore=p.up&&i%2===1,foot=p.quay+p.H*(fore?step:.012),z=reach(p,foot),k=(foot-p.eye)/(p.quay+p.H*.012-p.eye),to=nearer(p,on)
    return {...l,z,fore,k:k*z/(z-on),near:to([x,foot],z) as Point,tip:to([x,foot-k*(p.H*.042+u*(l.n+2))],z) as Point,far:to([X,p.shore],shoreZ) as Point,top:to([X,p.shore-p.H*.012-v*(l.n+2)],shoreZ) as Point}
  })
}
function lamp(c:C,[x,y]:Point,[tx,ty]:Point,r:number,on:number,kind:'gold'|'cyan'){
  line(c,[x,y],[tx,ty],Math.max(1.2,r*.5),'#0a1024')
  line(c,[x-r*.1,y],[tx-r*.1,ty],Math.max(.5,r*.14),kind==='gold'?'#8fa3cc':'#7088b8')
  if(on>0)dissolve(c,on,()=>{
    c.save();c.globalCompositeOperation='lighter'
    glow(c,tx,ty,r*7,r*7,kind==='gold'?'#ffb95a90':'#5fe8dc88',kind==='gold'?'#ff9a3a2c':'#38b8c42c','#00000000')
    c.restore()
  })
  oval(c,tx,ty,r,r,on>.02?mixed(kind,on):'#24345e',0,Math.max(.7,r*.2),'#080d1e')
  if(on>.3)oval(c,tx-r*.15,ty-r*.2,r*.5,r*.45,`rgba(255,253,235,${on})`)
}
const mixed=(kind:'gold'|'cyan',on:number)=>kind==='gold'?`rgb(${Math.round(mix(36,255,on))},${Math.round(mix(52,210,on))},${Math.round(mix(94,122,on))})`:`rgb(${Math.round(mix(36,143,on))},${Math.round(mix(52,240,on))},${Math.round(mix(94,228,on))})`
// A light stands in the water as a broken line below it.
function glitter(c:C,x:number,y:number,longs:number,r:number,color:string,a:number,t:number,n=9){
  if(a<=0)return
  c.save();c.globalCompositeOperation='lighter';c.strokeStyle=color;c.lineCap='round'
  for(let i=0;i<n;i++){
    const u=(i+.6)/n,wide=r*(.6+1.5*u)*(.55+.45*Math.sin(t*2.1+i*2.4+x*.05))
    c.globalAlpha=a*(1-u)**1.2;c.lineWidth=Math.max(.8,r*.42*(1-.4*u))
    const X=x+r*.6*u*Math.sin(t*1.3+i*1.9)
    c.beginPath();c.moveTo(X-wide,y+longs*u);c.lineTo(X+wide,y+longs*u);c.stroke()
  }
  c.restore()
}
function flakes(c:C,w:number,h:number,t:number,much:number){
  const m=Math.min(w,h),n=Math.round(mix(70,520,much))
  for(const [k,size,alpha] of [[0,.0013,.5],[1,.0021,.62],[2,.0036,.55]]){
    const p=new Path2D()
    for(let i=k;i<n;i+=3){
      const v=(.05+.045*k)*(1+.5*rand(i*3))*(1+much),x=((rand(i*7+1)+t*(.012+.01*k)*(1+3*much)+.012*Math.sin(t*.9+i))%1+1)%1,y=((rand(i*11+2)+t*v)%1+1)%1,r=m*size*(.7+.7*rand(i))
      p.moveTo(x*w+r,y*h);p.arc(x*w,y*h,r,0,TAU)
    }
    c.fillStyle=`rgba(226,238,255,${alpha})`;c.fill(p)
  }
}

// ------------------------------------------------------------------ the bridge
// Where it stands is in bridge.ts. Here are its colors: night, and a little haze far away.
const shade=(a:string,b:string,k:number)=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),k)).toString(16).padStart(2,'0')).join('')
const hazy=(z:number)=>.62*(1-Math.exp(-(z-edge)/34)),air='#1d355f'
const woods=Array.from({length:planks},(_,i)=>{const k=hazy(plank(i).near);return {top:shade(i%2?'#1b3263':'#182d5a',air,k*.8),face:shade('#070d20',air,k),rim:'#7fa6d8'+Math.round(176*(1-k)).toString(16).padStart(2,'0')}})
const paints=gates.map(z=>{const k=hazy(z),on=(v:string)=>shade(v,air,k);return {post:[on('#0d1a3a'),on('#33538f'),on('#152650')],side:[on('#0b1631'),on('#1b315f')],beam:[on('#33538f'),on('#14244c')],under:on('#0a142e'),line:shade('#060b1c',air,k*.8),rim:on('#8fc4e8')+'a0',snow:on('#dbe8fb')}})

// How wide a line lies on its plank: as wide as it, and short ones with letters of the same size.
const broad=(p:Place,n:number)=>Math.min(1.84*p.half,lines[n].length*.155*p.half)/2
// All lines as they lie on the planks, row by row in the perspective of the camera. Made once for each size.
let laid:{of:string,g:C}|undefined
function plate(p:Place){
  const of=[p.w,p.h].join(),[,top]=see(p)(0,0,end*edge),at=see(p),wide=Math.ceil(2*at(p.half,0,start)[0]-2*p.cx)+2
  if(laid?.of===of)return laid.g.canvas
  const g=laid?.g??sheet(1,1);g.canvas.width=wide;g.canvas.height=Math.ceil(at(0,0,start)[1]-top)+2
  g.imageSmoothingQuality='high'
  // The letters as large as the nearest plank needs them.
  const k=Math.max(1,Math.min(4,Math.ceil((at(0,0,start)[1]-at(0,0,plank(0).far)[1])/row.high))),big=write(k).canvas
  for(let i=0;i<planks;i++){
    const [z0,z1]=written(i),n=i%lines.length,b=broad(p,n),row0=Math.round(at(0,0,z1)[1]-top),row1=Math.max(row0+1,Math.round(at(0,0,z0)[1]-top))
    const v=(y:number)=>sat((z1-p.f*p.above/(y+top-p.eye))/(z1-z0))
    for(let y=row0;y<row1;y++){
      const from=v(y),to=Math.max(from+.02,v(y+1)),x=b*p.f/(p.f*p.above/(y+.5+top-p.eye))
      g.drawImage(big,0,(n+from)*row.high*k,long(n)*k,Math.min(1-from,to-from)*row.high*k,wide/2-x,y,2*x,1)
    }
  }
  big.width=big.height=1
  laid={of,g};return g.canvas
}
const written=(i:number)=>{const near=edge+i*(end-1)*edge/planks,{far}=plank(i);return [mix(near,far,.05),mix(near,far,.97)] as const}
const four=(c:C,at:See,x0:number,x1:number,y:number,z0:number,z1:number,fill:string|CanvasGradient)=>pen(c,[at(x0,y,z0),at(x1,y,z0),at(x1,y,z1),at(x0,y,z1)],fill)

function deck(c:C,p:Place,on:number,t:number){
  const at=see(p,on),flat=see(p),[,top]=flat(0,0,end*edge),sheetOf=plate(p)
  // What the posts stand on, and below it the piles in the water. The boards lie on it.
  for(let i=gates.length-1;i>=0;i--){
    if(risen(i,t)<=0)continue
    const z=gates[i],{post,beam,line:ink}=paints[i],k=p.f/(z-on),o=p.out+p.post*.9
    for(const s of [-1,1]){
      const [x,y]=at(s*p.out,-.2,z),low=Math.min(at(0,-.95,z)[1],p.quay),half=p.post*.42*k
      if(low>y)rect(c,x-half,y,2*half,low-y,0,tint(c,x-half,0,x+half,0,...post),Math.max(.6,k*.014),ink)
      const [a]=at(s*(p.half-.1),0,z-.22),[b,Y]=at(s*o,-.03,z-.22),[d,T]=at(s*o,-.03,z+.22),[e]=at(s*(p.half-.1),0,z+.22),thick=.2*k
      pen(c,[[a,Y],[b,Y],[d,T],[e,T]],beam[0],Math.max(.6,k*.012),ink);pen(c,[[a,Y],[b,Y],[b,Y+thick],[a,Y+thick]],beam[1],Math.max(.6,k*.012),ink)
      // The post's own shadow, where it stands.
      spot(c,at(s*p.out,0,z)[0],(Y+T)/2,p.post*.95*k,(Y-T)*.75+1,ink+'d0',ink+'60',ink+'00')
    }
  }
  for(let i=planks-1;i>=0;i--){
    const land=lands(i),u=(t-land+1.15)/1.15
    if(u<=0)continue
    const {near,far}=plank(i),n=i%lines.length,wood=woods[i]
    if(u<1){
      // It falls as a line of code and turns flat on the way, into the place where it will lie.
      const [z0,z1]=written(i),b=broad(p,n),A=at(-b,0,z0),B=at(-b,0,z1),e=u*u*(1.6-.6*u),turns=ease(.5,1,u),far=(z0+z1)/2/edge
      const high=mix(p.H*.03/far**.45,A[1]-B[1],turns),wide=p.H*.03/far**.45*long(n)/row.high/2
      const x=p.cx+(1-e)*(p.m*.62*(rand(i*9+4)-.62))+(1-u)*6*Math.sin(t*3+i),y=mix(p.eye-p.H*(.26+.3*rand(i*5+1)),(A[1]+B[1])/2,e)
      const w0=mix(wide,p.cx-A[0],turns),w1=mix(wide,p.cx-B[0],turns),parts=turns>0?Math.max(2,Math.min(10,Math.ceil(high/9))):1
      // A row of the letters lies as far back as the camera says, the more the flatter it is.
      const back=(s:number)=>mix(s,sat((z1-1/mix(1/z1,1/z0,s))/(z1-z0)),turns)
      dissolve(c,ease(0,.18,u),()=>{
        for(let k=0;k<parts;k++){
          const a=k/parts,b=(k+1)/parts,half=mix(w1,w0,(a+b)/2),v=back(a),V=back(b)
          c.drawImage(script(),0,(n+v)*row.high,long(n),(V-v)*row.high,x-half,y+high*(a-.5),2*half,high*(b-a)+(k<parts-1?.4:0))
        }
      })
      continue
    }
    const glow=Math.exp(-(t-land)*2.6),[x0,y0]=at(-p.half,0,near),[x1]=at(p.half,0,near),thick=(i?.05:.12)*p.f/(near-on)
    four(c,at,-p.half,p.half,0,near,far,wood.top)
    c.fillStyle=wood.face;c.fillRect(x0,y0-.3,x1-x0,thick+.3)
    if(glow>.02)four(c,at,-p.half,p.half,0,near,far,`rgba(143,240,228,${(.55*glow).toFixed(3)})`)
    line(c,[x0,y0],[x1,y0],Math.max(.5,.0115*p.f/(near-on)),wood.rim)
    const [z0,z1]=written(i),Y0=at(0,0,z0)[1],Y1=at(0,0,z1)[1],r1=Math.round(flat(0,0,z1)[1]-top),r0=Math.max(r1+1,Math.round(flat(0,0,z0)[1]-top)),half=sheetOf.width/2*z0/(z0-on)
    c.globalAlpha=1-.45*hazy(near);c.drawImage(sheetOf,0,r1,sheetOf.width,r0-r1,p.cx-half,Y1,2*half,Math.max(Y0-Y1,.8));c.globalAlpha=1
  }
}
const risen=(i:number,t:number)=>{const u=sat((t-cues.towers[i])/.9);return 1-(1-u)**3}
// Light on a post's inner side, from a lamp at the height `y`.
function warm(c:C,corners:Point[],[x,y]:Point,r:number,much:number){
  if(much<.02)return
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,much)
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffa23cc0');g.addColorStop(.35,'#ff86205c');g.addColorStop(1,'#ff7a1800')
  pen(c,corners,g);c.restore()
}
function gate(c:C,p:Place,on:number,i:number,t:number,carried?:readonly [z:number,y:number]){
  const up=risen(i,t);if(up<=0)return
  const at=see(p,on),z=gates[i],k=p.f/(z-on),P=p.post/2,high=p.high*up,look=paints[i],ink=Math.max(.8,k*.022)
  const burn=[0,1].map(n=>Math.min(1,burns(2*(3-i)+n,t))),lampY=p.low-hung.drop
  // We stand lower than the beams and see them from below: their back edge lies lower on the picture.
  // The lanterns under them light that side most.
  const below=(o:number,y:number,deep:number,r:number)=>{
    const side=[at(-o,y,z-deep),at(o,y,z-deep),at(o,y,z+deep),at(-o,y,z+deep)];if(side[2][1]<=side[1][1])return
    pen(c,side,look.under,ink*.5,look.line)
    burn.forEach((v,n)=>warm(c,side,at((n?1:-1)*p.hang,y,z),r*k,v))
  }
  // The upper one lies on the posts, so they stand before its lower side.
  if(up>.985)below(p.out+P*1.7,p.high,thick.high*p.post,1.3)
  // The thin beam for the lanterns is behind the front of the posts.
  if(p.low<high){
    const [a,y]=at(-p.out,p.low,z-thick.low),[b]=at(p.out,p.low,z-thick.low),tall=.13*k
    below(p.out,p.low,thick.low,.8)
    rect(c,a,y-tall,b-a,tall,tall*.12,tint(c,0,y-tall,0,y,...look.beam),ink*.8,look.line)
    burn.forEach((v,n)=>{const [x,Y]=at((n?1:-1)*p.hang,p.low-.1,z-thick.low);warm(c,[[a,y],[b,y],[b,y-tall],[a,y-tall]],[x,Y],.8*k,v)})
  }
  for(const s of [-1,1]){
    const inner=s*(p.out-P),[a,y]=at(s*p.out-P,0,z-P),[b,top]=at(s*p.out+P,high,z-P),f=at(inner,0,z-P),F=at(inner,high,z-P),g=at(inner,0,z+P),G=at(inner,high,z+P)
    const side:Point[]=[f,F,G,g]
    pen(c,side,tint(c,f[0],0,g[0],0,...look.side),ink,look.line)
    rect(c,a,top,b-a,y-top,0,tint(c,a,0,b,0,...look.post),ink,look.line)
    line(c,[a+(b-a)*.2,top+k*.05],[a+(b-a)*.2,y-k*.05],Math.max(.5,k*.016),look.rim)
    // The lantern beside it lights the side that is turned to the boards, and a little of the front.
    const lit=burn[s<0?0:1],L=at(inner,lampY,z);warm(c,side,L,1.9*k,lit);warm(c,[[a,y],[b,y],[b,top],[a,top]],L,.9*k,lit*.55)
    // So does the one that is carried past.
    if(carried){const [Z,h]=carried,much=Math.exp(-(((Z-z)/1.25)**2)),q=at(inner,h,z);warm(c,side,q,1.5*k,much*.95);if(Z<z)warm(c,[[a,y],[b,y],[b,top],[a,top]],q,1.25*k,much*.6)}
  }
  if(up>.985){
    const o=p.out+P*1.7,near=z-thick.high*p.post,[a,y]=at(-o,p.high,near),[b]=at(o,p.high,near),tall=p.post*.95*k
    rect(c,a,y-tall,b-a,tall,tall*.1,tint(c,0,y-tall,0,y,...look.beam),ink,look.line)
    burn.forEach((v,n)=>{const [x,Y]=at((n?1:-1)*p.hang,p.high,z);warm(c,[[a,y],[b,y],[b,y-tall],[a,y-tall]],[x,Y+.3*k],1.1*k,v*.5)})
    // Snow lies on it.
    const snow=new Path2D(),n=14;snow.moveTo(a-tall*.06,y-tall*.72)
    for(let j=0;j<=n;j++)snow.lineTo(mix(a,b,j/n),y-tall*(1.13+.07*Math.sin(j*2.1+i)))
    snow.lineTo(b+tall*.06,y-tall*.72)
    for(let j=n;j>=0;j--)snow.lineTo(mix(a,b,j/n),y-tall*(.72+.09*Math.sin(j*1.7+i*2)))
    snow.closePath();paint(c,snow,look.snow,ink*.6,look.line)
  }
}
// From the quay over the tops of the gates to the other side, and what hangs from it. Both lie in
// the same two planes as the posts. `i` is the way from the gate before to gate `i`.
function cables(c:C,p:Place,on:number,i:number,t:number){
  const from=i?cues.towers[Math.min(3,i)]+(i===4?1.3:.9):cues.towers[0]+.5,u=sat((t-from+.7)/.7)
  if(u<=0)return
  const at=see(p,on),{z0,z1,at:level}=hangs(i),hazeOf=1-hazy(mix(z0,z1,.5))
  // The hangers stand as far apart as the planks are long.
  const n=i?Math.round((z1-z0)/((end-1)*edge/planks)):2,pieces=Math.ceil(n/5),thin=new Path2D()
  c.lineCap='round'
  for(let q=pieces-1;q>=0;q--){
    const a=q/pieces,b=Math.min(u,(q+1)/pieces);if(b<=a)continue
    const main=new Path2D(),k=p.f/(mix(z0,z1,(a+b)/2)-on)
    for(const s of [-1,1])for(let j=0;j<=12;j++){const v=mix(a,b,j/12),d=at(s*p.out,level(p,v),mix(z0,z1,v));if(j)main.lineTo(...d);else main.moveTo(...d)}
    c.strokeStyle='#060b1c';c.lineWidth=Math.max(1.2,k*.042);c.stroke(main)
    c.strokeStyle=`rgba(159,214,238,${hazeOf.toFixed(3)})`;c.lineWidth=Math.max(.6,k*.014);c.stroke(main)
  }
  if(i)for(let j=1;j<n;j++){const v=j/n;if(v>u)break;const y=level(p,v),z=mix(z0,z1,v);if(y<.2)continue;for(const s of [-1,1]){thin.moveTo(...at(s*p.out,y,z));thin.lineTo(...at(s*p.half,-.02,z))}}
  c.strokeStyle=`rgba(134,180,220,${(.5*hazeOf).toFixed(3)})`;c.lineWidth=Math.max(.5,p.m*.0008);c.stroke(thin)
}
// The far ones first. The two nearest to us are the two that came to no result.
const burns=(n:number,t:number)=>{
  const s=t-cues.lanterns-n*cues.beat
  if(s<0)return 0
  if(n<checks.passed)return ease(0,.16,s)*(1+.35*Math.exp(-s*7))
  // One try, and it goes out.
  return .55*ease(0,.07,s)*(1-ease(.1,.34,s))
}
export const lanterns=(t:number)=>Array.from({length:checks.all},(_,n)=>burns(n,t))
// What a lantern's light leaves on the boards below it.
function lights(c:C,p:Place,on:number,t:number){
  const at=see(p,on);c.save();c.globalCompositeOperation='lighter'
  for(let n=0;n<checks.all;n++){
    const b=Math.min(1,burns(n,t));if(b<=0)continue
    const z=gates[3-(n>>1)],s=n%2?1:-1,[x,y]=at(s*p.hang*.8,0,z),k=p.f/(z-on),tall=at(0,0,z-1.9)[1]-at(0,0,z+1.9)[1]
    c.globalAlpha=b;glow(c,x,y,1.5*k,tall*.55,'#ffb65382','#ff9a3a2e','#00000000')
  }
  c.restore()
}
function lantern(c:C,p:Place,on:number,n:number,t:number){
  const i=3-(n>>1);if(risen(i,t)<1)return
  const b=burns(n,t),z=gates[i],k=p.f/(z-on),r=.2*k,[x,Y]=see(p,on)((n%2?1:-1)*p.hang,p.low-hung.drop,z),{line:ink}=paints[i],frame=shade('#2c4270',air,hazy(z)*.6)
  const show=ease(cues.towers[i]+.9,cues.towers[i]+1.2,t)
  dissolve(c,show,()=>{
    if(b>0){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,b)
      glow(c,x,Y,r*6.4,r*6.4,'#ffc0618c','#ff9c3c2c','#00000000');c.restore()
    }
    line(c,[x,Y-r*2.1],[x,Y-r*1.2],Math.max(.7,r*.14),ink)
    paint(c,new Path2D(`M${x-r*.5} ${Y-r*1.2}L${x+r*.5} ${Y-r*1.2}L${x+r*.95} ${Y-r*.75}L${x-r*.95} ${Y-r*.75}Z`),frame,Math.max(.7,r*.12),ink)
    const lit=Math.min(1,b)
    rect(c,x-r*.78,Y-r*.75,r*1.56,r*1.7,r*.14,lit>.02?tint(c,0,Y-r*.7,0,Y+r,`rgb(${mix(28,255,lit)|0},${mix(42,196,lit)|0},${mix(76,92,lit)|0})`,`rgb(${mix(18,255,lit)|0},${mix(28,240,lit)|0},${mix(56,190,lit)|0})`):'#141f3e',Math.max(.8,r*.15),ink)
    line(c,[x,Y-r*.75],[x,Y+r*.95],Math.max(.5,r*.1),ink)
    if(lit<.5)line(c,[x-r*.5,Y-r*.5],[x-r*.5,Y+r*.55],Math.max(.5,r*.1),'#8aa4d490')
    rect(c,x-r*.95,Y+r*.95,r*1.9,r*.3,r*.1,frame,Math.max(.7,r*.12),ink)
  })
}
// One step of stone, with snow on it, from the quay up to the boards.
export const stair={near:8.72,far:9.2,up:-.15,low:-.3} as const
// One of the stones of the painted quay, with its snow, along its own outline. As it is painted it
// has the size and the slant that the step has, a little nearer to us.
const stone={x:845,y:1066.5,edge:[[735.6,1091],[733.8,1077],[737.5,1064],[755,1047.5],[768,1038.5],[790,1036.2],[817.5,1035.2],[849,1037],[880,1041],[917,1042],[962,1039.4],[972,1045],[967,1065],[969,1091.5],[930,1090],[911,1094.5],[880,1090.5],[849,1089.2],[830,1088],[800,1091.2],[759,1095]]} as const
function doorstep(c:C,p:Place,on:number,im:CanvasImageSource&{width:number,height:number}){
  const [x,y]=see(p,on)(0,stair.up,stair.near),[,foot]=see(p,on)(0,stair.low,stair.near),k=p.W/2240*stair.near/(stair.near-on),n=im.width/2240
  const shape=()=>{c.beginPath();stone.edge.forEach(([X,Y],i)=>i?c.lineTo(X,Y):c.moveTo(X,Y));c.closePath()}
  // It is sunk into the snow, and keeps the light of the night off it.
  spot(c,x,foot,150*k,11*k,'#16264ab0','#16264a58','#16264a00')
  c.save();c.translate(x,y);c.scale(k,k);c.translate(-stone.x,-stone.y)
  c.save();shape();c.clip();c.drawImage(im,725*n,1030*n,255*n,70*n,725,1030,255,70)
  // The boards keep the snow under their edge in the dark.
  c.fillStyle=tint(c,0,1035,0,1062,'#0b1838d8','#1a2c5600');c.fillRect(725,1030,255,34);c.restore()
  c.restore()
}
// Somebody goes out on it with a light of their own (walker.ts), along the middle of the boards.
function checker(c:C,s:Set,p:Place,on:number,t:number){
  const at=see(p,on),{lamp:glass}=walker(c,source(s.a['strait-checker']),at,t,()=>pool(c,at,t))
  light(c,glass.hand,glass.sway,glass.high)
}

// The painting, after we have gone `on` meters. Water and quay lie flat before us, so what is near
// grows faster than the town: row by row, as far away as the camera says.
type Painting=CanvasImageSource&{width:number,height:number}
// A strip of it, from `a` on `high` rows, goes to this place. Where it ends before the picture does,
// its mirror image goes on.
function lay(c:C,im:Painting,w:number,a:number,high:number,x:number,y:number,W:number,H:number){
  for(const [gap,edge,from] of [[x,x,0],[w-x-W,x+W,1]])if(gap>0){
    const n=Math.min(im.width,Math.ceil((gap+2)/W*im.width)),wide=n/im.width*W
    // It reaches a little under the strip, so that no seam is left.
    c.save();c.translate(edge+(from?-1:1),0);c.scale(-1,1);c.drawImage(im,from?im.width-n:0,a,n,high,from?-wide:0,y,wide,H);c.restore()
  }
  c.drawImage(im,0,a,im.width,high,x,y,W,H)
}
function backdrop(c:C,im:Painting,p:Place,on:number){
  if(on<1e-5){lay(c,im,p.w,0,im.height,p.x,p.y,p.W,p.H);return}
  const k=im.height/p.H,last=p.y+p.H,step=Math.max(6,p.h*.0115),move=nearer(p,on)
  const part=(a:number,b:number,z:number)=>{
    const [x0,y0]=move([p.x,a],z),[x1,y1]=move([p.x+p.W,b],z)
    lay(c,im,p.w,(a-p.y)*k,(b-a)*k,x0,y0,x1-x0,y1-y0)
  }
  part(p.y,p.shore+1,reach(p,p.shore))
  for(let y=p.shore;y<last;y+=step){
    // Its lower edge lies where the next one begins.
    const b=Math.min(last,y+step),z0=reach(p,y),z1=reach(p,b),y0=move([0,y],z0)[1],y1=move([0,b],z1)[1],[x0]=move([p.x,0],(z0+z1)/2),[x1]=move([p.x+p.W,0],(z0+z1)/2)
    const more=Math.min(1.5,y-p.y)
    lay(c,im,p.w,(y-more-p.y)*k,(b-y+more)*k,x0,y0-more,x1-x0,y1-y0+more)
    if(y0>p.h)break
  }
}

function night(c:C,s:Set,t:number,p:Place){
  const {w,h,a}=s,on=(i:number)=>ease(0,.13,t-lamps[i].lights)*(1+.4*Math.exp(-Math.max(0,t-lamps[i].lights)*6))
  // We go towards the far shore, all the time.
  const gone=forward*sat((t-cues.sinks[1])/17)**1.35,see0=see(p,gone)
  c.save()
  backdrop(c,source(a.strait),p,gone)
  // The posts and the snow come when the pen's lines are gone.
  const there=ease(cues.sinks[1],cues.sinks[1]+.45,t)
  const all=posts(p,gone),built=ease(...cues.code,t)
  for(let i=0;i<12;i++)glitter(c,all[i].far[0],all[i].far[1]+p.H*.008,p.H*(.05+.007*(all[i].n+2)),p.H*.0036,'#7fece0',.75*Math.min(1,on(i)),t)
  // The threads: from both ends at once.
  c.save();c.lineCap='round'
  for(let i=0;i<12;i++){
    const u=ease(.02,.42,t-lamps[i].lights);if(u<=0)continue
    const {tip,top}=all[i],mx=(tip[0]+top[0])/2,my=(tip[1]+top[1])/2+p.H*.045
    const at=(v:number):Point=>[(1-v)**2*tip[0]+2*v*(1-v)*mx+v*v*top[0],(1-v)**2*tip[1]+2*v*(1-v)*my+v*v*top[1]]
    const g=c.createLinearGradient(...tip,...top);g.addColorStop(0,gold);g.addColorStop(.5,'#fdf6df');g.addColorStop(1,sea)
    const path=new Path2D(),n=20
    for(const [from,to] of [[0,.5*u],[1,1-.5*u]])for(let k=0;k<=n;k++){const q=at(mix(from,to,k/n));if(k)path.lineTo(...q);else path.moveTo(...q)}
    c.strokeStyle=g;const calm=1-.45*built
    c.globalAlpha=.13*calm;c.lineWidth=p.m*.0062;c.stroke(path)
    c.globalAlpha=calm;c.lineWidth=Math.max(1,p.m*.0014);c.stroke(path)
    // What one shore says runs over to the other.
    const run=((t-lamps[i].lights)*.42+i*.137)%1,[x,y]=at(run)
    if(u===1){c.globalAlpha=.75*calm*Math.sin(run*Math.PI);glow(c,x,y,p.m*.007*(1-.5*run),p.m*.007*(1-.5*run),'#ffffff','#ffe9b060','#00000000')}
  }
  c.restore()
  dissolve(c,there,()=>all.forEach((l,i)=>lamp(c,l.far,l.top,p.H*.0034,on(i),'cyan')))
  // Code falls everywhere, and only some of it is needed for the deck.
  const falls=ease(40.2,41.2,t)*(1-ease(45.4,46.6,t))
  if(falls>0)for(let i=0;i<46;i++){
    const deep=rand(i*3+1),v=.1+.13*deep,y=((rand(i*17)+(t-40)*v)%1.12)-.08,n=i%lines.length,high=p.H*mix(.009,.022,deep)
    const x=((rand(i*7+2)*1.1+.01*Math.sin(t+i))%1.1-.1)*w,Y=y*p.quay,wide=high*long(n)/row.high
    dissolve(c,falls*mix(.2,.62,deep)*(1-ease(.78,.98,y)),()=>c.drawImage(script(),0,n*row.high,long(n),row.high,x,Y,wide,high))
  }
  const walks=t>cues.walks[0]&&t<cues.walks[1]?walkAt(t):0,person=()=>checker(c,s,p,gone,t),carried=walks?[walks,.55] as const:undefined
  if(t>cues.code[0]-.5){
    // What the lanterns leave on the water beside the bridge.
    for(let n=0;n<8;n++){const z=gates[3-(n>>1)],b=burns(n,t),k=p.f/(z-gone);if(b>0){const [x,y]=see0((n%2?1:-1)*(p.out+.5),-.9,z);glitter(c,x,y,k*2.2,k*.11,'#ffbe62',.5*Math.min(1,b),t)}}
    deck(c,p,gone,t);lights(c,p,gone,t)
    // From the far end to us. The person walks between two of the gates.
    for(let i=4;i>=0;i--){
      cables(c,p,gone,i,t)
      if(i<4&&walks>=edge&&walks<gates[i]&&(!i||walks>=gates[i-1]))person()
      if(!i)break
      gate(c,p,gone,i-1,t,i===1?carried:undefined)
      lantern(c,p,gone,2*(4-i),t);lantern(c,p,gone,2*(4-i)+1,t)
    }
  }
  const nearest=p.m*.0062,rows=p.up?[0,2,4,6,8,10,1,3,5,7,9,11]:all.map((_,i)=>i)
  for(const i of rows){
    const l=all[i],b=Math.min(1,on(i)),y0=l.near[1]
    if(b>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=b;glow(c,l.near[0],y0+p.H*.008,p.m*.05,p.H*.022,'#ffb0504c','#00000000');c.restore()}
    dissolve(c,there,()=>lamp(c,l.near,l.tip,nearest*l.k,on(i),'gold'))
    // Its number, below the post.
    const size=p.m*(p.up?.024:.0135)*l.k,y=y0+size*1.25
    dissolve(c,ease(cues.sinks[1],37.9,t),()=>{
      // On the snow it needs a plate of its own. The stone of the edge is dark enough.
      if(l.fore)rect(c,l.near[0]-size*.86,y-size*.98,size*1.72,size*1.26,size*.2,'#101c3c',Math.max(.7,size*.07),'#060b1c')
      text(c,String(l.n).replace('-','−'),l.near[0],y,size,b>.5?'#ffe3a6':'#8b9cc4','700 Jet','center')
    })
  }
  if(t>cues.code[0]-.5)dissolve(c,ease(lands(0)-.3,lands(0),t),()=>doorstep(c,p,gone,source(a.strait)))
  // Before the quay's edge the person is nearer to us than all of it.
  if(walks>0&&walks<edge)person()
  c.restore()
  dissolve(c,there,()=>flakes(c,w,h,t,ease(cues.snows-.9,cues.snows+.6,t)))
  // For a moment there is hardly more than snow.
  const white=.62*ease(cues.snows+.15,cues.snows+.8,t);if(white>0){c.fillStyle=`rgba(148,170,214,${white})`;c.fillRect(0,0,w,h)}
}

// The whole picture between the page that covers it and the snow that takes it back.
export function strait(s:Set){
  const {c,w,h,t,a}=s,p=place(w,h),[from,to]=cues.sinks
  if(t>=to+.2){night(c,s,t,p);return}
  if(t<from){desk(c,s,t);return}
  const q=sinking(s,t,p)
  // The night runs out of the ink like water, from the far shore to the edges.
  const spreads=ease(from+.45,to+.1,t)
  const X=(x:number)=>q.fx+(x-q.fx)*q.z,Y=(y:number)=>q.fy+(y-q.fy)*q.z,W=q.A*q.z,H=W*9/16,L=X(q.ax),T=Y(q.ay)
  const R=Math.hypot(w,h)*3.6*spreads**2.4+1
  // It thins out towards the edges of the painting, as long as they are still in the picture.
  // On a very wide one the night flows on past them, to the edges of the picture.
  const flows=ease(from+.7,to-.1,t),E=L-Math.max(0,p.x+2)*q.z/q.k*flows,F=L+W+Math.max(0,w-p.x-p.W+2)*q.z/q.k*flows
  const thin=H*.25*(1-ease(from+.85,to,t)),over=Math.min(-E,F-w,-T,T+H-h)
  // A third of the way out it is all night. When the corners are, nothing else has to be drawn.
  const mx=L+W/2,my=T+H*.503,all=over>=thin&&[0,w].every(x=>[0,h].every(y=>Math.hypot(x-mx,(y-my)/.8)<R/3))
  const paint=(g:CanvasRenderingContext2D)=>{if(t<to)lay(g,source(a.strait),w,0,source(a.strait).height,L,T,W,H);else night(g,s,t,p)}
  if(all)paint(c)
  else{
    c.save();c.translate(q.fx,q.fy);c.scale(q.z,q.z);c.translate(-q.fx,-q.fy)
    desk(c,s,t);c.restore()
  }
  if(spreads>0&&!all){
    const g=layer(w,h);paint(g)
    g.globalCompositeOperation='destination-in'
    g.translate(mx,my);g.scale(R,R*.8)
    const soft=g.createRadialGradient(0,0,0,0,0,1);[1,1,.7,0].forEach((k,i)=>soft.addColorStop(i/3,`rgba(0,0,0,${k})`))
    g.fillStyle=soft;g.fillRect(-mx/R,-my/R/.8,w/R,h/R/.8);g.setTransform(1,0,0,1,0,0)
    if(over<thin)for(const [x,y,X,Y] of [[E,0,F,0],[0,T,0,T+H]]){
      const sides=g.createLinearGradient(x,y,X,Y),d=Math.min(.5,thin/(X-x||Y-y))
      for(const u of [0,.25,.5,.75,1]){const ink=`rgba(0,0,0,${u*u*(3-2*u)})`;sides.addColorStop(d*u,ink);sides.addColorStop(1-d*u,ink)}
      g.fillStyle=sides;g.fillRect(0,0,w,h)
    }
    g.globalCompositeOperation='source-over'
    c.drawImage(g.canvas,0,0)
  }
  const drawn=1-ease(to-.35,to+.2,t)
  if(drawn>0)dissolve(c,drawn,()=>c.drawImage(source(a['strait-ink']),L,T,W,H))
}
// The same, ready to be laid through the window of the cab.
export function away(s:Set){
  const g=layer(s.w,s.h)
  g.save();night(g,s,s.t,place(s.w,s.h));g.restore()
  return g.canvas
}
// The letter and the lines of code are made in the quiet seconds before.
export function ready(t:number){
  if(t>=cues.flies-1.6&&t<cues.sinks[1])letter()
  if(t>=cues.flies-.8&&t<cues.back)script()
}
