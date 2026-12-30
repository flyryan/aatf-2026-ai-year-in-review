import {type C,type Point,type Set,ease,mix,sat,rand,sheet,spot,oval,rect,line,pen,tint,paint,text,dissolve,portrait,TAU} from './stage.ts'
import {glow} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {emptied,gone} from '../overture/kept.ts'
import {letter,page,drop} from './letter.ts'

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
  lanterns:48,walks:[51.2,53],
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
export const past=()=>{gone(code,wash);code=wash=undefined;drop()}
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
// Where the strait lies on the picture, and what stands in it.
export function place(w:number,h:number){
  const up=portrait(w,h),cx=w*(up?.5:.68),W=Math.max(2*Math.max(cx,w-cx)*1.06,1.15*h*16/9),H=W*9/16
  const y=Math.min(0,h*.9-.828*H),shore=y+.503*H,quay=h*.905,m=Math.min(w,1.6*h),end=6.5
  const eye=quay+(shore-quay)/(1-1/end)
  // The bridge starts at our right and leads to the middle of the town, so that we see it from the side.
  const near=w*(up?.7275:.8335),far=w*(up?.4475:.5825),off=(near-far)/(1-1/end)
  return {up,cx,x:cx-W/2,y,W,H,shore,quay,eye,end,vx:near-off,off,half:up?.12*w:Math.min(.074*w,.12*h),high:up?.4*h:.6*h,m,w}
}
type Place=ReturnType<typeof place>
const down=({eye,quay}:Place,z:number)=>eye+(quay-eye)/z
// `x` is measured from the middle of the bridge, in half its width.
const across=({vx,off,half}:Place,z:number,x=0)=>vx+(off+x*half)/z

// Into the drawing, along a straight line: the pen's strait ends exactly on the painted one.
function sinking(s:Set,t:number,p:Place){
  const {w,h}=s,d=table(w,h),[x,y]=d.mid,A=d.wide*sketch.wide,ax=x-A/2,ay=y+d.wide*sketch.y-A*9/32
  const k=p.W/A,u=sat((t-cues.sinks[0])/(cues.sinks[1]-cues.sinks[0])),z=k**(u*u*u*(u*(6*u-15)+10))
  return {A,ax,ay,z,fx:(p.x-k*ax)/(1-k),fy:(p.y-k*ay)/(1-k)}
}

// ------------------------------------------------------------------ the strait
const lines=['theorem main','import Mathlib','open Complex','have h := key n','intro x hx','simp [trace]','exact h.symm','rw [step_one]','apply ext','lemma local','norm_num','cases h','by_contra h','obtain h','use n','ring_nf'] as const
const row={wide:560,high:44}
function script(){
  if(code)return code.canvas
  const c=sheet(row.wide,row.high*lines.length)
  lines.forEach((words,i)=>{
    const [first,...rest]=words.split(' '),y=row.high*(i+.76)
    text(c,first,6,y,36,'#ffd98c','600 Jet')
    c.save();c.font='600 36px Jet, monospace';const at=6+c.measureText(first+' ').width;c.restore()
    text(c,rest.join(' '),at,y,36,'#c9fff6','600 Jet')
  })
  return (code=c).canvas
}
const long=(i:number)=>12+lines[i%lines.length].length*21.8

const planks=42
export const lands=(i:number)=>cues.code[0]+.75+(cues.code[1]-cues.code[0]-.75)*(i/(planks-1))**.82
const lamps=numbers.map((n,i)=>{
  return {n,lights:+(cues.pairs+i*cues.beat).toFixed(2)}
})
export const lightsAt=lamps.map(l=>l.lights)
function posts(p:Place){
  const u=p.H*.0135,v=p.H*.0062
  // Nine stand at the left of the bridge and three at its right.
  const row=(i:number,[a,b,c,d]:readonly number[])=>p.w*(i<9?mix(a,b,i/8):mix(c,d,(i-9)/2))
  const front=p.up?[.045,.525,.88,.968]:[.4,.725,.925,.982],back=p.up?[.13,.4,.525,.62]:[.45,.56,.632,.68]
  return lamps.map((l,i)=>{
    const x=row(i,front),X=row(i,back)
    return {...l,near:[x,p.quay+p.H*.012] as Point,tip:[x,p.quay-p.H*.03-u*(l.n+2)] as Point,
      far:[X,p.shore] as Point,top:[X,p.shore-p.H*.012-v*(l.n+2)] as Point}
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

// The deck runs from the quay (z = 1) to the far shore, everything in it at 1/z.
const stands=[1.15,1.8,2.9,4.9]
function deck(c:C,p:Place,t:number){
  const dz=(p.end-1)/planks
  for(let i=planks-1;i>=0;i--){
    const land=lands(i),u=(t-land+1.15)/1.15
    if(u<=0)continue
    const near=1+i*dz,far=near+dz*.9,mid=(near+far)/2,y1=down(p,near),y0=down(p,far),n=i%lines.length
    const flat=.8*(y1-y0),broad=1.84*p.half/mid,slant=(across(p,near)-across(p,far))/(y1-y0)
    const words=(x:number,y:number,wide:number,high:number,k:number)=>{
      c.save();c.transform(1,0,slant*k,1,x,y);c.drawImage(script(),0,n*row.high,long(n),row.high,-wide/2,-high/2,wide,high);c.restore()
    }
    if(u<1){
      // It falls as a line of code and turns flat on the way.
      const e=u*u*(1.6-.6*u),turns=ease(.5,1,u),high=mix(p.H*.03/mid**.45,flat,turns),wide=mix(high*long(n)/row.high,broad,turns)
      const x=across(p,mid)+(1-e)*p.m*.62*(rand(i*9+4)-.62)+(1-u)*6*Math.sin(t*3+i),y=mix(p.eye-p.H*(.26+.3*rand(i*5+1)),(y0+y1)/2,e)
      dissolve(c,ease(0,.18,u),()=>words(x,y,wide,high,turns))
      continue
    }
    const glow=Math.exp(-(t-land)*2.6),thick=p.H*.017
    const L1=across(p,near,-1),R1=across(p,near,1),L0=across(p,far,-1),R0=across(p,far,1)
    // Below it the water is darker, and its side is towards us.
    pen(c,[[L1,y1+thick*3.4/near],[L0,y0+thick*3.4/far],[R0,y0+thick*3.4/far],[R1,y1+thick*3.4/near]],'#050a1a38')
    pen(c,[[L1,y1],[L0,y0],[L0,y0+thick/far],[L1,y1+thick/near]],'#0b1530')
    pen(c,[[L1,y1],[R1,y1],[R1,y1+thick/near],[L1,y1+thick/near]],'#070d20')
    pen(c,[[L1,y1],[L0,y0],[R0,y0],[R1,y1]],'#1a3160')
    if(glow>.02)pen(c,[[L1,y1],[L0,y0],[R0,y0],[R1,y1]],`rgba(143,240,228,${(.55*glow).toFixed(3)})`)
    line(c,[L1,y1],[R1,y1],Math.max(.6,thick*.1/near),'#7fa6d8b0')
    if(y1-y0>2.5)words(across(p,mid),(y0+y1)/2,broad,flat,1)
    else line(c,[across(p,mid,-.8),(y0+y1)/2],[across(p,mid,.8),(y0+y1)/2],.8,'#b9f6ee90')
  }
}
const risen=(i:number,t:number)=>{const u=sat((t-cues.towers[i])/.9);return 1-(1-u)**3}
function tower(c:C,p:Place,i:number,t:number){
  const up=risen(i,t);if(up<=0)return
  const z=stands[i],y=down(p,z),mid=across(p,z),x=p.half*1.07/z,wide=p.m*.017/z,top=y-p.high/z*up,foot=y+p.H*.075/z
  for(const side of [-1,1]){
    const X=mid+side*x
    rect(c,X-wide/2,top,wide,foot-top,wide*.12,tint(c,X-wide/2,0,X+wide/2,0,'#0d1a3a','#33538f','#152650'),Math.max(.8,wide*.09),'#060b1c')
    line(c,[X-wide*.22,top+wide*.4],[X-wide*.22,foot-wide],Math.max(.5,wide*.07),'#8fc4e8a0')
  }
  for(const [level,k] of [[.985,.9],[.8,.6]]){
    const Y=y-p.high/z*Math.min(level,up),a=x+wide*.75
    if(up<level)continue
    rect(c,mid-a,Y,2*a,wide*k,wide*.12,tint(c,0,Y,0,Y+wide*k,'#33538f','#14244c'),Math.max(.8,wide*.09),'#060b1c')
    if(level>.9)rect(c,mid-a,Y-wide*.24,2*a,wide*.3,wide*.15,'#dbe8fb')
  }
}
// From the quay over the tops of the towers to the other side, and what hangs from it.
function cables(c:C,p:Place,t:number){
  const ends:[number,number,number][]=[[1,.03,cues.towers[0]+.5],...stands.map((z,i):[number,number,number]=>[z,.97,cues.towers[i]+.9]),[p.end,.02,cues.towers[3]+1.3]]
  for(const side of [-1,1]){
    const main=new Path2D(),hang=new Path2D()
    for(let i=0;i<ends.length-1;i++){
      const [z0,h0]=ends[i],[z1,h1,from]=ends[i+1],u=sat((t-from+.7)/.7)
      if(u<=0)continue
      const n=16,steps=Math.ceil(n*u)
      for(let k=0;k<=steps;k++){
        const v=Math.min(u,k/n),z=mix(z0,z1,v),sag=i===0||i===4?.05:.14,level=mix(h0,h1,v)-sag*4*v*(1-v)
        const x=across(p,z,side*1.07),y=down(p,z)-p.high*level/z
        if(k)main.lineTo(x,y);else main.moveTo(x,y)
        if(k%2===1&&level>.05){hang.moveTo(x,y);hang.lineTo(x,down(p,z))}
      }
    }
    c.lineCap='round';c.strokeStyle='#060b1c';c.lineWidth=Math.max(1.4,p.m*.0034);c.stroke(main)
    c.strokeStyle='#9fd6ee';c.lineWidth=Math.max(.7,p.m*.0011);c.stroke(main)
    c.strokeStyle='#86b4dc78';c.lineWidth=Math.max(.5,p.m*.0007);c.stroke(hang)
  }
}
// The far ones first. The two nearest to us are the two that came to no result.
const burns=(n:number,t:number)=>{
  const s=t-cues.lanterns-n*cues.beat
  if(s<0)return 0
  if(n<checks.passed)return ease(0,.16,s)*(1+.35*Math.exp(-s*7))
  // One try, and it goes out.
  return .55*ease(0,.07,s)*(1-ease(.1,.34,s))
}
// Where on its beam each lantern hangs: no post and no lantern of a nearer tower may stand in front
// of it, because all eight are there to be counted. Nearest tower first, left and right.
const size=(p:Place,z:number)=>p.m*.015/z**.72
let hung:{of:string,at:[number,number][]}|undefined
export function hangs(p:Place){
  const of=[p.w,p.half,p.high,p.m].join()
  if(hung?.of===of)return hung.at
  const before:[number,number][]=[],at=stands.map((z):[number,number]=>{
    const r=size(p,z),wide=p.m*.0085/z,own=[-1,1].map((s):[number,number]=>{const x=across(p,z,s*1.07);return [x-wide,x+wide]}),all=[...before,...own]
    const free=Array.from({length:99},(_,i)=>{const x=across(p,z,(i-49)/46);return [x,Math.min(...all.map(([a,b])=>Math.max(a-x,x-b)))/r-1,(i-49)/46]})
    let best=-Infinity,pair:[number,number]=[own[0][1]+1.6*r,own[1][0]-1.6*r]
    for(const [a,left,i] of free)for(const [b,right,k] of free){
      if(b-a<2.4*r)continue
      const v=100*Math.min(left,right,.3)-Math.abs(i+.75)-Math.abs(k-.75)
      if(v>best){best=v;pair=[a,b]}
    }
    before.push(...own,...pair.map((x):[number,number]=>[x-r,x+r]))
    return pair
  })
  hung={of,at};return at
}
// How much of each lantern's half width is free beside it, for the tests.
export const clear=(w:number,h:number)=>{
  const p=place(w,h),at=hangs(p)
  return stands.flatMap((z,i)=>at[i].map(x=>{
    const r=size(p,z),before=stands.slice(0,i+1).flatMap((n,k)=>[...[-1,1].map(s=>[across(p,n,s*1.07),p.m*.0085/n]),...k<i?at[k].map(X=>[X,size(p,n)]):[]])
    return Math.min(...before.map(([X,half])=>Math.abs(X-x)-half-r))/r
  }))
}
export const lanterns=(t:number)=>Array.from({length:checks.all},(_,n)=>burns(n,t))
function lantern(c:C,p:Place,n:number,t:number){
  const i=3-(n>>1),z=stands[i],side=n%2?1:-1,up=risen(i,t)
  if(up<1)return
  const on=burns(n,t),y=down(p,z),r=size(p,z),x=hangs(p)[i][n%2],Y=y-p.high/z*.8+p.m*.0108/z+r*1.9
  const show=ease(cues.towers[i]+.9,cues.towers[i]+1.2,t)
  dissolve(c,show,()=>{
    if(on>0){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,on)
      glow(c,x,Y,r*8,r*8,'#ffc061a8','#ff9c3c38','#00000000')
      glow(c,x-side*r,y,r*7,r*1.7,'#ffb65370','#00000000');c.restore()
    }
    line(c,[x,Y-r*2.1],[x,Y-r*1.2],Math.max(.7,r*.14),'#0a1024')
    paint(c,new Path2D(`M${x-r*.5} ${Y-r*1.2}L${x+r*.5} ${Y-r*1.2}L${x+r*.95} ${Y-r*.75}L${x-r*.95} ${Y-r*.75}Z`),'#2c4270',Math.max(.7,r*.12),'#070c1c')
    const lit=Math.min(1,on)
    rect(c,x-r*.78,Y-r*.75,r*1.56,r*1.7,r*.14,lit>.02?tint(c,0,Y-r*.7,0,Y+r,`rgb(${mix(28,255,lit)|0},${mix(42,196,lit)|0},${mix(76,92,lit)|0})`,`rgb(${mix(18,255,lit)|0},${mix(28,240,lit)|0},${mix(56,190,lit)|0})`):'#141f3e',Math.max(.8,r*.15),'#070c1c')
    line(c,[x,Y-r*.75],[x,Y+r*.95],Math.max(.5,r*.1),'#0a1024')
    if(lit<.5)line(c,[x-r*.5,Y-r*.5],[x-r*.5,Y+r*.55],Math.max(.5,r*.1),'#8aa4d490')
    rect(c,x-r*.95,Y+r*.95,r*1.9,r*.3,r*.1,'#2c4270',Math.max(.7,r*.12),'#070c1c')
  })
}
// Somebody goes out on it with a light of their own and looks at the boards, on the side where
// no post hides them.
// How far out they stop: as far as they can and still be seen whole between the posts of the first
// tower, or just before it. The picture of them is 335 dots wide and 720 high.
export function stops(p:Place){
  const free=(z:number)=>{
    if(z<stands[0])return true
    const x=across(p,z,.5),half=p.high*.4/z*335/720/2,post=p.m*.0085/stands[0]
    return x-half>across(p,stands[0],-1.07)+post&&x+half<across(p,stands[0],1.07)-post
  }
  let z=1.5;while(z>1.08&&!free(z))z-=.01
  return z
}
function walked(p:Place,t:number){
  const [a,b]=cues.walks,u=sat((t-a+.35)/(b-a+.35))
  return {u,z:u>0?grow(.52,stops(p),1-(1-u)**1.5):0}
}
function checker(c:C,s:Set,p:Place,t:number){
  const {u,z}=walked(p,t),walks=1-ease(.86,1,u)
  const im=source(s.a['strait-checker']),high=p.high*.4/z,wide=high*im.width/im.height,step=t*7.4
  const x=across(p,z,.5)+wide*.035*Math.sin(step)*walks,y=down(p,z)-high*.012*Math.abs(Math.sin(step))*walks
  const hx=x+wide*.47,hy=y-high*.6,drop=high*mix(.13,.4,ease(.8,1,u)),swing=.12*Math.sin(step+.6)*walks+.03*Math.sin(t*2.3),r=high*.033
  const lx=hx+drop*Math.sin(swing),ly=hy+drop*Math.cos(swing)
  c.save();c.globalCompositeOperation='lighter';glow(c,lx,y,high*.7,high*.15,'#ffc46ab8','#ff9a3a30','#00000000');c.restore()
  spot(c,x,y,wide*.5,high*.03,'#040818b0','#04081800')
  c.drawImage(im,x-wide/2,y-high,wide,high)
  c.save();c.globalCompositeOperation='lighter';glow(c,lx,ly,high*.3,high*.3,'#ffc46a60','#ff9a3a10','#00000000');c.restore()
  line(c,[hx,hy],[lx,ly-r*1.4],Math.max(.6,r*.16),'#0a1024')
  rect(c,lx-r*.72,ly-r*1.4,r*1.44,r*2.4,r*.3,'#ffe0a0',Math.max(.7,r*.2),'#1a1420')
}

function night(c:C,s:Set,t:number,p:Place){
  const {w,h,a}=s,on=(i:number)=>ease(0,.13,t-lamps[i].lights)*(1+.4*Math.exp(-Math.max(0,t-lamps[i].lights)*6))
  // We drift towards the far shore, all the time.
  const z=1+.045*sat((t-cues.sinks[1])/17)**1.35
  c.save();c.translate(p.cx,p.eye);c.scale(z,z);c.translate(-p.cx,-p.eye)
  c.drawImage(source(a.strait),p.x,p.y,p.W,p.H)
  // The posts and the snow come when the pen's lines are gone.
  const there=ease(cues.sinks[1],cues.sinks[1]+.45,t)
  const all=posts(p),built=ease(...cues.code,t)
  for(let i=0;i<12;i++)glitter(c,all[i].far[0],p.shore+p.H*.008,p.H*(.05+.007*(all[i].n+2)),p.H*.0036,'#7fece0',.75*Math.min(1,on(i)),t)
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
  const walks=walked(p,t).z
  if(t>cues.code[0]-.5){
    for(let n=0;n<8;n++){const i=3-(n>>1),z=stands[i],b=burns(n,t);if(b>0)glitter(c,across(p,z,n%2?1.2:-1.2),down(p,z)+p.H*.06/z,p.H*.2/z,p.H*.008/z**.8,'#ffbe62',.6*Math.min(1,b),t)}
    deck(c,p,t)
    cables(c,p,t)
    for(let i=3;i>=0;i--){
      tower(c,p,i,t)
      lantern(c,p,2*(3-i),t);lantern(c,p,2*(3-i)+1,t)
      if(i===1&&walks>=stands[0])checker(c,s,p,t)
    }
    if(walks>=1&&walks<stands[0])checker(c,s,p,t)
  }
  all.forEach((l,i)=>{
    const b=Math.min(1,on(i))
    if(b>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=b;glow(c,l.near[0],p.quay+p.H*.02,p.m*.05,p.H*.022,'#ffb0504c','#00000000');c.restore()}
    dissolve(c,there,()=>lamp(c,l.near,l.tip,p.m*.0062,on(i),'gold'))
    // Its number, on a plate on the post.
    const size=p.m*(p.up?.026:.0135),y=p.quay+p.H*.012+size*1.25
    dissolve(c,ease(cues.sinks[1],37.9,t),()=>text(c,String(l.n).replace('-','−'),l.near[0],y,size,b>.5?'#ffe3a6':'#8b9cc4','700 Jet','center'))
  })
  // Before the quay's edge the person is nearer to us than the lamps.
  if(walks>0&&walks<1)checker(c,s,p,t)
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
  // It never reaches an edge of the painting that is still in the picture.
  const room=(gap:number,past:number)=>gap+40*Math.max(0,past)
  const R=Math.min(Math.hypot(w,h)*3.6*spreads**2.4+1,room(W/2,-L),room(W/2,L+W-w),room(H*.503/.8,-T),room(H*.497/.8,T+H-h))
  // A third of the way out it is all night. When the corners are, nothing else has to be drawn.
  const mx=L+W/2,my=T+H*.503,all=[0,w].every(x=>[0,h].every(y=>Math.hypot(x-mx,(y-my)/.8)<R/3))
  const paint=(g:CanvasRenderingContext2D)=>{if(t<to)g.drawImage(source(a.strait),L,T,W,H);else night(g,s,t,p)}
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
