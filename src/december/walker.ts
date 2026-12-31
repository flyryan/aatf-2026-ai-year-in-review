import {type C,ease,mix,sat,rect,spot,oval,tint,paint} from './stage.ts'
import {glow} from '../overture/paint.ts'

// The one who walks out on the bridge in the strait (strait.ts): five painted parts, joined at the
// hips, the knees, the ankles and one shoulder. A Seedance study of the same person showed how the
// weight goes over the standing leg, when the heel comes up and how the coat follows; the steps
// themselves are worked out here. Lengths are parts of the person's height, times are the shot's.
export const step={from:48,every:1.6/3,long:.36} as const
// How much deeper the bridge gets for the length of one person.
export const deeper=1/8
// The hips' depth. One pace, all the way: they pass the first tower long after its two lanterns
// have gone out, when the snow closes in.
export const at=(t:number)=>1.15+(t-52.8)*step.long/step.every*deeper
// The soles that touch down, one after the other: even ones left, odd ones right.
export const touches=(from:number,to:number)=>{
  const out:number[]=[];for(let n=Math.ceil((from-step.from)/step.every);step.from+n*step.every<to;n++)out.push(+(step.from+n*step.every).toFixed(3))
  return out
}
const stands=1.24,ankle=.075,ball=.055,heel=-.04,lead=.18,bone=.226,hips=.5
// One foot, seen from its side: how far it is before the hips, how high, and which way it points.
export function foot(side:0|1,t:number){
  const u=(t-step.from)/step.every,last=2*Math.floor((u-side)/2)+side,a=u-last
  let on=(last-u)*step.long+lead,turn:number,up=0
  if(a<stands)turn=a<.22?.36*(1-ease(0,.22,a)):-1.12*sat((a-.7)/(stands-.7))**1.6
  else{
    // The heel goes on up while the knee folds, and only then the foot comes through.
    const w=(a-stands)/(2-stands)
    on+=2*step.long*mix(w,w*w*(3-2*w),.75)
    turn=w<.2?mix(-1.12,-1.36,Math.sin(Math.PI/2*w/.2)):w<.7?mix(-1.36,.1,ease(.2,.7,w)):mix(.1,.36,ease(.7,1,w))
    up=.036*Math.sin(Math.PI*w)**1.2
  }
  // Heel first, and off again over the ball.
  const round=mix(ball,heel,ease(-.08,.08,turn)),s=Math.sin(turn),k=Math.cos(turn)
  return {on,turn,up,down:a<stands,ankle:[on+round-round*k-ankle*s,up-round*s+ankle*k] as const}
}
export function pose(t:number){
  const u=(t-step.from)/step.every
  // Lowest just after a foot has come down, and over the leg that stands.
  const up=hips-.011*Math.cos(TAU*(u-.08)),over=-.011*Math.sin(Math.PI*(u-.08))
  const legs=([0,1] as const).map(side=>{
    const f=foot(side,t),[x,y]=f.ankle,dy=up-y,d=Math.min(2*bone-.0005,Math.hypot(x,dy)),bend=Math.sqrt(bone*bone-d*d/4)
    const n=Math.hypot(x,dy)
    return {...f,side,hip:[0,up] as const,knee:[x/2+bend*dy/n,(up+y)/2+bend*x/n] as const}
  })
  return {u,up,over,legs}
}
const TAU=2*Math.PI

// Where the parts lie in the picture (art/december/strait/pack.mjs prints this).
const parts={body:[2,2,273,662],arm:[279,2,111,381],thigh:[394,2,102,263],shin:[500,2,89,248],boot:[593,2,106,109]} as const
const tall=900
type Dot=readonly [number,number]
export type Ground=(across:number,on:number,up:number)=>Dot
// `ground` puts a place beside, before and above the person's middle on the picture.
export function walker(c:C,im:CanvasImageSource,ground:Ground,high:number,t:number){
  const {u,up,over,legs}=pose(t),k=high/tall
  const part=(name:keyof typeof parts,x:number,y:number)=>{const [X,Y,w,h]=parts[name];c.drawImage(im,X,Y,w,h,-x,-y,w,h)}
  // A bone's part, from one joint to the next, as long as we see it.
  const limb=(name:'thigh'|'shin',a:Dot,b:Dot,from:Dot,to:Dot)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1]
    c.save();c.translate(a[0],a[1]);c.rotate(Math.atan2(dy,dx)-Math.atan2(to[1]-from[1],to[0]-from[0]))
    c.scale(k,Math.hypot(dx,dy)/Math.hypot(to[0]-from[0],to[1]-from[1]));part(name,from[0],from[1]);c.restore()
  }
  for(const l of legs){const [x,y]=ground(l.side?.035:-.035,l.on+.01,0);spot(c,x,y,high*.075,high*.022,l.down?'#03061490':'#03061448','#03061400')}
  const middle=ground(over,0,0);spot(c,middle[0],middle[1],high*.2,high*.055,'#03061478','#03061400')
  // The right leg is behind the left one.
  for(const l of [legs[1],legs[0]]){
    const out=l.side?.042:-.042,hip=ground(out+over,...l.hip),knee=ground(out*.95+over*.6,...l.knee),foot=ground(out*.85,...l.ankle)
    c.save();c.translate(foot[0],foot[1]);c.rotate(.16+l.turn*.92);c.scale(k*.9,k);part('boot',80,50);c.restore()
    limb('thigh',hip,knee,[50,40],[50,226])
    limb('shin',knee,foot,[45,34],[45,226])
  }
  // The coat: stiff down to the belt, and below it the cloth comes after the legs.
  const [bx,by,bw,bh]=parts.body,belt=392,hip=ground(over,0,up),lean=-.022+.012*Math.sin(Math.PI*(u-.08))
  c.save();c.translate(hip[0],hip[1]);c.rotate(lean);c.scale(k,k);c.translate(-132,-450)
  c.drawImage(im,bx,by,bw,belt+1,0,0,bw,belt+1)
  const strips=18,open=.5+.5*Math.cos(TAU*(u-.12)),late=Math.sin(Math.PI*(u-.42))
  for(let i=0;i<strips;i++){
    const y0=belt+(bh-belt)*i/strips,y1=belt+(bh-belt)*(i+1)/strips,v=((i+.5)/strips)**1.5,wide=1+v*(.075*open-.02)
    c.drawImage(im,bx,by+y0,bw,Math.min(y1-y0+1.5,bh-y0),132-132*wide+v*13*late,y0,bw*wide,Math.min(y1-y0+1.5,bh-y0))
  }
  // The arm with the light hardly swings; the light swings after it.
  const swings=.035-.06*Math.cos(Math.PI*(u-.1))
  c.translate(37,205);c.rotate(swings);part('arm',74,40)
  c.restore()
  // The fist again, on the picture itself: the light always hangs straight down from it.
  const turn=(x:number,y:number,a:number):Dot=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
  const [ax,ay]=turn(51-74,366-40,swings),[fx,fy]=turn(37-132+ax,205-450+ay,lean)
  return {hand:[hip[0]+fx*k,hip[1]+fy*k] as Dot,sway:.09*Math.cos(Math.PI*(u-.45))}
}
// Their own light.
export function light(c:C,[x,y]:Dot,sway:number,high:number){
  const r=high*.034,drop=r*3.1,X=x+drop*Math.sin(sway)
  c.save();c.globalCompositeOperation='lighter'
  glow(c,X,y+drop*.7,high*.4,high*.4,'#ffc46a4c','#ff9a3a10','#00000000')
  c.restore()
  c.save();c.translate(x,y);c.rotate(-sway)
  const ring=new Path2D();ring.arc(0,r*.35,r*.62,0,TAU);c.strokeStyle='#0a0f20';c.lineWidth=Math.max(.8,r*.2);c.stroke(ring)
  paint(c,new Path2D(`M${-r*.45} ${r*.95}L${r*.45} ${r*.95}L${r*.95} ${r*1.5}L${-r*.95} ${r*1.5}Z`),'#3a4a70',Math.max(.7,r*.14),'#070c1c')
  rect(c,-r*.76,r*1.5,r*1.52,r*2.1,r*.16,tint(c,0,r*1.5,0,r*3.6,'#ffd685','#fff6d2'),Math.max(.7,r*.16),'#1a1420')
  oval(c,0,r*2.75,r*.24,r*.46,'#ffffff')
  rect(c,-r*.95,r*3.6,r*1.9,r*.36,r*.1,'#3a4a70',Math.max(.7,r*.14),'#070c1c')
  c.restore()
}
export function pool(c:C,[x,y]:Dot,high:number){
  c.save();c.globalCompositeOperation='lighter';glow(c,x,y,high*.8,high*.24,'#ffc46a9c','#ff9a3a2c','#00000000');c.restore()
}
