import {type C,type Point,ease,mix,sat,sheet,spot,oval,rect,line,halo,tint,paint,pulse,dissolve,rand,TAU} from './stage.ts'
import {emptied,gone} from '../overture/kept.ts'
import {shelf,slot,element} from '../november/crossing/elements.ts'
import {gantry,lamp,type Scene} from './lineside.ts'

// December 24 and 25, told on December 29: November's rack of Google's models hangs over
// the track in a glass case. An employee's badge opens it. Carbon and Hydrogen come off
// their mounts, fall onto a wagon and are driven away. Everything is in meters, as beside
// the rest of the track.
export const cues={
  // It comes out of the snowfall, its lamps go on, the badge touches the reader, the glass goes up.
  case:[23.4,24.6],lamps:24.3,badge:25.6,open:[26.4,27],
  // When each tile gives on one side, when it lets go, and when it hits the wagon.
  falls:[[26.9,27.18,27.9],[27.885,28.185,28.7]],leaves:28.8,dark:30.4
} as const
export const places={case:754}
const eye=3.4,near=1.4,lane=-5.4
const at=(t:number)=>20*(t-9.6)+328
const legs=[-13.4,8] as const,low=17.9,high=20.2
// The rack is 504 units wide in November. Here one unit is this many meters.
const unit=.0215,mid:Point=[-4.3,12.1],half=252*unit
const reader:Point=[3.7,10.4]
// Carbon stands at the upper right of the rack, Hydrogen at the lower left.
const taken=[1,2]
const home=(i:number):Point=>{const [x,y]=slot(taken[i]);return [mid[0]+x*unit,mid[1]-y*unit]}

// Drawn once, large enough for the moment we go through below: the rack without the two, and each of them.
let whole:C|undefined
const loose:(C|undefined)[]=[]
export const past=()=>{gone(whole,...loose);whole=undefined;loose.length=0}
emptied(past,'december')
function rack(){
  if(whole)return whole.canvas
  const q=sheet(1040,1040);q.translate(520,520);q.scale(2.02,2.02);shelf(q,taken)
  return (whole=q).canvas
}
const enamel=(i:number)=>(loose[i]??=(n=>{const q=sheet(460,460);q.translate(230,230);q.scale(2.1,2.1);element(q,n,2.1);return q})(taken[i])).canvas
// One after the other in the second before they are seen, so that no frame has to paint all three.
export function ready(t:number){
  if(t<cues.case[0]-1||t>=cues.case[0])return
  if(t>=cues.case[0]-.3)enamel(1)
  else if(t>=cues.case[0]-.6)enamel(0)
  else rack()
}
// One of the two, `size` across. `dark` is the night on it.
function tile(c:C,i:number,x:number,y:number,size:number,angle:number,dark:number){
  const k=size/202
  c.save();c.translate(x,y);c.rotate(angle)
  c.drawImage(enamel(i),-230/2.1*k,-230/2.1*k,460/2.1*k,460/2.1*k)
  if(dark>0)rect(c,-101*k,-101*k,202*k,209*k,14*k,`rgba(7,12,32,${dark})`)
  c.restore()
}

// ------------------------------------------------------------------- the wagon
const deck=1.5,bed=deck+.28,broad=2.8,tall=202*unit,edge=tall/2
const start=places.case-3
// Where it is along the track. It waits below the case and then gets away from us.
const goes=(t:number)=>{const u=Math.max(0,t-cues.leaves);return start+12*u**2+4*u**3}
// How far ahead of our eyes.
export const ahead=(t:number)=>goes(t)-at(t)
// Snow comes between us, and somebody pulls a cover over the two.
const lost=(t:number)=>1-ease(31.15,31.9,t)
const covered=(t:number)=>ease(cues.dark+.05,cues.dark+.6,t)
// How hard each one hits, and what the springs of the wagon make of it.
const sink=(t:number)=>[.13,.17].reduce((d,k,i)=>{const n=t-cues.falls[i][2];return n>0?d+k*Math.sin(19*n)*Math.exp(-5.5*n):d},0)

// How each tile leaves: `side` is where its last screw holds, `x` where it lands and where it comes
// to rest. It leans out round that screw, drops, hits the bed with one corner and rocks upright.
const moves=[{side:-1,x:[-3.4,-3.95],rest:.035},{side:1,x:[-6.75,-6.8],rest:-.03}],give=.12
export function fall(i:number,t:number):{x:number,y:number,z:number,angle:number}{
  const [a,b,l]=cues.falls[i],{side,x:[hit,seat],rest}=moves[i],[x,y]=home(i),z=places.case-.4
  if(t<a){
    const n=t-a+.3
    return {x,y,z,angle:n>0?.014*sat(n/.1)*Math.sin(n*95):0}
  }
  // Round the upper corner at `side`. Turning to the right counts as positive, as it does on the canvas.
  const swung=(n:number):Point=>{const w=-side*n;return [x+side*edge-side*edge*Math.cos(w)-edge*Math.sin(w),y+edge-(edge*Math.cos(w)-side*edge*Math.sin(w))]}
  if(t<b){const n=-side*give*((t-a)/(b-a))**2,[X,Y]=swung(give*((t-a)/(b-a))**2);return {x:X,y:Y,z,angle:n}}
  const quick=2*give/(b-a),long=l-b,most=give+.5*quick*long,turn=-side*most
  const stands=(w:number)=>bed+edge*(Math.cos(w)+Math.abs(Math.sin(w)))
  if(t<l){
    const [X,Y]=swung(give),d=.001,back=swung(give-quick*d),down=(back[1]-Y)/d,n=t-b,g=2*(Y-stands(turn)-down*long)/long**2
    return {x:mix(X,hit,n/long),y:Y-down*n-g*n*n/2,z:mix(z,start,n/long),angle:-side*(give+quick*n-.5*quick*n*n/long)}
  }
  const n=t-l,k=Math.abs(Math.cos(11*n))*Math.exp(-6.5*n)
  return {x:mix(seat,hit,k),y:stands((turn-rest)*k+rest),z:goes(t),angle:(turn-rest)*k+rest}
}
export function wagon({c,v,s,t}:Scene){
  const z=ahead(t),k=ease(...cues.case,t)*lost(t)
  if(z>2&&k>0){
    const q=v.f/z,dip=sink(t),X=(x:number)=>x*q,Y=(y:number)=>(eye-y+(y>1.3?dip:0))*q
    dissolve(c,k,()=>{
      spot(c,X(lane),Y(.05),3.6*q,.7*q,'#04081288','#04081200')
      // Wheels, buffers and a flat deck with snow at its edge.
      for(const x of [-1.05,1.05]){oval(c,X(lane+x),Y(.55),.3*q,.55*q,'#0a0f1d',0,.08*q,'#33405f');rect(c,X(lane+x*1.5)-.28*q,Y(1.2),.56*q,.42*q,.08*q,'#1a2238')}
      rect(c,X(lane-broad),Y(deck),2*broad*q,.55*q,.08*q,tint(c,0,Y(deck),0,Y(deck-.55),'#4d5b7c','#1b2440'),.07*q,'#080c18')
      rect(c,X(lane-broad-.05),Y(deck+.12),(2*broad+.1)*q,.16*q,.07*q,'#c4d6ee')
      const cover=covered(t)
      // Carbon stands behind Hydrogen.
      if(cover<1)for(const i of [0,1])if(t>=cues.falls[i][2]){const p=fall(i,t);tile(c,i,X(p.x),Y(p.y),tall*q,p.angle,night(t))}
      for(const i of [0,1])snow(c,i,t,X,Y,q)
      if(cover>0){
        // The cover comes down from the top of the two to the deck.
        const top=bed+.15+tall,down=(top-deck)*cover
        paint(c,`M${X(lane-3.8)} ${Y(top-.15)}Q${X(lane-1.4)} ${Y(top+.35)} ${X(lane)} ${Y(top-.05)}Q${X(lane+1.5)} ${Y(top+.35)} ${X(lane+3.8)} ${Y(top-.2)}L${X(lane+3.5)} ${Y(top-down)}Q${X(lane+1.6)} ${Y(top-down+.35)} ${X(lane)} ${Y(top-down)}Q${X(lane-1.7)} ${Y(top-down+.35)} ${X(lane-3.5)} ${Y(top-down)}Z`,
          tint(c,0,Y(top),0,Y(deck),'#1c2742','#0c1222'),.06*q,'#070b16')
      }
      figure(c,X(lane+.1),Y(deck+.1),q,t)
      const red=1-ease(cues.dark,cues.dark+.08,t)
      oval(c,X(lane+2.45),Y(deck+.42),.22*q,.22*q,red>.5?'#ff5a3a':'#3a1a20',0,.07*q,'#0a0f1d')
      if(red>0)dissolve(c,red,()=>{c.globalCompositeOperation='lighter';spot(c,X(lane+2.45),Y(deck+.42),1.5*q,1.5*q,'#ff5636d0','#ff2f1c48','#ff200000')})
    })
  }
  fly({c,v,s,t})
}
// What the street lamps leave of its colors, once it is down there.
const night=(t:number)=>.16+.2*ease(cues.leaves,cues.dark,t)
// The snow on the bed jumps when something hits it.
function snow(c:C,i:number,t:number,X:(x:number)=>number,Y:(y:number)=>number,q:number){
  const n=t-cues.falls[i][2]
  if(n<=0||n>.75)return
  c.save();c.fillStyle='#e3eefb';c.globalAlpha*=.85*(1-n/.75);c.beginPath()
  for(let j=0;j<18;j++){
    const a=rand(j*7+i*31),b=rand(j*13+i*17+3),d=rand(j*5+i*11+1),x=moves[i].x[0]+(a-.5)*4.4+(a-.5)*7*n,y=bed+(2.2+3.4*b)*n-8*n*n,r=(.07+.12*d)*q
    if(y<.1)continue
    c.moveTo(X(x)+r,Y(y));c.ellipse(X(x),Y(y),r,r*.8,0,0,TAU)
  }
  c.fill();c.restore()
}
// Nobody knows who it was: a hood, seen from behind.
function figure(c:C,x:number,y:number,q:number,t:number){
  c.save();c.translate(x,y);c.scale(q,q)
  // Ducks each time.
  const lean=.09*ease(cues.leaves,cues.leaves+.5,t),duck=cues.falls.reduce((d,[,,l])=>d+pulse(t,l+.06,.13),0);c.transform(1,0,lean,1-.14*duck,0,0)
  const body=new Path2D('M-.62 0L-.7 -1.15Q-.72 -1.75 -.36 -1.92Q-.42 -2.62 0 -2.68Q.42 -2.62 .36 -1.92Q.72 -1.75 .7 -1.15L.62 0Z')
  c.lineJoin='round'
  c.lineWidth=.1;c.strokeStyle='#6f86ad';c.stroke(body)
  c.fillStyle='#070b16';c.fill(body)
  c.lineWidth=.05;c.strokeStyle='#26314e';c.beginPath();c.moveTo(-.34,-1.9);c.quadraticCurveTo(0,-1.72,.34,-1.9);c.moveTo(0,-1.75);c.lineTo(0,-.2);c.stroke()
  c.restore()
}
// On its way down, in front of everything that hangs there.
function fly({c,v,s,t}:Omit<Scene,'a'>){
  for(const i of [0,1]){
    const [a,,l]=cues.falls[i]
    if(t<a||t>=l)continue
    const {x,y,z,angle}=fall(i,t),d=z-s
    if(d<2)continue
    const q=v.f/d;tile(c,i,x*q,(eye-y)*q,tall*q,angle,mix(.12,night(t),ease(a,l,t)))
  }
}

// -------------------------------------------------------------------- the case
export function vitrine({c,v,s,t}:Scene){
  const z=places.case-s
  if(z<near)return
  const {f}=v,q=f/z,X=(x:number)=>x*q,Y=(y:number)=>(eye-y)*q,own=ease(cues.lamps,cues.lamps+.4,t),lit=Math.max(.3+.7*lamp(z),.86*own)
  gantry(c,f,z,legs,low,high)
  const [x,y]=mid,l=X(x-half),o=Y(y+half),wide=2*half*q
  for(const d of [-.78,.78])rect(c,X(x+d*half)-.16*q,Y(low+.2),.32*q,(low+.4-y-half)*q,0,'#6e4526',.08*q,'#170f14')
  // The box around it, a hand deep.
  rect(c,l-.5*q,o-.5*q,wide+q,wide+q,.35*q,tint(c,l,o,l+wide,o+wide,'#3c4a6b','#18213a'),.14*q,'#080c18')
  c.drawImage(rack(),X(x-520/2.02*unit),Y(y+520/2.02*unit),1040/2.02*unit*q,1040/2.02*unit*q)
  for(const i of [0,1])if(t<cues.falls[i][0]){const p=fall(i,t);tile(c,i,X(p.x),Y(p.y),tall*q,p.angle,0)}
  c.fillStyle=`rgba(7,12,32,${.74*(1-lit)})`;c.fillRect(l,o,wide,wide)
  // Three lamps on the beam light it.
  dissolve(c,own,()=>{
    c.save();c.beginPath();c.rect(l,o,wide,wide);c.clip();c.globalCompositeOperation='screen'
    for(const d of [-.62,0,.62])spot(c,X(x+d*half),o,.62*half*q,1.5*half*q,'#ffd99448','#ffc97a16','#00000000')
    c.restore()
    for(const d of [-.62,0,.62]){halo(c,X(x+d*half),o-.25*q,1.1*q,1.1*q,'gold');rect(c,X(x+d*half)-.42*q,o-.62*q,.84*q,.42*q,.14*q,'#fff2c8',.09*q,'#2a1b1c')}
  })
  // The glass before it, and its frame. It goes up in one piece.
  const up=2*half*1.02*ease(...cues.open,t),g=Y(y+half+up)
  c.save()
  if(up>0)c.globalAlpha*=1-.45*ease(...cues.open,t)
  c.fillStyle=tint(c,l,g,l+wide,g+wide,'#bfe4ff30','#8fc4ee12','#d7f1ff2c');c.fillRect(l,g,wide,wide)
  c.beginPath();c.rect(l,g,wide,wide);c.clip();c.fillStyle='#e9f7ff24'
  for(const [a,w] of [[.12,.12],[.3,.045],[.66,.17]]){c.beginPath();c.moveTo(l+(a+.24)*wide,g);c.lineTo(l+(a+w+.24)*wide,g);c.lineTo(l+(a+w-.12)*wide,g+wide);c.lineTo(l+(a-.12)*wide,g+wide);c.closePath();c.fill()}
  c.restore()
  c.save();if(up>0)c.globalAlpha*=1-.3*ease(...cues.open,t)
  c.lineWidth=.2*q;c.strokeStyle='#0b1122';c.strokeRect(l,g,wide,wide);c.lineWidth=.11*q;c.strokeStyle='#a9c4e2';c.strokeRect(l,g,wide,wide)
  rect(c,l+.42*wide,g+wide-.36*q,.16*wide,.3*q,.1*q,'#cfe0f2',.06*q,'#0b1122');c.restore()
  badge(c,X,Y,q,t,lit)
}
// The reader beside it, and somebody's badge on its ribbon.
function badge(c:C,X:(x:number)=>number,Y:(y:number)=>number,q:number,t:number,lit:number){
  const [x,y]=reader,green=ease(cues.badge,cues.badge+.06,t),light=green>.5?'#6dffb0':'#ff5a3a'
  rect(c,X(x)-.14*q,Y(low+.2),.28*q,(low-y-1.2)*q,0,'#2b3654')
  rect(c,X(x-1.05),Y(y+1.5),2.1*q,3*q,.28*q,tint(c,X(x-1),Y(y+1.5),X(x+1),Y(y-1.5),'#50618a','#1b2644'),.12*q,'#080c18')
  rect(c,X(x-.74),Y(y+1.16),1.48*q,.62*q,.12*q,light,.07*q,'#080c18')
  dissolve(c,.75+.25*pulse(t,cues.badge+.05,.12),()=>{
    c.save();c.globalCompositeOperation='screen';const r=(2.6+3.4*pulse(t,cues.badge+.1,.16))*q
    spot(c,X(x),Y(y+.85),r,r,light+'b0',light+'38',light+'00');c.restore()
  })
  // It swings in from the right, touches, and stays there.
  const come=ease(24.7,cues.badge,t)**2,after=Math.max(0,t-cues.badge)
  const bx=mix(x+3.4,x+.16,come)+.3*Math.sin(after*9)*Math.exp(-after*3.2),by=y-.55+.6*(1-come),turn=.5*(1-come)+.1*Math.sin(after*9+.6)*Math.exp(-after*2.6)
  line(c,[X(x+1.5),Y(low)],[X(bx-.2),Y(by+.95)],.1*q,'#d8553d');line(c,[X(x+2),Y(low)],[X(bx+.2),Y(by+.95)],.1*q,'#a83a2c')
  c.save();c.translate(X(bx),Y(by));c.scale(q,q);c.rotate(turn)
  rect(c,-.14,-1.12,.28,.3,.06,'#c9d4e4',.05,'#151a2a')
  rect(c,-.72,-.92,1.44,1.9,.14,'#f3f7fc',.07,'#151a2a')
  rect(c,-.72,-.92,1.44,.36,.14,'#3f74d8')
  oval(c,0,-.14,.24,.26,'#8494ac');paint(c,'M-.42 .5Q-.42 .16 0 .16Q.42 .16 .42 .5Z','#8494ac')
  rect(c,-.5,.62,1,.1,.04,'#aab6c8');rect(c,-.5,.78,.62,.08,.03,'#c3ccd9')
  c.fillStyle=`rgba(7,12,32,${.45*(1-lit)})`;c.fillRect(-.72,-.92,1.44,1.9)
  c.restore()
}
// Its light on the snow.
export function under({c,v,s,t}:Scene){
  if(t<cues.case[0])return
  c.save();c.globalCompositeOperation='screen'
  const put=(x:number,z:number,w:number,deep:number,k:number,...colors:string[])=>{
    if(z<4||k<=0)return
    const {f}=v,a=f/(z+deep),b=f/Math.max(3,z-deep)
    dissolve(c,k,()=>spot(c,x*f/z,eye*(a+b)/2,w*f/z,eye*(b-a)/2,...colors))
  }
  put(mid[0],places.case-s,11,10,.62*ease(cues.lamps,cues.lamps+.4,t),'#d9a25a','#7a553066','#00000000')
  c.restore()
}
