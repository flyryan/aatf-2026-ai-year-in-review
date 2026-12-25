import {source} from './plates.ts'
import {type C,type Point,ease,mix,piece,pulse,scaled,sheet,spot,tint} from './paint.ts'
import {sat} from '../stage/math.ts'
import {startTimes} from './terminals.ts'
import {whole as all} from '../stage/whole.ts'

// Skunky's far arm is painted. tools/overture-arm.py straightens it into a strip
// that runs from the wrist to the shoulder and puts three paws below it: flat on
// the page, half open, and pointing. The film bends the strip along the arm of
// every frame. All positions are in the 1000 units of the desk.
const unit=.2532
const strip={half:149,wrist:10,elbow:397,end:736}
const cel={size:584,x:501,y:272,top:304,step:590}
// From the wrist to the tip of the pointing finger.
export const finger=118.7
type Paw=0|1|2
export type Arm={shoulder:Point,elbow:Point,wrist:Point,turn:number,paw:Paw}

let painted:HTMLCanvasElement|undefined,warm:HTMLCanvasElement|undefined
// The pointing paw in the light of the terminals, strongest at the fingertip.
function glowing(im:HTMLCanvasElement){
  if(!warm){
    const c=sheet(cel.size,cel.size),n=cel.size,paw=()=>c.drawImage(im,2*cel.step,cel.top,n,n,0,0,n,n)
    paw()
    c.globalCompositeOperation='lighter';paw();paw();paw();paw()
    c.globalCompositeOperation='multiply';c.fillStyle='#ffbf6b';c.fillRect(0,0,n,n)
    c.globalCompositeOperation='destination-in';paw()
    c.fillStyle=tint(c,20,150,cel.x,330,'#000','#000000c4','#0000005c','#0000');c.fillRect(0,0,n,n)
    warm=c.canvas
  }
  return warm
}
function plate(image:HTMLImageElement){
  // Only keep what was really there, or one early frame would cost him his arm for good.
  if(!painted&&image.naturalWidth){
    const c=sheet(image.naturalWidth,image.naturalHeight)
    c.drawImage(source(image),0,0)
    // Behind the scarf the fur falls into the shade of his head.
    c.globalCompositeOperation='source-atop'
    c.fillStyle=tint(c,strip.elbow-60,0,strip.end-30,0,'#19182000','#1918206e','#191820c4')
    c.fillRect(0,0,strip.end,2*strip.half)
    painted=c.canvas
  }
  return painted
}

const minus=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1]]
const between=(a:Point,b:Point,k:number):Point=>[mix(a[0],b[0],k),mix(a[1],b[1],k)]
export function drawArm(c:C,image:HTMLImageElement,{shoulder,elbow,wrist,turn,paw}:Arm,light=0){
  const im=plate(image)
  if(!im)return
  const lower=minus(elbow,wrist),upper=minus(shoulder,elbow),whole=minus(shoulder,wrist)
  const l=Math.hypot(...lower),u=Math.hypot(...upper),w=Math.hypot(...whole)
  // One smooth line leaves the paw in its direction and passes the elbow.
  const start:Point=[l*Math.cos(turn),l*Math.sin(turn)]
  const middle=(k:number):Point=>[whole[0]/w*k,whole[1]/w*k]
  const line=(a:Point,b:Point,p:Point,q:Point,k:number):Point=>{
    const h=k*k*(3-2*k),i=k*(1-k)**2,j=k*k*(k-1)
    return [mix(a[0],b[0],h)+i*p[0]+j*q[0],mix(a[1],b[1],h)+i*p[1]+j*q[1]]
  }
  const at=(k:number)=>k<1?line(wrist,elbow,start,middle(l),k):line(elbow,shoulder,middle(u),upper,k-1)
  c.save()
  c.imageSmoothingQuality='medium'
  // Lay it in pieces, many where it bends and few where it is straight.
  const rough=Array.from({length:49},(_,i)=>at(i/24)),bends=[0]
  const heading=(a:Point,b:Point)=>Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let i=1,last=turn;i<49;i++){
    const next=heading(rough[i-1],rough[i]),d=Math.hypot(...minus(rough[i],rough[i-1]))
    bends.push(bends[i-1]+d/3.2+Math.abs(next-last)*strip.half*unit/.9)
    last=next
  }
  const n=Math.ceil(bends[48]),bits:[Point,number][]=[]
  for(let i=0,j=1;i<=n;i++){
    const want=bends[48]*i/n
    while(j<48&&bends[j]<want)j++
    const k=(j-1+sat((want-bends[j-1])/(bends[j]-bends[j-1])))/24
    bits.push([at(k),k])
  }
  const along=(k:number)=>k<1?mix(strip.wrist,strip.elbow,k):mix(strip.elbow,strip.end,k-1)
  for(let i=n-1;i>=0;i--){
    const [a,from]=bits[i],[b,to]=bits[i+1],[x,y]=minus(b,a),d=Math.hypot(x,y)||1
    const sx=along(from),sw=along(to)-sx
    // On the outside of a bend the pieces fan out. Let each reach the next one.
    const gap=.8+strip.half*unit*(i<n-1?Math.abs(heading(b,bits[i+2][0])-Math.atan2(y,x)):0)
    const over=Math.min(strip.end-sx-sw,gap*sw/d)
    c.save()
    c.transform(x/d,y/d,-y/d,x/d,...a)
    piece(c,im,sx,0,sw+over,2*strip.half,0,-strip.half*unit,d*(1+over/sw),2*strip.half*unit)
    c.restore()
  }
  c.translate(...wrist);c.rotate(turn)
  scaled(c,im,paw*cel.step,cel.top,cel.size,cel.size,-cel.x*unit,-cel.y*unit,cel.size*unit,cel.size*unit)
  if(light>0&&paw===2){
    c.globalCompositeOperation='screen';c.globalAlpha*=light
    scaled(c,glowing(im),0,0,cel.size,cel.size,-cel.x*unit,-cel.y*unit,cel.size*unit,cel.size*unit)
  }
  c.restore()
  all(c)
}

// The elbow leans on the desk and the paw lies on the page. Then the paw takes
// the corner of the leaf. The body moves behind both.
export function resting(x:number,y:number,shift=0,corner=0):Arm{
  const lift=Math.sin(Math.PI*corner)
  return {
    shoulder:[625+x+14*corner,366+y],
    elbow:[575+8*shift+30*corner,452+5*corner],
    wrist:[524+8*shift+46*corner,424+2*shift+24*corner-12*lift],
    turn:.58-.2*lift,paw:0
  }
}
export function deskShadow(c:C,{elbow,wrist}:Arm,raised:number){
  c.save();c.globalAlpha*=1-.8*raised
  spot(c,mix(wrist[0],elbow[0],.3),452,93,18,'#261208da','#2d1c1100')
  spot(c,wrist[0]-46,456,65,14,'#210c06af','#34180300')
  spot(c,elbow[0]-3,elbow[1]+27,46,10,'#210c06a8','#34180300')
  c.restore()
}

// Raise the paw from `rest` until the finger lies on the line to `target`. The
// wrist goes ahead and the finger follows. `reach` is how far the wrist gets from
// the shoulder. With `touch` the tip ends at the target, less `back`.
export function pointing(rest:Arm,target:Point,reach:number,raise:number,lowering:boolean,touch=0,back=0,height=46):Arm{
  if(raise<=0)return rest
  const [x,y]=rest.shoulder,eye:Point=[x-12,y+height]
  const [u,v]=minus(eye,target),d=Math.hypot(u,v),angle=Math.atan2(v,u)
  const far=mix(Math.max(finger,d-reach),finger+back,touch)
  const aim:Point=[target[0]+u/d*far,target[1]+v/d*far]
  const swing=Math.sin(Math.PI*raise)
  const wrist=between(rest.wrist,aim,raise)
  // Up it goes close to him, and down in a wider bow, clear of his face.
  wrist[0]+=(lowering?-26:13)*swing;wrist[1]-=(lowering?8:20)*swing
  const turn=mix(rest.turn,angle,ease(.12,1,raise))+(lowering?.2:-.36)*swing
  // Two bones of one length. The elbow hangs below the line between them.
  const [a,b]=minus(rest.shoulder,wrist),span=Math.hypot(a,b)
  const drop=Math.sqrt(Math.max(12**2,104**2-(span/2)**2))
  const bent:Point=[wrist[0]+a/2-b/span*drop,wrist[1]+b/2+a/span*drop]
  return {
    shoulder:rest.shoulder,wrist,turn,elbow:between(rest.elbow,bent,ease(0,.8,raise)),
    paw:raise<(lowering?.2:.26)?0:raise<(lowering?.55:.7)?1:2
  }
}

// He counts the terminals with the beat. Each one lights as the finger comes to
// it, and the last as the tip touches its edge.
const beats=startTimes.slice(1)
export function counting(rest:Arm,t:number,tile:(i:number)=>Point):{arm:Arm,raised:number,light:number}{
  const up=ease(7.52,8.15,t),down=ease(10.72,11.62,t),raised=up*(1-down)
  const step=(t:number)=>beats.slice(1).reduce((n,at)=>n+ease(at-.3,at-.02,t),1)
  const to=(n:number)=>{
    const i=Math.min(3,Math.floor(n))
    return between(tile(i),tile(i+1),sat(n-i))
  }
  // A short push with every beat, and he lets go of the last one.
  const push=beats.slice(0,3).reduce((n,at)=>n+pulse(t,at+.02,.07),0)
  const back=9*ease(10.46,10.62,t)
  const ahead=step(t+.05),touch=ease(3,4,ahead),reach=148+5*(ahead-1)+8*push
  const arm=pointing(rest,to(ahead),reach,raised,down>0,touch,back,-30)
  const lag=pointing(rest,to(step(t-.03)),reach,raised,down>0,touch,back,-30)
  // Every terminal that is on lights his paw a little more, and the last one,
  // right at the fingertip, the most.
  const light=.42+.08*step(t)+.26*ease(3.6,4,step(t))*(1-.5*ease(10.3,10.9,t))
  return {arm:{...arm,turn:lag.turn},raised,light:Math.min(1,light)}
}
