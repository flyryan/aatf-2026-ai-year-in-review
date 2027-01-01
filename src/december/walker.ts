import {type C,ease,mix,sat,rect,spot,oval,tint,paint,dissolve} from './stage.ts'
import {glow} from '../overture/paint.ts'
import {edge,type See} from './bridge.ts'

// The one who walks out on the bridge in the strait (strait.ts), seen from behind: painted parts,
// joined at the shoulders, the knees and the ankles. A Seedance study of the same person showed how
// the weight goes over the standing leg, when the heel comes up and the sole turns to us, and how the
// coat follows; the steps themselves are worked out here. Every joint is a place on the bridge in
// meters, and the camera of bridge.ts puts it on the picture. In `foot` and `pose` lengths are parts
// of the person's height; times are the shot's.
export const step={from:48,every:1.6/3,long:.36} as const
export const size=1.75
// The hips' place, in meters from us. One pace, all the way: the first step on the boards falls on
// 51.2, and they are through the first gate before the snow closes in.
export const onto=51.2
export const at=(t:number)=>edge-.195+(t-onto)*step.long/step.every*size
// The soles that touch down, one after the other: even ones left, odd ones right.
export const touches=(from:number,to:number)=>{
  const out:number[]=[];for(let n=Math.ceil((from-step.from)/step.every);step.from+n*step.every<to;n++)out.push(+(step.from+n*step.every).toFixed(3))
  return out
}
// How high the ground is where the sole lands that comes down at `t`: the snow on the quay, the one
// step of stone, and then the boards.
export const level=(t:number)=>t>onto-.01?0:t>onto-step.every-.01?-.15:-.3
const ankle=.075,ball=.055,tip=.105,heel=-.04,lead=.18,bone=.226,hips=.5
// A foot whose next place is higher comes up sooner: seen from above and behind, the leg that stays
// back would look far too long.
const climbs=(last:number)=>level(step.from+(last+2)*step.every)>level(step.from+last*step.every)
const stays=(last:number)=>climbs(last)?{lifts:.3,stands:1.02}:{lifts:.7,stands:1.24}
// One foot, seen from its side: how far it is before the hips, how high, and which way it points.
export function foot(side:0|1,t:number){
  const u=(t-step.from)/step.every,last=2*Math.floor((u-side)/2)+side,a=u-last,{lifts,stands}=stays(last)
  let on=(last-u)*step.long+lead,turn:number,up=0
  if(a<stands)turn=a<.22?.36*(1-ease(0,.22,a)):-1.12*sat((a-lifts)/(stands-lifts))**1.6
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
const parts={body:[2,2,251,656],left:[257,2,92,361],right:[353,2,83,367],leg:[440,2,91,355],stands:[535,2,72,142],sole:[611,2,75,174]} as const
const tall=900
type Dot=readonly [number,number]
// Everything about the person at `t`, in meters: for the picture and for the tests.
export function figure(t:number){
  const {u,up,over,legs}=pose(t),z=at(t),base=-.3*(1-ease(onto-.78,onto+.3,t)),m=size
  const feet=legs.map(l=>{
    const last=2*Math.floor((u-l.side)/2)+l.side,a=u-last,low=level(step.from+last*step.every),next=level(step.from+(last+2)*step.every)
    const {stands}=stays(last),w=sat((a-stands)/(2-stands)),ground=mix(low,next,ease(0,.55,w))+(next-low)*.35*Math.sin(Math.PI*w),s=Math.sin(l.turn),k=Math.cos(l.turn)
    const x=(l.side?1:-1)*.074,[on,high]=l.ankle,point=(ahead:number,above:number)=>[x,ground+(high+ahead*s+above*k)*m,z+(on+ahead*k-above*s)*m] as const
    // The foot bends at the ball: the toes stay flat on the ground until it has left it.
    const under=point(ball,-ankle),[,by,bz]=under,long=(tip-ball)*m,dips=Math.max(s*long,Math.min(0,ground-by)),toe=[x,by+dips,bz+Math.sqrt(long*long-dips*dips)] as const
    return {side:l.side,down:l.down,turn:l.turn,ground,x,ankle:point(0,0),heel:point(-.045,-ankle),ball:under,toe}
  })
  return {u,z,base,up,over:over*m,feet,legs}
}
export function walker(c:C,im:CanvasImageSource,see:See,t:number,under:()=>void){
  const {u,z,base,up,over,feet}=figure(t),m=size,k=see(1,0,z)[0]-see(0,0,z)[0],q=k*m/tall,high=k*m
  const part=(name:keyof typeof parts,x:number,y:number,from=0,to:number=parts[name][3])=>{const [X,Y,w]=parts[name];c.drawImage(im,X,Y+from,w,to-from,-x,from-y,w,to-from)}
  // A part from one joint to the next, as long as we see it from here.
  const limb=(name:'leg'|'left'|'right',a:Dot,b:Dot,from:Dot,to:Dot,wide:number,top=0,low?:number)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],X=to[0]-from[0],Y=to[1]-from[1]
    c.save();c.translate(a[0],a[1]);c.rotate(Math.atan2(dy,dx)-Math.atan2(Y,X));c.scale(wide,Math.max(wide*.35,Math.hypot(dx,dy)/Math.hypot(X,Y)));part(name,from[0],from[1],top,low);c.restore()
  }
  under()
  // The shadow they throw towards us lies under both feet, and one under each sole.
  const foot0=see(over,Math.min(...feet.map(f=>f.ground)),z);spot(c,foot0[0],foot0[1],.42*k,.13*k,'#03061488','#03061450','#03061400')
  for(const f of feet){const [x,y]=see(f.x,f.ground,f.toe[2]-.09),near=f.down?1:.45;spot(c,x,y,.15*k*(.7+.3*near),.055*k*(.7+.3*near),f.down?'#030614d0':'#03061450','#03061400')}
  // The leg that is further ahead is behind the other one.
  const hipY=base+up*m
  for(const f of [...feet].sort((a,b)=>b.ankle[2]-a.ankle[2])){
    const s=f.side?1:-1,heel=see(...f.heel),low=Math.max(see(...f.ball)[1],see(...f.toe)[1]),ankle=see(...f.ankle),K=see(1,0,f.ankle[2])[0]-see(0,0,f.ankle[2])[0],r=K*m/tall
    // The bent knee, half way between hip and ankle and as far ahead as the bones want it.
    const hx=f.x*.95+over*.8,dy=hipY-f.ankle[1],dz=f.ankle[2]-z,n=Math.hypot(dy,dz),bend=Math.sqrt(Math.max(0,(bone*m)**2-n*n/4))
    const knee=see(mix(hx,f.x,.5)+s*.008,(hipY+f.ankle[1])/2+bend*dz/n,z+dz/2+bend*dy/n),hip=see(hx,hipY,z)
    // How much of the sole we see: the ball of the foot, or the toe in the air, comes below the heel.
    const open=low-heel[1],seen=open/(62*r)
    c.save();c.translate(heel[0],heel[1]);c.scale(-s*r,r)
    // First the heel only leaves the ground, and then the sole turns to us.
    const turned=ease(.13,.34,seen)
    // The shaft is inside the trouser leg.
    if(turned<1)part('stands',44,137,66)
    if(turned>0)dissolve(c,turned,()=>{
      // Its upper part, and the sole as long as it looks.
      c.scale(-1,1);part('sole',31,106,62,107);c.scale(1,Math.min(1.15,seen));part('sole',31,106,106)
    })
    c.restore()
    limb('leg',hip,knee,[45,-50],[45,145],q,0,165)
    limb('leg',knee,ankle,[45,145],[49,326],q,132)
  }
  // The coat: stiff down to the belt, and below it the cloth comes after the legs, each half after
  // its own.
  const top=see(over,base+up*m,z),[bx,by,bw,bh]=parts.body,mid=125,hips=(size-.5*m)/m*tall,belt=392,roll=.014*Math.sin(Math.PI*(u-.08))
  c.save();c.translate(top[0],top[1]);c.rotate(roll);c.scale(q,q);c.translate(-mid,-hips)
  // The rows lap over each other by more than one pixel of the picture, or light would come through.
  const now=c.getTransform(),lap=1.6/Math.hypot(now.c,now.d)
  const rows=14,late=Math.sin(Math.PI*(u-.45))
  // The dark lining in the vent.
  c.fillStyle='#101a33';c.beginPath();c.moveTo(mid-4,belt-4);c.lineTo(mid+4,belt-4);c.lineTo(mid+6,500);c.lineTo(mid+24+late*9,bh-14);c.lineTo(mid-24+late*9,bh-14);c.lineTo(mid-6,500);c.fill()
  for(const s of [-1,1]){
    const f=feet[s<0?0:1],back=sat(.5-(f.ankle[2]-z)/.62),X=s<0?0:mid,w=s<0?mid:bw-mid
    for(let i=0;i<rows;i++){
      const a=i/rows,b=(i+1)/rows,y0=belt+(bh-belt)*a,y1=belt+(bh-belt)*b,v=((a+b)/2)**1.6
      // The half over the leg that is behind comes towards us and hangs lower.
      const Y=(y:number,e:number)=>y+e**1.6*(13*back-5),x=v*(8*late+s*(4+5*back)),wide=w*(1+v*.035*back)
      c.drawImage(im,bx+X,by+y0,w,Math.min(y1-y0+lap,bh-y0),s<0?mid+x-wide:mid+x,Y(y0,a),wide,Y(y1,b)-Y(y0,a)+Math.min(lap,bh-y1))
    }
  }
  c.drawImage(im,bx,by,bw,belt+lap,0,0,bw,belt+lap)
  c.restore()
  // Both arms. The one with the light hardly swings, and the light swings after it.
  const turn=(x:number,y:number):Dot=>[top[0]+q*((x-mid)*Math.cos(roll)-(y-hips)*Math.sin(roll)),top[1]+q*((x-mid)*Math.sin(roll)+(y-hips)*Math.cos(roll))]
  const arm=(s:number,swing:number)=>{
    const a=turn(mid+s*102,190),long=.59*m/1.75,y=base+up*m+(hips-190)/tall*m
    // Where the fist is, seen from here, against where it would hang.
    const still=see(0,y-long,z),now=see(0,y-long*Math.cos(swing),z+long*Math.sin(swing))
    const hand:Dot=[a[0]+s*(33-4*Math.abs(swing)*10)*q-roll*300*q,a[1]+(308*q)+(now[1]-still[1])]
    limb(s<0?'left':'right',a,hand,s<0?[70,25]:[14,25],s<0?[38,333]:[47,333],q)
    return hand
  }
  const far=Math.cos(Math.PI*(u-.1))
  arm(1,-.3*far);const hand=arm(-1,.07*far-.02)
  return {lamp:{hand,sway:.1*Math.cos(Math.PI*(u-.45)),high}}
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
// It lights the ground around them.
export function pool(c:C,see:See,t:number){
  const {z,base}=figure(t),x=-.2,[X,y]=see(x,base,z),[,far]=see(x,base,z+1.5),[,near]=see(x,base,Math.max(1,z-1.3)),k=see(1,0,z)[0]-see(0,0,z)[0]
  c.save();c.globalCompositeOperation='lighter'
  glow(c,X,(far+near)/2,1.55*k,(near-far)/2,'#ffb04a8c','#ff8a2438','#00000000');glow(c,X,y,.7*k,(near-far)*.22,'#ffc05e66','#00000000');c.restore()
}
