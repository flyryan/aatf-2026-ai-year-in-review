// Claude's agents read public DNA for two months. Lights pick three of the
// published conjectures out of the letters. Each becomes a card in the catalog.
import {type C,type Point,type Set,TAU,pearl,cyan,gold,edge,line,text,oval,rect,paint,dissolve,halo,sparkle,
  spot,ease,pulse,mix,rand,cover,sheet} from './stage.ts'
import {emptied} from '../overture/kept.ts'

const letters='ACGT',inks=['#6fd9d0','#ffd183','#8fb6f2','#f0a07c']
const glyphs=new Map<string,HTMLCanvasElement>()
emptied(()=>{glyphs.clear()})
function glyph(n:number,bright:boolean){
  const id=n+(bright?'b':'')
  let el=glyphs.get(id)
  if(!el){
    const q=sheet(96,96)
    if(bright){q.shadowColor='#ffca62';q.shadowBlur=17}
    text(q,letters[n],48,72,68,bright?'#fff3c9':inks[n],'700 Jet','center')
    if(!document.fonts.check('700 68px Jet'))return q.canvas
    el=q.canvas;glyphs.set(id,el)
  }
  return el
}
const cloud=Array.from({length:680},(_,i)=>({
  x:(rand(i*3+1)-.5)*3.5,y:(rand(i*7+2)-.5)*2.5,z:rand(i*11+5),n:Math.floor(rand(i*13)*4)
}))
// Fall in quickly from the coffee, then drift.
const travel=(t:number)=>.055*t+.62*(1-Math.exp(-1.55*Math.max(-.3,t)))
function field(s:Set,t:number){
  const {c,x,y,k}=s
  for(const p of cloud){
    const z=((p.z-travel(t))%1+1)%1,depth=.13+2.1*z,f=1/depth
    const X=x+p.x*f*430*k,Y=y+p.y*f*430*k
    if(X<-60||Y<-60||X>s.w+60||Y>s.h+60)continue
    const size=Math.min(150,25*f)*k
    c.globalAlpha=Math.min(1,z*9)*Math.min(1,(1-z)*5)*(.36+.56*Math.min(1,f*.55))
    c.drawImage(glyph(p.n,false),X-size/2,Y-size/2,size,size)
  }
  c.globalAlpha=1
}
const shark:Point[]=[[-156,2],[-112,-22],[-54,-37],[-14,-41],[14,-88],[36,-37],[88,-21],[122,-14],[160,-64],
  [147,-5],[157,36],[117,7],[70,17],[32,23],[14,68],[-22,28],[-88,24],[-156,2]]
function along(points:Point[],u:number):Point{
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]))
  let d=u*lengths.reduce((a,b)=>a+b)
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1){
      const v=Math.min(1,d/lengths[i]);return [mix(points[i][0],points[i+1][0],v),mix(points[i][1],points[i+1][1],v)]
    }
    d-=lengths[i]
  }
  return points[0]
}
function strand(c:C,points:Point[],u:number,color='#ffd98c',width=3){
  if(u<=0)return
  const p=new Path2D(),n=70
  for(let i=0;i<=n;i++){
    if(i/n>u)break
    p.lineTo(...along(points,i/n))
  }
  p.lineTo(...along(points,u))
  c.save();c.lineJoin='round';c.lineCap='round'
  paint(c,p,null,width*3.2,'#ffb44338');paint(c,p,null,width,color);c.restore()
}
export const drawn=[[.75,1.75],[1.95,3.15],[3.3,4.4]] as const
export const discoveries=drawn.map(([,b])=>b)
export const names=['8-letter genetic code','Shark smell receptors','Natural gene editors']
// All three figures share a box 330 wide by 190 tall.
export function figure(c:C,i:number,t:number,u:number,agents=true){
  if(i===0){
    const word='GATTACAGCTTGACCA'
    for(let j=0;j<16;j++){
      const v=ease(j/16-.02,j/16+.05,u),x=-154+j*20.5,g=letters.indexOf(word[j])
      dissolve(c,v,()=>{
        const size=35
        c.drawImage(glyph(g,true),x-size/2,-size/2-4,size,size)
        rect(c,x-9.4,17,18.8,9,2.5,j<8?gold:cyan)
      })
    }
    for(const [a,color] of [[0,gold],[8,cyan]] as const){
      const v=ease(a/16+.36,a/16+.52,u)
      dissolve(c,v,()=>{
        const x=-164+a*20.5
        paint(c,'M'+x+' -24V-38H'+(x+163)+'V-24',null,3,color)
        text(c,'8',x+82,-47,38,color,'900 Gotham','center')
      })
    }
  }else if(i===1){
    strand(c,shark,u)
    const v=ease(.72,1,u)
    dissolve(c,v,()=>{
      oval(c,-116,-7,5,5,'#fff6d8');halo(c,-116,-7,17,17,'gold')
      for(let j=0;j<3;j++)line(c,[-78+j*11,-15],[-81+j*11,12],2.6,'#ffd98c')
      // Scent reaches the nose.
      for(let j=0;j<3;j++){
        const q=(t*.6+j/3)%1
        dissolve(c,Math.sin(q*Math.PI),()=>oval(c,-228+q*60,-6+15*Math.sin(j*2.4+q*3),4.6,4.6,cyan))
      }
    })
    for(let j=0;j<shark.length-1;j++){
      const near=ease(j/17-.01,j/17+.04,u)
      dissolve(c,near,()=>c.drawImage(glyph(j*7%4,true),shark[j][0]-15,shark[j][1]-15,30,30))
    }
  }else{
    const snip=.27+.17*Math.cos(t*4.2)
    // The strand it is about to cut.
    const v=ease(.02,.45,u)
    dissolve(c,v,()=>{
      for(const side of [-1,1]){
        const p=new Path2D()
        for(let j=0;j<=30;j++){const q=j/30;p.lineTo(112+side*17*Math.cos(q*9+t*.7),-88+q*176)}
        paint(c,p,null,3.4,side<0?cyan:'#ffd98c')
      }
      for(let j=0;j<11;j++){const q=(j+.5)/11,w=17*Math.cos(q*9+t*.7);line(c,[112-w,-88+q*176],[112+w,-88+q*176],2.2,'#fff1c4aa')}
    })
    for(const side of [-1,1]){
      const w=ease(.3,.95,u)
      dissolve(c,w,()=>{
        c.save();c.rotate(side*snip)
        const blade='M-60 0L0 -4L104 -2Q60 '+(side*11)+' 0 '+(side*8)+'L-60 5Z'
        paint(c,blade,'#ffd98c55',3,'#ffe3a4')
        c.save();c.translate(-92,side*7);oval(c,0,0,32,22,'#0b1d3000',side*.2,5,'#ffd98c');c.restore()
        c.restore()
      })
    }
    dissolve(c,ease(.6,1,u),()=>{oval(c,0,0,6,6,pearl,0,2,edge)})
  }
  if(agents&&u>0&&u<1){
    for(let j=0;j<3;j++){
      const q=Math.max(0,u-j*.05)
      const [x,y]=i===1?along(shark,q):i===0?[-160+q*322,-4+18*Math.sin(q*30+j)]:[mix(-120,118,q),62*Math.sin(q*13+j*2)]
      halo(c,x,y,34-j*7,34-j*7,'cyan');sparkle(c,x,y,15-j*3,.2)
    }
  }
}
function searchers(s:Set,t:number){
  const {c,x,y,k}=s
  c.save();c.translate(x,y);c.scale(k,k)
  for(let i=0;i<22;i++){
    const f=.5+.5*rand(i*5),at=(q:number):Point=>[
      520*Math.sin(q*f*1.45+i*2.1)+70*Math.sin(q*3.1+i),410*Math.sin(q*f*1.9+i*3.7)+40*Math.cos(q*2.7+i)]
    for(let j=9;j>=0;j--){
      const [a,b]=at(t-j*.032)
      dissolve(c,(1-j/10)*.75,()=>oval(c,a,b,4.4-j*.36,4.4-j*.36,i%4?'#a7fff0':'#ffe5a6'))
    }
    const [a,b]=at(t);halo(c,a,b,19,19,i%4?'cyan':'gold')
  }
  c.restore()
}
// Where each find sits in the sky, in the common 800-unit frame.
export const berths:[number,number,number][]=[[-40,-262,1.62],[-6,-34,1.5],[14,244,1.3]]
export function sky(s:Set,t:number){
  const {c,w,h,x,y,k,a}=s
  c.save()
  cover(c,a.sidereal,w,h)
  c.fillStyle='#04101fb8';c.fillRect(0,0,w,h)
  spot(c,x,y,620*k,520*k,'#1c5a7a5c','#0a1c3000')
  field(s,t);searchers(s,t)
  c.restore()
}
export function label(c:C,i:number,v:number,y:number,size=27){
  dissolve(c,v,()=>{
    const w=names[i].length*size*.6+36
    rect(c,-w/2,y-size*.98,w,size*1.5,9,'#071a2ce0',1.8,i===0?gold:i===1?cyan:'#ffb48a')
    text(c,names[i],0,y,size,pearl,'600 Jet','center')
  })
}
export const progress=(i:number,t:number)=>Math.min(1,Math.max(0,(t-drawn[i][0])/(drawn[i][1]-drawn[i][0])))
export const flare=(i:number,t:number)=>pulse(t,drawn[i][1]+.05,.16)
