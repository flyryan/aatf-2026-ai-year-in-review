import {type C,type Set,type Point,ease,mix,mod,rand,sat,sheet,spot,oval,rect,line,halo,tint,focus,paint,dissolve,TAU} from './stage.ts'
import {glow} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {gauge} from '../september/carriage.ts'
import {lever} from '../september/throttle.ts'
import {rush,travelled,speed as pace} from './thousands.ts'
import {emptied,gone as free} from '../overture/kept.ts'
import {vitrine,wagon,ahead as away,places as spots,cues as theft,under,ready,past as cleared} from './vitrine.ts'
import {strait,away as across,flying,filling,ready as write,past as posted,cues as story} from './strait.ts'
import {arcade,glass,gate as closed,flier,below,apart,past,shine,places,type Scene,cues as sights} from './lineside.ts'

// September's cab at night. Everything outside the glass stands still in one
// world, and only the train moves through it, by way(t) meters. So lamps, rail
// joints, houses and snow can't disagree about how fast it goes, or which way.
export const cues={
  lever:[1.6,2.85],
  // The train slows from the first of these to the second, then rolls on.
  brake:[1.8,4.8],
  sparks:[1.85,2.85,4.5],
  // The third of top speed that it keeps, and where the needle rests for it.
  rest:1/3,needle:.4,
  plan:4.4,
  // Up to `held` it is December 23. Then the same train takes us past three more stories.
  // From `joins` on every picture is the one of `extra` seconds before.
  held:9.6,joins:32.4,extra:24,
  // There a page flies against the glass, and its story takes the whole picture (strait.ts).
  // When it is over, the ride goes on where the page had stopped it.
  insert:{at:32.4,runs:22.4}
}
const [from,to]=cues.brake,joint=8,often=7.5,sag=1.75
const left=(t:number)=>1-sat((t-from)/(to-from))
// 1 is top speed.
export const speed=(t:number)=>{const q=left(t);return cues.rest+(1-cues.rest)*q**sag*(1+sag*(1-q))}
// Rail joints passed since the cut. Whole numbers fall on the bar lines at 0,
// 1.6, 3.2 and 4.8, and on every beat from there on.
function joints(t:number){
  if(t<=from)return often*t
  const q=left(t),span=to-from
  const eased=2/(sag+2)-q**(sag+1)+sag/(sag+2)*q**(sag+2)
  return often*(from+cues.rest*(t-from)+(1-cues.rest)*span*eased)
}
export const way=(t:number)=>joint*joints(t)
function when(n:number){
  let a=0,b=16+cues.extra
  for(let i=0;i<44;i++){const m=(a+b)/2;if(joints(m)<n)a=m;else b=m}
  return +((a+b)/2).toFixed(4)
}
export const clacks=Array.from({length:Math.floor(joints(12.4+cues.extra))+1},(_,n)=>when(n))
// A lamp stands at every fourth joint.
export const lamps=clacks.filter((_,n)=>n%4===1)

// What hangs or stands loosely in the cab answers the brake by itself: the
// driver's view leans forward and swings back, the cord goes on swinging.
const step=1/240,early=-.6,late=13.6+cues.extra
const [leans,swings,blown]=(()=>{
  const n=Math.ceil((late-early)/step)+1
  const lean=new Float32Array(n),swing=new Float32Array(n),blow=new Float32Array(n)
  let a=0,u=0,b=0,v=0,g=0
  for(let i=0;i<n;i++){
    lean[i]=a;swing[i]=b;blow[i]=g
    const t=early+i*step,push=(speed(t)-speed(t+step))/step/(1.456*(1-cues.rest)/(to-from))
    u+=(49*(push-a)-2*.42*7*u)*step;a+=u*step
    v+=(27*(push-b)-2*.1*5.2*v)*step;b+=v*step
    g+=speed(t)**3*step
  }
  return [lean,swing,blow]
})()
function read(list:Float32Array,t:number){
  const x=Math.max(0,Math.min(list.length-1.001,(t-early)/step)),i=Math.floor(x)
  return mix(list[i],list[i+1],x-i)
}

// Fifteen bars at an even speed are a whole number of lamps, joints and sleepers, but not of
// everything that trembles, falls or blows. Each of those makes up its difference on the
// way, too slowly to be seen. So the train arrives in exactly the picture it had left.
type Way={t:number,k:number}
const between=(t:number):Way|undefined=>t>cues.held&&t<cues.joins?{t,k:ease(cues.held+.8,cues.joins-.6,t)}:undefined
const turn=(w:number,t:number,m?:Way)=>w*t-(m?m.k*(mod(w*cues.extra+Math.PI,TAU)-Math.PI):0)
const later=way(cues.held+cues.extra)-way(cues.held),soon=way(cues.joins-cues.extra)
// From one slope to the other: the camera's slow way in, and the same again later.
function closing(t:number,m?:Way){
  const at=(n:number)=>ease(4.2,12,n)
  if(!m)return at(t)
  const a=cues.held,b=cues.joins,n=b-a,u=(t-a)/n,d=(q:number)=>(at(q+.001)-at(q-.001))/.002*n,z=b-cues.extra
  return at(a)*(2*u**3-3*u*u+1)+d(a)*(u**3-2*u*u+u)+at(z)*(3*u*u-2*u**3)+d(z)*(u**3-u*u)
}

// The painting is 600 units wide here. This is the point everything outside
// comes from, in the big window.
const ahead:Point=[500,118]
// Another look at the same ride: how far we have stepped back from the glass, how close we go
// to the middle of the big window, and what is there in place of the night outside.
type Look={back?:number,near?:number,through?:(c:C,v:View)=>void}
const pageAt:Point=[497,96],pageWide=66
function view(w:number,h:number,t:number,m?:Way,look?:Look){
  const f=focus(w,h),{tall}=f
  // Upright, the window stands over the controls. Wide, its right frame closes the
  // picture, and the dark wall at the left is for the words.
  const ratio=w/h,wider=sat((ratio-4/3)/(4/9)),units=tall?345:Math.max(mix(510,579,wider),326*ratio)
  const k=w/units,x=tall?w*.5+100*k:w-(mix(563,592,wider)-ahead[0])*k,y=tall?h*.612-50*k:(ahead[1]-3.5)*k
  // We start with our face at the glass and step back into the cab. That makes
  // the window smaller, never the world behind it.
  const back=look?.back??ease(.12,1.5,t),near=11.5*Math.min(w/1920,h/1080)*(tall?1.75:1)
  const close=1+(tall?.025:.02)*closing(t,m)
  const lean=read(leans,t),shake=speed(t)*k*.3
  const s=Math.exp(mix(Math.log(near),Math.log(k*close),back))*(1+.07*lean)
  if(look?.near){
    // Straight towards the page, until it covers everything.
    const X=mix(f.x,x,back)+(pageAt[0]-ahead[0])*s,Y=mix(f.y,y,back)+(pageAt[1]-ahead[1])*s
    const S=filling(w,h)/pageWide,z=s*(S/s)**look.near,g=(z-s)/(S-s),px=mix(X,w/2,g),py=mix(Y,h/2,g)
    return {x:px-(pageAt[0]-ahead[0])*z,y:py-(pageAt[1]-ahead[1])*z,s:z,f:1000*f.k,tall,lean,back,m}
  }
  return {x:mix(f.x,x,back)+shake*Math.sin(turn(47,t,m))*.6,y:mix(f.y,y,back)+shake*Math.sin(turn(61,t,m)+1)+k*4.2*lean,
    s,f:1000*f.k,tall,lean,back,m}
}
type View=ReturnType<typeof view>

// ------------------------------------------------------------- out of the window
const eye=3.4,night='#071021'
type House={row:number,x:number,z:number,long:number,wide:number,high:number,seed:number}
const houses:House[]=[]
for(let row=0;row<3;row++){
  const side=row===2?1:-1
  for(let z=-30,i=0;z<[405,520,430][row];i++){
    const seed=row*211+i*7+5,long=[24,40,30][row]*(.8+.6*rand(seed))
    houses.push({row,x:side*([15,44,17][row]+9*rand(seed+1)),z,long,wide:[16,34,20][row],
      high:[13,34,20][row]*(.65+.95*rand(seed+2)),seed})
    z+=long+[5,12,14][row]*(.4+1.6*rand(seed+3))
  }
}
houses.sort((a,b)=>b.z-a.z||Math.abs(b.x)-Math.abs(a.x))
const far=Array.from({length:70},(_,i):[number,number,number]=>[(rand(i*3+2)-.62)*900,2+7*rand(i*5+1)**3,i%5])
const nearest=1.4

// The same street stands along the track three times. The last one is `later` meters on, so that
// the last picture has the houses of the first. Of it we see those that stand beside us then, and
// the street between fills each row up to them. Both come out of the snowfall far ahead of us.
const second=way(cues.held+14.4)-way(cues.held)
// A house of the row further off is out of the window long before it is beside us.
const last=(b:House)=>b.z+b.long>=soon+(b.row===1?20:0)
const first=[0,1,2].map(row=>Math.min(...houses.filter(b=>b.row===row&&last(b)).map(b=>b.z)))
const middle=(b:House)=>b.z+b.long>=soon&&b.z+b.long+second<=first[b.row]+later
function street(c:C,v:View,s:number,blur:number,edge:number,only?:(b:House)=>boolean,k=1){
  const {f}=v,floor=3.6,room=4.3
  for(const b of houses){
    const z0=b.z-s,z1=z0+b.long
    if(z1<nearest+.4||z0>430||only&&!only(b))continue
    const a=Math.max(nearest,z0),q=f/a,r=f/z1,X=b.x*q,Y=(eye-b.high)*q
    if(b.x<0?b.x*r< -v.x-20:b.x*r>edge)continue
    const haze=sat(z0/430),top=eye-b.high,there=only?k*(1-sat((z0-214)/24)):1
    if(there<=0)continue
    c.globalAlpha=there
    // The front looks at us, the side runs along the track.
    if(z0>nearest){
      const wide=Math.sign(b.x)*b.wide*q
      c.fillStyle=haze>.5?'#17233d':'#111c33'
      c.fillRect(Math.min(X,X+wide),Y,Math.abs(wide),b.high*q)
      c.fillStyle='#8fb0d1';c.globalAlpha=.55*(1-haze)*there;c.fillRect(Math.min(X,X+wide),Y-.35*q,Math.abs(wide),.45*q);c.globalAlpha=there
    }
    c.beginPath();c.moveTo(X,Y);c.lineTo(b.x*r,top*r);c.lineTo(b.x*r,eye*r);c.lineTo(X,eye*q);c.closePath()
    c.fillStyle=haze>.5?'#14203a':haze>.2?'#101a31':'#0b1427';c.fill()
    c.beginPath();c.moveTo(X,Y);c.lineTo(b.x*r,top*r);c.lineTo(b.x*r,(top-.45)*r);c.lineTo(X,(top-.45)*q);c.closePath()
    c.fillStyle='#a9c4de';c.globalAlpha=.6*(1-haze)*there;c.fill()
    // Lit rooms. At speed each one is drawn out along the track.
    const gold=new Path2D(),warm=new Path2D(),cool=new Path2D(),dark=new Path2D(),bars=new Path2D()
    const columns=Math.floor(b.long/room),floors=Math.floor((b.high-1)/floor)
    const skip=haze>.55?2:1
    for(let i=0;i<columns;i+=skip){
      const w0=z0+1+i*room,w1=w0+2.1+blur
      if(w1<nearest)continue
      const p=f/Math.max(nearest,w0),g=f/w1,x0=b.x*p,x1=b.x*g
      if(Math.abs(x0-x1)<.12)continue
      for(let j=0;j<floors;j++){
        const chance=rand(b.seed*31+i*17+j*5)
        if(chance>.52)continue
        const up=eye-1.5-j*floor,down=up-1.9
        const path=chance<.07?cool:chance<.26?warm:gold
        const quad=(to:Path2D,l:number,r:number,o:number,u:number)=>{
          if(r<=nearest)return
          const s0=f/Math.max(nearest,l),s1=f/r
          to.moveTo(b.x*s0,u*s0);to.lineTo(b.x*s0,o*s0);to.lineTo(b.x*s1,o*s1);to.lineTo(b.x*s1,u*s1);to.closePath()
        }
        quad(path,w0,w1,down,up)
        // Up close a room has furniture, a blind and bars in its window.
        if(Math.abs(x0-x1)<.007*f)continue
        const more=rand(b.seed+i*5+j*29)
        quad(dark,w0,w1,up-.35-.5*more,up)
        if(more>.55)quad(dark,w0,w1,down,down+1.1*more-.3)
        if(blur<2.6){quad(bars,w0+1,w0+1.09,down,up);quad(bars,w0,w1,down+.62,down+.7)}
      }
    }
    c.globalAlpha=there*(1-.72*haze)*(2.1/(2.1+blur))**.4*sat((z1-nearest)/3)
    c.fillStyle='#ffcf73';c.fill(gold);c.fillStyle='#d98a3d';c.fill(warm);c.fillStyle='#7fe6dc';c.fill(cool)
    if(haze<.3){c.fillStyle='#40243066';c.fill(dark);c.fillStyle='#0d1629';c.fill(bars)}
    c.globalAlpha=1
  }
}
// What the houses on this side of a place hide of it.
function hides(v:View,s:number,from:number){
  const {f}=v,p=new Path2D()
  for(const b of houses){
    const z0=b.z-s,z1=Math.min(z0+b.long,from-s)
    if(z0>=from-s||z1<nearest+.4)continue
    const q=f/Math.max(nearest,z0),r=f/z1,X=b.x*q,top=eye-b.high
    p.moveTo(X,top*q);p.lineTo(b.x*r,top*r);p.lineTo(b.x*r,eye*r);p.lineTo(X,eye*q);p.closePath()
    if(z0>nearest)p.rect(Math.min(X,X+Math.sign(b.x)*b.wide*q),top*q,b.wide*q,b.high*q)
  }
  return p
}
const lanes=[0,-5.4,-10.8,5.4]
function rails(c:C,v:View,s:number,fast:number,blur:number){
  const {f}=v,low=(z:number)=>eye*f/z,end=420
  const strip=(x:number,wide:number,a:number,b:number,lift=0)=>{
    c.moveTo((x-wide)*f/a,(eye-lift)*f/a);c.lineTo((x+wide)*f/a,(eye-lift)*f/a)
    c.lineTo((x+wide)*f/b,(eye-lift)*f/b);c.lineTo((x-wide)*f/b,(eye-lift)*f/b);c.closePath()
  }
  c.fillStyle='#202a40';c.beginPath()
  for(const x of lanes)strip(x,1.8,3,end)
  c.fill()
  c.fillStyle='#312f3c';c.beginPath()
  for(const x of lanes)strip(x,1.35,3,end)
  c.fill()
  // Sleepers can only be told apart once they pass slowly enough. Faster than
  // that they melt into one tone, as they do for the eye.
  const seen=1-ease(.36,.52,fast)
  if(seen>0){
    c.fillStyle='#5a4742';c.globalAlpha=.95*seen;c.beginPath()
    for(const x of lanes)for(let i=Math.ceil((s+5)/2);i*2-s<(x?44:66);i++){
      const z=i*2-s
      strip(x,1.35,z,z+.62)
    }
    c.fill()
    c.fillStyle='#c4d6ea';c.globalAlpha=.4*seen;c.beginPath()
    for(const x of lanes)for(let i=Math.ceil((s+5)/2);i*2-s<(x?44:66);i++){
      const z=i*2-s+.62
      strip(x,1.35,z,z+.2)
    }
    c.fill();c.globalAlpha=1
  }
  c.fillStyle='#171420';c.beginPath()
  for(const x of lanes)for(const side of [-.75,.75])strip(x+side,.15,3,end)
  c.fill()
  c.fillStyle='#8495ad';c.beginPath()
  for(const x of lanes)if(x)for(const side of [-.75,.75])strip(x+side,.05,3,end,.17)
  c.fill()
  // Our own two shine in the headlamp, and one edge of each is brass from the lamps.
  c.fillStyle='#8a6440';c.beginPath()
  for(const side of [-.75,.75])strip(side-.03,.075,3,end,.17)
  c.fill()
  c.fillStyle=tint(c,0,0,0,low(7),'#fff3cf90','#fff4d8','#c9d8ea','#8fa6c2');c.beginPath()
  for(const side of [-.75,.75])strip(side+.01,.048,3,260,.18)
  c.fill()
  // The gap at a joint, with its plate.
  c.fillStyle='#241d24';c.globalAlpha=.9*seen;c.beginPath()
  for(let n=Math.ceil((s+4)/joint);n*joint-s<40;n++)for(const side of [-.75,.75])strip(side,.13,n*joint-s,n*joint-s+.3+.2*blur,.17)
  c.fill();c.globalAlpha=1
}
const spacing=4*joint,phase=joint+7,post=-2.7,height=6.3
// Only the lamps that stand between `from` and `to` along the track.
function posts(c:C,v:View,s:number,from:number,to:number){
  const {f}=v,first=Math.ceil((s+nearest-phase)/spacing)
  for(let i=first+10;i>=first;i--){
    const z=i*spacing+phase-s
    if(z>300||z+s<from||z+s>=to)continue
    const q=f/z,x=post*q,top=(eye-height)*q,fade=1-sat((z-120)/180)
    c.globalAlpha=fade
    spot(c,x+.5*q,eye*q,5*q,1.15*q,'#ffd38a9a','#ffb95430','#ffae4000')
    rect(c,x-.09*q,top,.18*q,(height)*q,0,'#070c18')
    rect(c,x-.09*q,top,.06*q,(height)*q,0,'#8a6a45')
    rect(c,x-.2*q,eye*q-.5*q,.4*q,.5*q,0,'#141a28')
    line(c,[x,top+.1*q],[x+1.05*q,top-.12*q],.11*q,'#0b111f')
    rect(c,x+.7*q,top-.2*q,.62*q,.2*q,.06*q,'#1c2536')
    const near=sat((z-4)/5)
    c.globalAlpha=fade*(.35+.65*near)
    halo(c,x+1*q,top+.1*q,1.9*q,1.7*q)
    oval(c,x+1*q,top+.05*q,.24*q,.13*q,'#fffbe6')
    c.globalAlpha=1
  }
}

// ------------------------------------------------- asked for, and only a drawing
const gate=way(12)+80,legs=[-21,11] as const
const chalk='#c9fbf2'
// `t` is how far it is drawn, `now` what the wind knows. Its pegs can stay without it.
function plan(c:C,v:View,s:number,t:number,now=t,pegs=t){
  if(pegs<cues.plan-.6||gate-s<nearest)return
  // First the legs, then the beam from one to the other, then what hangs from it.
  const drawn=(from:number,to:number)=>ease(cues.plan+from,cues.plan+to,t)
  const z=gate-s,q=v.f/z
  c.save();c.scale(q,q);c.translate(0,eye)
  // What really is there: pegs with ribbons in the snow, a cord between them.
  const peg=(x:number,i:number)=>{
    const wave=.35*Math.sin(now*5.2+i*1.9)+.15*Math.sin(now*11+i)
    spot(c,x,.1,2.6,.62,'#eef7ffb0','#dcecff00')
    rect(c,x-.2,-3.1,.4,3.1,.05,'#e6bf83',.1,'#2a1d1a');rect(c,x+.05,-3.1,.15,3.1,.03,'#8f6238')
    oval(c,x,-3.12,.3,.16,'#f6fbff')
    paint(c,`M${x+.1} -2.8Q${x+1.1} ${-3.2+wave} ${x+2.3} ${-2.7-wave}L${x+2.2} ${-2.05-wave}Q${x+1.1} ${-2.55+wave} ${x+.1} -2.15Z`,'#ff7b2b',.07,'#6b2412')
  }
  const feet=[legs[0]-1.7,legs[0]+1.7,legs[1]-1.7,legs[1]+1.7]
  // Nobody drives through a cord: it goes with the drawing.
  c.globalAlpha=ease(cues.plan-.6,cues.plan+.5,t)
  c.beginPath();c.moveTo(feet[0],-1.5);for(let i=1;i<4;i++)c.quadraticCurveTo((feet[i-1]+feet[i])/2,-1.5+(i===2?.8:.15),feet[i],-1.5)
  c.strokeStyle='#ff9a55';c.lineWidth=.1;c.stroke()
  c.globalAlpha=ease(cues.plan-.6,cues.plan+.5,pegs)
  feet.forEach(peg)
  if(t<cues.plan-.3){c.restore();return}
  // The rest of it hangs in the air as lines, drawn from the ground up.
  const [a,b]=legs,beam=-18,crown=-22,wide=Math.max(.3,1.15*v.s/q)
  const part=(x:number,y:number,w:number,h:number,draw:()=>void)=>{
    if(w<=0||h<=0)return
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();draw();c.restore()
  }
  const legsUp=drawn(-.3,.55),across=drawn(.35,.95),down=drawn(.85,1.4)
  const solid=new Path2D(),truss=new Path2D()
  for(const x of [a,b]){
    solid.moveTo(x-1.3,0);solid.lineTo(x-1.3,beam);solid.moveTo(x+1.3,0);solid.lineTo(x+1.3,beam)
    for(let y=0;y>beam+2;y-=4.5){solid.moveTo(x-1.3,y);solid.lineTo(x+1.3,y-4.5)}
  }
  truss.rect(a-1.3,crown,b-a+2.6,beam-crown)
  const bays=8,bay=(b-a)/bays
  for(let i=0;i<bays;i++){truss.moveTo(a+i*bay,beam);truss.lineTo(a+(i+.5)*bay,crown);truss.lineTo(a+(i+1)*bay,beam)}
  c.lineCap='butt';c.lineJoin='round'
  const strokes=(p:Path2D,color:string,k=1)=>{
    c.setLineDash([]);c.strokeStyle='#5fe3e022';c.lineWidth=wide*3.4*k;c.stroke(p)
    c.setLineDash([1.25,.7]);c.strokeStyle=color;c.lineWidth=wide*k;c.stroke(p)
  }
  const film='#4fb9c426'
  part(a-6,(beam-.2)*legsUp,b-a+12,(.2-beam)*legsUp+1,()=>{
    c.fillStyle=film;c.fillRect(a-1.3,beam,2.6,-beam);c.fillRect(b-1.3,beam,2.6,-beam);strokes(solid,chalk)
  })
  part(a-3,crown-2,(b-a+6)*across,beam-crown+3,()=>{
    c.fillStyle=film;c.fillRect(a-1.3,crown,b-a+2.6,beam-crown);strokes(truss,chalk)
  })
  // One signal over our track, one over the third.
  for(const [x,r] of [[0,3],[-10.8,2.1]] as const)part(x-r*2,beam-.1,r*4,r*3.6*down,()=>{
    const y=beam+r*1.5
    const head=new Path2D()
    head.moveTo(x,beam);head.lineTo(x,y-r*1.3)
    head.roundRect(x-r*1.18,y-r*1.3,r*2.36,r*2.6,r*.5)
    c.fillStyle='#0a1a30b8';c.fill(head)
    oval(c,x,y,r*.82,r*.82,'#ff5a3a55')
    strokes(head,chalk,1.1)
    const lens=new Path2D();lens.arc(x,y,r*.82,0,TAU)
    strokes(lens,'#ff8d72',1.35)
    const cross=new Path2D();cross.moveTo(x-r*1.7,y);cross.lineTo(x+r*1.7,y);cross.moveTo(x,y-r*1.1);cross.lineTo(x,y+r*1.75)
    c.setLineDash([.9,.3,.2,.3]);c.lineWidth=wide*.55;c.strokeStyle='#c9fbf2aa';c.stroke(cross)
  })
  // Its measure, as on a plan.
  c.setLineDash([]);c.lineWidth=wide*.6;c.strokeStyle='#c9fbf2b0';c.globalAlpha=down
  c.beginPath();c.moveTo(a-4.2,0);c.lineTo(a-4.2,crown)
  for(const [y,d] of [[0,-1],[crown,1]] as const){c.moveTo(a-4.8,y+d*1.2);c.lineTo(a-4.2,y);c.lineTo(a-3.6,y+d*1.2);c.moveTo(a-5.2,y);c.lineTo(a-1.9,y)}
  c.stroke()
  c.restore()
}

const flakes=Array.from({length:460},(_,i):[number,number,number]=>[(rand(i*3)-.66)*26,rand(i*7+2)*11,rand(i*5+1)**1.25*46])
function snow(c:C,v:View,t:number,s:number,blur:number){
  const {f}=v,sizes=[1,1.7,2.7,4.2].map(n=>n*v.f/1255)
  const bright=sizes.map(()=>new Path2D()),dim=sizes.map(()=>new Path2D())
  const trail=.36*blur+.05,k=v.m?.k??0,drift=k*(mod(later+23,46)-23),sink=k*(mod(1.5*cues.extra+5.5,11)-5.5)
  for(const [x0,y0,z0] of flakes){
    const z=mod(z0-s+drift,46)+.9
    // Closer than this a flake would be one long stroke for one frame.
    if(z<4.2)continue
    const x=x0+.5*Math.sin(turn(.9,t,v.m)+z0),y=mod(y0-1.5*t+sink,11)-.6
    const q=f/z,r=f/(z+trail),X=x*q,Y=(eye-y)*q
    if(X< -v.x-60||Y< -v.y-60)continue
    const wide=q*.03/v.f*1255,i=wide<1.3?0:wide<2.2?1:wide<3.6?2:3
    const lit=Math.abs(x)<1.5+z*.17&&y<5.4
    const path=(lit?bright:dim)[i]
    path.moveTo(X,Y);path.lineTo(x*r,(eye-y-.035)*r)
  }
  c.lineCap='round'
  sizes.forEach((w,i)=>{
    c.lineWidth=w
    c.strokeStyle='#cfe0f4';c.globalAlpha=.42;c.stroke(dim[i])
    c.strokeStyle='#fdfcf2';c.globalAlpha=.9;c.stroke(bright[i])
  })
  c.globalAlpha=1
}

const [lit,most,gone]=cues.sparks
const fire=(t:number)=>ease(lit,most,t)*(1-ease(most+.2,gone,t))
const embers=Array.from({length:1150},(_,i)=>lit+(gone-lit)*(i+rand(i))/1150).filter((b,i)=>rand(i*13+3)<.08+.92*fire(b))
function sparks(c:C,v:View,t:number){
  if(t<lit||t>gone+.7)return
  const {f}=v,hot=new Path2D(),red=new Path2D()
  embers.forEach((b,i)=>{
    const life=.34+.4*rand(i*3+1)
    if(t<b||t>b+life)return
    const place=(n:number):Point|undefined=>{
      const age=Math.max(0,n-b),z=8+3*rand(i*7)-(.22+.2*rand(i*5))*(way(n)-way(b))
      if(z<1)return
      return [(-1.3-(2+9*rand(i*11))*age)*f/z,(eye-.2-(6+9*rand(i*17))*age+7*age*age)*f/z]
    }
    const p=place(t),q=place(t-.028)
    if(!p||!q)return
    const path=t-b<life*.5?hot:red
    path.moveTo(...p);path.lineTo(...q)
  })
  const k=f/1255,burn=fire(t)
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
  // Their light on the snow below, where the wheel grips.
  c.globalAlpha=burn;glow(c,-.17*f,.37*f,.42*f,.2*f,'#ffb04ac0','#ff6a1c58','#ff500000');c.globalAlpha=1
  c.strokeStyle='#ff6a1c40';c.lineWidth=9*k;c.stroke(hot);c.stroke(red)
  c.strokeStyle='#ff8a2e';c.lineWidth=1.7*k;c.stroke(red)
  c.strokeStyle='#ffe3a0';c.lineWidth=2.1*k;c.stroke(hot)
  c.restore()
}

function outside(c:C,v:View,s:Set,box:number[]){
  const {t}=s,{f}=v,fast=speed(t),gonebyway=way(t),[l,o,r,b]=box
  // How far a thing runs past while the eye holds it.
  const blur=60*fast*(.034+.07*(1-ease(-.2,1.5,t)))
  const city=1-sat((gonebyway-120)/230)
  c.fillStyle=tint(c,0,-.34*f,0,0,'#060c1b','#0c1931','#1b2746',city>.5?'#4b3b50':'#33365a')
  c.fillRect(l,o,r-l,-o+1)
  glow(c,0,2,.62*f,.2*f,'#ffb0686e','#c9775a2e','#7a4c6a00')
  // Low hills with a few lights, too far away to move.
  c.fillStyle='#121c33';c.beginPath();c.moveTo(l,2)
  for(let i=0;i<=24;i++){const x=(i/24-.7)*f*1.25;c.lineTo(x,-.011*f*(1+.8*Math.sin(i*1.7)+.5*Math.sin(i*.63+2)))}
  c.lineTo(r,2);c.closePath();c.fill()
  for(const [x,y,kind] of far){c.fillStyle=kind?'#ffcf73':'#88faef';c.globalAlpha=.7;c.fillRect(x*f/900,-y*f/900,.0016*f,.0014*f)}
  c.globalAlpha=1
  c.fillStyle=tint(c,0,0,0,.24*f,'#24324f','#1c2a47','#2f4569','#3d577f');c.fillRect(l,0,r-l,b)
  // The snow has a grain, and it runs past like everything else.
  const grain=new Path2D()
  for(let i=0;i<130;i++){
    const ahead=mod(rand(i*9)*90-gonebyway,90)
    const z=(v.m&&ahead+gonebyway>places.glass?mod(rand(i*9)*90-gonebyway+later,90):ahead)+3,x=(rand(i*5+3)-.72)*60,q=f/z,p=f/(z+.7+blur)
    if(lanes.some(n=>Math.abs(n-x)<2))continue
    grain.moveTo(x*q,eye*q);grain.lineTo(x*p,eye*p)
  }
  c.strokeStyle='#a9c3e2';c.globalAlpha=.3;c.lineWidth=.0022*f;c.stroke(grain);c.globalAlpha=1
  // The last one comes only when the lock is behind us.
  if(v.m){street(c,v,gonebyway-later,blur,r,last,ease(22,23,t));street(c,v,gonebyway-second,blur,r,middle)}
  street(c,v,gonebyway,blur,r)
  rails(c,v,gonebyway,fast,blur)
  const scene={c,v,s:gonebyway,t,a:s.a}
  if(v.m){below(scene);under(scene)}
  // The headlamp lies on the snow ahead of us.
  c.globalCompositeOperation='screen'
  glow(c,0,.115*f,.23*f,.135*f,'#fff2cfb8','#ffe4ae52','#ffdc9a00')
  glow(c,0,.018*f,.2*f,.05*f,'#fff6df80','#ffe9bd2e','#ffe2a800')
  c.globalCompositeOperation='source-over'
  if(v.m){passing(scene,box);return}
  // The lamps on this side of the gantry stand before it.
  posts(c,v,gonebyway,gate,Infinity)
  plan(c,v,gonebyway,t)
  posts(c,v,gonebyway,0,gate)
}

// Everything over the track, from the far end to us. The drawing goes out as the news
// changes, and only its pegs stand there when we come by. Nine lamps on it is still only
// asked for, and draws itself once more.
function passing(scene:Scene,box:number[]){
  const {c,v,s,t}=scene as Scene&{v:View},edges=box as [number,number,number,number],again=cues.plan+t-(cues.joins-1.45)
  // Out of the case over the track and onto the wagon, which leaves before we get there.
  ready(t)
  // A street lamp stands just where it waits, on this side of it.
  const cart=away(t)+s,there=t>theft.case[0]
  const stops:[number,()=>void][]=[
    [gate+later,()=>plan(c,v,s-later,again,t-cues.extra)],
    ...there?[[cart+.01,()=>wagon(scene)],[spots.case,()=>{if(s<spots.case-nearest)apart(c,edges,ease(...theft.case,t),g=>vitrine({...scene,c:g}))}]] as [number,()=>void][]:[]
  ]
  let end=Infinity
  for(const [z,draw] of stops.sort((a,b)=>b[0]-a[0])){posts(c,v,s,z,end);draw();end=z}
  posts(c,v,s,places.gate,end)
  if(s<places.gate-nearest)apart(c,edges,ease(...sights.gate,t),g=>closed({...scene,c:g}))
  posts(c,v,s,places.glass,places.gate)
  if(s<places.arcade+places.deep-nearest)apart(c,edges,ease(...sights.arcade,t),g=>{const one={...scene,c:g};arcade(one);glass(one)},hides(v,s,places.arcade))
  posts(c,v,s,gate,places.glass)
  plan(c,v,s,cues.plan+1.4-(t-cues.held)*1.7,t,t)
  posts(c,v,s,0,gate)
  flier(scene)
}

// --------------------------------------------------------------------- the glass
const drops=Array.from({length:64},(_,i)=>[rand(i*3+7),rand(i*5+4),.4+.9*rand(i*11)])
const drifts:[string,number,number][]=[
  ['M296 143C303 154 312 157 326 160.5C340 164 352 166 366 168.5V178H296Z',300,150],
  ['M414 150C422 163 432 167 450 170C470 173.5 486 176.5 504 178.5V190H414Z',424,160],
  ['M568 163C561 175 552 178.5 540 180C530 181.2 522 180.8 514 180.4V192H568Z',556,170],
  ['M190 158C196 169 205 172 218 173.5C230 174.6 240 174.4 250 174.4V184H190Z',198,166]
]
function pane(c:C,t:number,inside:number,m?:Way){
  // Wet snow on the glass. The wind drives it aside, and when the wind drops
  // it runs down.
  const g=read(blown,t),fast=speed(t)**3,path=new Path2D(),fine=new Path2D()
  const across=-34*fast-.6,down=8-5*fast,few:[number,Path2D,number][]=[]
  const run=([a,b,r]:number[],p:Path2D,n:number,wind:number)=>{
    const x=192+mod(a*376-(34*wind+.6*n)*r,376),y=mod(b*190+(8*n-5*wind)*r,190)-4
    p.moveTo(x,y);p.lineTo(x-across*.36*r+.01,y-down*.36*r)
  }
  drops.forEach((drop,i)=>{
    const p=i%3?fine:path
    if(!m){run(drop,p,t,g);return}
    // One after the other dries up, and a new one lands where it will be needed.
    const n=t-cues.extra,at=cues.held+.7+rand(i*17+2)*(cues.joins-cues.held-2),wind=read(blown,9)+(n-9)*fast
    const old=1-ease(at,at+.5,t),fresh=ease(at+.5,at+1,t)
    if(old===1)run(drop,p,t,g)
    else if(fresh===1)run(drop,p,n,wind)
    else{const one=new Path2D();if(old>0)run(drop,one,t,g);else run(drop,one,n,wind);few.push([old||fresh,one,i%3])}
  })
  c.lineCap='round';c.strokeStyle='#e8f3ff'
  // With our face at the glass the flakes on it are out of focus. They come with the frame.
  const sharp=ease(.55,1,inside)
  c.globalAlpha=.46*sharp;c.lineWidth=.8;c.stroke(path);c.globalAlpha=.4*sharp;c.lineWidth=.5;c.stroke(fine)
  for(const [k,p,thin] of few){c.globalAlpha=k*(thin?.4:.46);c.lineWidth=thin?.5:.8;c.stroke(p)}
  c.globalAlpha=.055*inside;c.fillStyle='#dcebff'
  for(const [x,wide] of [[430,26],[470,9],[330,16],[238,12]]){
    c.beginPath();c.moveTo(x+40,-2);c.lineTo(x+40+wide,-2);c.lineTo(x-34+wide,190);c.lineTo(x-34,190);c.closePath();c.fill()
  }
  c.globalAlpha=1
  // Snow that has caught in the corners of the frames.
  for(const [d,x,y] of drifts){c.fillStyle=tint(c,x,y,x,y+22,'#f1f7ff','#b9cde6','#8fa9cb');c.fill(new Path2D(d))}
}
// The light of a lamp comes in through one window after the other.
const through=(t:number,at:number,wide:number)=>{
  const s=way(t),i=Math.round((s+at-phase)/spacing)
  let sum=0
  for(let n=i-1;n<=i+1;n++)sum+=Math.exp(-(((n*spacing+phase-s-at)/wide)**2))
  return sum
}
export const lights=(t:number)=>[through(t,14,6.5),through(t,8,5),through(t,3.5,4.5)] as const

let works:C|undefined
emptied(()=>{works=undefined})
function controls(c:C,v:View,t:number,light:number,burn:number){
  // The dial goes past close before our eyes, still dark, and lights up as we sit back.
  const dusk=1-ease(.8,1,v.back)
  // Gauge and lever come from a sunset. Here they get the light of the night.
  const [x,y,w,h]=[222,128,262,196]
  // Steps, or the camera's smallest move would make a new canvas every frame.
  const k=Math.min(6,Math.ceil(v.s*4)/4)
  const q=works??=sheet(2,2),W=Math.ceil(w*k),H=Math.ceil(h*k)
  if(q.canvas.width!==W||q.canvas.height!==H){q.canvas.width=W;q.canvas.height=H}
  q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,W,H);q.setTransform(k,0,0,k,-x*k,-y*k)
  // The dial's sweep is 4.5, and September's needle turns 2.516 for one.
  const v0=.955,turn=(v0-cues.needle)/(1-cues.rest),shown=v0-turn*(1-speed(t-.07))
  // Its needle trembles 17 and 39 times in two pi seconds, so that is a whole number of both.
  gauge(q,t-(v.m?v.m.k*(cues.extra-4*TAU):0),(1.575+2.25-4.5*shown)/2.516)
  lever(q,105.16+Math.max(0,t-cues.lever[0]))
  q.globalCompositeOperation='source-atop'
  q.fillStyle=tint(q,250,0,470,0,`rgba(7,14,34,${mix(.34-.2*light-.08*burn,.8,dusk)})`,`rgba(9,14,30,${mix(.42-.22*light,.86,dusk)})`);q.fillRect(x,y,w,h)
  if(burn>0)spot(q,236,190,90,90,`rgba(255,120,40,${.34*burn})`,'rgba(255,110,30,0)')
  q.globalCompositeOperation='source-over'
  c.drawImage(q.canvas,x,y,W/k,H/k)
  c.globalCompositeOperation='screen'
  c.globalAlpha=1-dusk;glow(c,404,252,66,56,'#ffcf8478','#ffa64a30','#ff942600');c.globalAlpha=1
  c.globalCompositeOperation='source-over'
}
function cord(c:C,t:number,m?:Way){
  // The whistle cord hangs from the frame, and hangs on when the train doesn't.
  const swing=m?mix(read(swings,t),read(swings,t-cues.extra),ease(sights.shut-.2,cues.joins,t)):read(swings,t)
  const a=-.42*swing-.02*speed(t)*Math.sin(turn(9.1,t,m))-.012*Math.sin(turn(2.3,t,m)),long=47
  c.save();c.translate(322,47);c.rotate(a)
  rect(c,-3.4,-3,6.8,5,1.4,'#8b6237',.8,'#1a1319')
  c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(a*7,long*.55,0,long);c.strokeStyle='#120e17';c.lineWidth=1.9;c.stroke();c.strokeStyle='#a98656';c.lineWidth=.8;c.stroke()
  c.translate(0,long)
  rect(c,-2.6,-1,5.2,4,1.2,'#c08a45',.7,'#1a1319')
  paint(c,'M-3 3Q-5.4 9 -3.8 15Q0 18.4 3.8 15Q5.4 9 3 3Z',tint(c,-5,0,5,0,'#3a141a','#b53f26','#e07a44','#7a1c1d','#2c1018'),.9,'#160e14')
  rect(c,-2.4,15.4,4.8,2.6,1,'#a87437',.6,'#1a1319')
  c.restore()
}

// The glass goes by over our heads: its light comes in through one window after the other,
// and it lies in the glass of the dial.
const cold:Partial<Record<string,HTMLCanvasElement>>={}
const warm=()=>{for(const k of Object.keys(cold)){free(cold[k]);delete cold[k]}}
emptied(warm,'december')
function chilled(a:Set['a'],name:string){
  const kept=cold[name]
  if(kept)return kept
  const q=sheet(960,540);q.drawImage(source(a['cab-'+name]),0,0,960,540)
  // The same light and shade, in the colour of the glass.
  q.globalCompositeOperation='color';q.fillStyle='#3fc4c8';q.fillRect(0,0,960,540)
  return cold[name]=q.canvas
}
const passes=(t:number,at:number,wide:number)=>shine(t)*Math.exp(-(((places.glass-way(t)-at)/wide)**2))
function gleam(c:C,t:number){
  const d=places.glass-way(t),k=shine(t)*sat((75-d)/45)*ease(-4,8,d)
  if(k<=0)return
  c.save();c.translate(407,254);c.transform(.95,.19,-.27,.83,0,0);c.beginPath();c.arc(0,0,50,0,TAU);c.clip()
  const u=sat((60-d)/62),r=mix(7,21,u*u),y=mix(-34,20,u*u)
  // Only a shimmer that slides over the glass, as the dial is brighter than the night.
  c.globalAlpha=k*.5;spot(c,8,y,r*3,r*2.2,'#2fb5ae','#58cfc455','#7af0dc00')
  c.restore()
}

export function slowdown(s:Set){
  const {t}=s,{at,runs}=cues.insert,over=at+runs
  write(t)
  if(t<cues.joins){
    ride(s,between(t),t<story.flies?undefined:{through:(c,v)=>page(c,v,t)})
    return
  }
  past();cleared();warm()
  // Rounded, so that a sleeper at the edge of the window falls on the same side as before.
  if(t>=over)posted()
  if(t>=story.fills&&t<story.snows){strait(s);return}
  if(t<story.fills)ride({...s,t:+(t-cues.extra).toFixed(6)},undefined,{near:ease(story.slaps+.08,story.fills,t),through:(c,v)=>page(c,v,t)})
  else{
    const still=1-ease(story.snows+.55,story.back-.1,t)
    ride({...s,t:+(t-cues.extra-runs).toFixed(6)},undefined,t>=story.back?undefined:{back:ease(story.snows,story.back,t),through:c=>{
      if(still>0)dissolve(c,still,()=>c.drawImage(across(s),0,0))
    }})
  }
}
const page=(c:C,v:View,t:number)=>flying(c,t,v.x+(pageAt[0]-ahead[0])*v.s,v.y+(pageAt[1]-ahead[1])*v.s,pageWide*v.s,ease(story.slaps+.08,story.fills,t))
// Without `on` it is December 23, for the two seconds as well that the monitor of the ending shows.
export function ride(s:Set,on?:Way,look?:Look){
  const {c,w,h,t,a}=s,v=view(w,h,t,on,look)
  c.fillStyle=night;c.fillRect(0,0,w,h)
  const X=(x:number)=>v.x+(x-ahead[0])*v.s,Y=(y:number)=>v.y+(y-ahead[1])*v.s
  c.translate(v.x,v.y);c.rotate(-.02*v.lean);c.translate(-v.x,-v.y)
  // Only what the glass can show.
  const L=Math.max(-9,X(191)),R=Math.min(w+9,X(568)),T=Math.max(-9,Y(0)),B=Math.min(h+9,Y(187))
  c.save()
  c.beginPath();c.rect(L,T,R-L,B-T);c.clip()
  // The nose dips when the brakes bite: the horizon climbs in the window.
  const dip={...v,y:v.y-4.4*v.s*Math.min(1,v.back)*v.lean}
  c.save();c.translate(dip.x,dip.y)
  outside(c,dip,s,[L-dip.x-9,T-dip.y-9,R-dip.x+9,B-dip.y+9])
  c.restore()
  // The lights of the city we just flew through, at the speed of the train.
  const field=1-ease(.7,2.7,t)
  if(field>0){
    const cut=11.2,on=.2,d=t<on?travelled(cut+t):travelled(cut+on)+pace(cut+on)/often*(joints(t)-joints(on))
    const o=focus(w,h)
    c.save();c.translate(dip.x-o.x,dip.y-o.y)
    rush(s,d,pace(cut+Math.min(on,t))/50*speed(t),field);c.restore()
  }
  c.save();c.translate(dip.x,dip.y)
  const fast=speed(t)
  snow(c,dip,t,way(t),60*fast*.034)
  sparks(c,dip,t)
  c.restore()
  look?.through?.(c,v)
  c.translate(v.x,v.y);c.scale(v.s,v.s);c.translate(-ahead[0],-ahead[1])
  if(v.back>0)pane(c,t,v.back,v.m)
  c.restore()

  c.translate(v.x,v.y);c.scale(v.s,v.s);c.translate(-ahead[0],-ahead[1])
  const [r,m,l]=lights(t),burn=fire(t)*(.86+.14*Math.sin(t*39)*Math.sin(t*23+1)),tall=600*1159/2060
  c.drawImage(source(a['cab-night']),0,0,600,tall)
  c.globalCompositeOperation='lighter'
  // At top speed the lamps come too fast to light and leave the cab one by one:
  // they nearly melt into one glow. Slower, each of them counts.
  const each=mix(.92,.34,ease(.4,.9,fast)),glowing=.17*ease(.4,.9,fast)
  for(const [name,k] of [['right',.12+glowing+each*r],['middle',.1+glowing+each*m],['left',.08+glowing+each*l],['ember',burn]] as const)if(k>.01){
    c.globalAlpha=Math.min(1,k);c.drawImage(source(a['cab-'+name]),0,0,600,tall)
  }
  if(on)for(const [name,k] of [['right',.8*passes(t,15,11)],['middle',.95*passes(t,8,9)],['left',.95*passes(t,2.5,8)]] as const)if(k>.01){
    c.globalAlpha=k;c.drawImage(chilled(a,name),0,0,600,tall)
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  if(X(230)<w&&Y(130)<h)controls(c,v,t,.6*m+.4*l,burn)
  if(v.m)gleam(c,t)
  cord(c,t,v.m)
  // The painting ends softly where the frame is taller.
  if(Y(0)>0){c.fillStyle=tint(c,0,-1,0,30,night,night+'b0',night+'00');c.fillRect(-60,-1.5,720,32)}
  if(Y(tall)<h){c.fillStyle=tint(c,0,tall-44,0,tall,night+'00',night+'90',night);c.fillRect(-60,tall-44,720,46)}
}
