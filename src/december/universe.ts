import {type Set,type C,rand,TAU,sheet,spot,cover,locate,dissolve,
  halo,sparkle,ease,sparkTrail} from './stage.ts'
import {star,join,expansion} from './departure.ts'
import {emptied} from '../overture/kept.ts'

// The blue stars trace the outer edge of each arm. Dust lanes lie on
// the inner edge, against an older gold stellar population. The texture
// is made in its local disk plane, before inclination and foreshortening.
// It takes long, so it rests after every part.
function* galaxy(i:number):Generator<void,HTMLCanvasElement>{
  const q=sheet(800,800)
  q.translate(400,400)
  const n=[2,4,2][i],twist=[3.91,2.91,-2.14][i],phase=i*Math.PI*.28
  const blues=['#99ccff','#f7b068','#94ecff'],lilac=['#b1b1ff','#f090ab','#ffcc99']
  spot(q,0,0,362,362,'#fff6daab','#edba823a','#acc5ff22','#7287da00')
  for(let arm=0;arm<n;arm++){
    for(let j=0;j<228;j++){
      const r=12+1.44*j,a=arm*TAU/n+phase+twist*Math.log(1+j/32)
      const x=r*Math.cos(a),y=r*Math.sin(a)
      const b=33+14*Math.cos(j*.017+arm)
      q.globalAlpha=.155*(1-ease(142,227,j))
      spot(q,x,y,b*2,b*2,j<60?'#ffcf90':blues[i],'#b8adff44','#6f59ea00')
      q.globalAlpha=.233*(1-ease(152,221,j))
      const d=(r-b*.88)
      spot(q,d*Math.cos(a),d*Math.sin(a),b*.92,b*.92,'#321e29','#240d3200')
      if(j%76===75)yield
    }
  }
  q.globalCompositeOperation='lighter'
  for(let j=0;j<7200;j++){
    const f=j*233+137*i+43,u=rand(f),arm=j%n
    const r=u*330,b=rand(f+3)
    const angle=phase+arm*TAU/n+twist*Math.log(1+r/46)+
      (j%8?.604:TAU)*(rand(f+7)+rand(f+13)-1)*(.95-.47*u)
    const radius=r+33*(rand(f+21)-.48)
    const x=radius*Math.cos(angle),y=radius*Math.sin(angle)
    q.globalAlpha=.8*(1-ease(.71,1.05,u))*(.11+.85*rand(f+37))
    q.fillStyle=u<.35?'#ffde9d':j%5===0?lilac[i]:blues[i]
    const s=.48+b**5*1.64
    if(b>.97){
      halo(q,x,y,8*s,8*s,j%5===0?'rose':'cyan')
      if(b>.993)sparkle(q,x,y,5.4*s,phase)
    }
    q.fillRect(x,y,s,s)
    if(j%600===599)yield
  }
  q.globalAlpha=1
  halo(q,0,0,111,105)
  halo(q,0,0,59,58,'white')
  return q.canvas
}
const disks:HTMLCanvasElement[]=[]
let growing:ReturnType<typeof galaxy>|undefined
// One part of one galaxy, for the pictures before they are needed. If it fails, for instance
// because memory is short, the next picture begins it anew.
export function develop(){
  if(disks.length===3)return
  const steps=growing??=galaxy(disks.length)
  growing=undefined
  const {done,value}=steps.next()
  if(done)disks.push(value)
  else growing=steps
}
// After a jump all that is missing is done at once.
export function developed(){while(disks.length<3)develop()}
export function clearDisks(){disks.length=0;growing=undefined}
emptied(clearDisks)
export function disk(c:C,t:number,x:number,y:number,i:number,size:number,angle:number,tilt:number){
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(1,tilt);c.rotate(t*.134*(i%3===2?-1:1)+rand(i*31)*TAU)
  c.globalCompositeOperation='screen'
  c.drawImage(disks[i%3],-size,-size,2*size,2*size)
  c.restore()
  halo(c,x,y,.173*size,.173*size,i%3===2?'cyan':'gold')
  halo(c,x,y,.078*size,.078*size,'white')
}
export const neighbourhood=[
  [-187,-82,84,.63,.53],[113,-142,70,-.61,.37],[172,71,77,-.27,.65],
  [-97,139,73,-.81,.42],[-211,35,43,-.21,.4],[181,-43,35,.74,.3],
  [68,197,36,.79,.7],[-18,-220,52,.09,.26],[-360,-189,111,.48,.63],
  [372,-244,109,.93,.52],[378,239,138,-.73,.52],[-343,287,135,-.24,.55]
]
// A moving light that leaves the big galaxy. It is out of the picture before the
// camera has found the board of the next scene.
export function courier(c:C,t:number){
  const fly=Math.max(0,t-5.17)
  if(!fly)return
  const a=fly*fly*235,b=65*Math.sin(fly*3.14)-104*fly
  const angle=Math.atan2(204*Math.cos(fly*3.14)-104,470*fly)
  dissolve(c,ease(0,.21,fly),()=>{
    c.save();c.translate(a,b);c.scale(.2+fly*.84,.2+fly*.84)
    sparkTrail(c,0,0,angle,16+fly**4*14)
    sparkle(c,0,0,29+fly**4*17,t*1.67)
    c.restore()
  })
}
// Every galaxy as this scene leaves it, the big one first: place, size, angle, tilt.
export const everyone=[[0,0,169/1.29*1.26,-.41,.687],...neighbourhood]
// Which part of the painting a frame shows, and the night over it.
export const framing=[.67,.43] as const,veil='#07132b43'
// Only the stars between these edges are drawn. The House's board (vote.ts) lets them fade.
export function stars(c:C,t:number,[left,top,right,bottom]:readonly number[],show=1){
  const g=expansion(Math.max(0,t))
  for(let j=1;j<=490;j++){
    const a=rand(j*37)*TAU,r=140+Math.sqrt(rand(j*41))*1030
    const i=r*Math.cos(a),b=r*Math.sin(a)
    const v=.77+.21*Math.sin(t*(.91+rand(j))+j)
    const z=1+(g-1)*(.02+.62*rand(j*71))
    const dx=i*z,dy=b*z
    if(dx<left||dx>right||dy<top||dy>bottom)continue
    const size=1.56+rand(j+3)**4*5
    c.globalAlpha=v*.83*show
    if(j%13===0){
      halo(c,dx,dy,size*3,size*3,j%2?'gold':'cyan')
      sparkle(c,dx,dy,size*1.6,.13)
    }else{
      c.fillStyle=j%4?'#b6caff':'#ffcf8f'
      c.fillRect(dx,dy,size*.52,size*.48)
    }
  }
  c.globalAlpha=1
}
export function cosmos(s:Set){
  const {c,w,h,k,x,y,a,t}=s
  developed()
  cover(c,a.universe,w,h,...framing)
  c.fillStyle=veil;c.fillRect(0,0,w,h)
  locate(s)
  const g=expansion(Math.max(0,t))
  const left=-x/k,right=(w-x)/k,top=-y/k,bottom=(h-y)/k
  const main=151+18*ease(.28,3,t)
  c.save();c.globalCompositeOperation='lighter'
  stars(c,t,[left,top,right,bottom])
  // All centres accelerate apart. Bound disks spin but retain their
  // own diameters. No zoom of the background or stretching of galaxies.
  for(const [i,[u,v,b,angle,tilt]] of neighbourhood.entries()){
    const X=g*u,Y=g*v
    if(X<left-b||X>right+b||Y<top-b||Y>bottom+b)continue
    dissolve(c,.42+.54*rand(i+71),()=>disk(c,t,X,Y,i+1,b*1.29,angle,tilt))
  }
  disk(c,t,0,0,0,main*1.26,-.41,.687)
  const glow=star(join+Math.min(0,t)).radius*(1-ease(0,1.38,t))
  if(glow>0){
    halo(c,0,0,glow*3.8,glow*3.8)
    halo(c,0,0,glow*7,glow*.23,'white')
    sparkle(c,0,0,glow,-(.71*(1.28+t)))
  }
  courier(c,t)
  c.restore()
}
