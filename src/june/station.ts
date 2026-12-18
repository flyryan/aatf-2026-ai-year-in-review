import {type C,ease,mix,oval,paint,spot,tint} from '../overture/paint.ts'
import {type Frame,dolly,lens,shot} from '../march/camera.ts'
import {rand} from '../stage/math.ts'
import {at,bottom,passingPier,surround,wide,dust} from './camera.ts'
import {type JuneArt} from './art.ts'
import {arrival,deskCamera,nose,trackY,scale,slope} from './desk.ts'
import {board} from './board.ts'
import {consist,rail,signal} from './train.ts'
import {cues,departDistance,stationDistance} from './timing.ts'

export const junction=7.17
export const platformY=542,platformScale=.55
// The camera matches speed as the engine crosses the jamb, then
// eases to a halt. The locomotive keeps moving throughout.
const noseAtBoard=(t:number)=>899+platformScale*(departDistance(t)-departDistance(9.66))

export function platformCamera(w:number,h:number,t:number){
  const opening=wide(w,h,689,281,1095,673,.689,.497)
  const close=wide(w,h,689,232,957,616,.702,.492)
  const travel=ease(8.3,13.3,t)-.96*ease(19.3,23,t)
  const f=dolly(opening,close,689,232,travel)
  // Ride alongside the carriage, then drift to a stop at the board.
  const track=Math.max(0,9.88-t)
  f.left-=244*track*track/(track+.44)-232*ease(21.65,24.12,t)
  if(t>20.49){
    // Keep both rails level as the station canopy uncovers the river.
    const bridge=horizon(w,h,t)
    const platformTop=platformY-(stopY-bridge.top)*f.width/bridge.width
    f.top=mix(f.top,platformTop,ease(20.49,22.42,t))
  }
  return f
}

function platform(c:C,a:JuneArt,f:Frame,t:number){
  c.save();lens(c,f)
  const parallax=(f.left+58)*.346
  surround(c,a.concourse,f,-425+parallax,-182,1743,747)
  c.fillStyle=tint(c,0,346,0,536,'#0c1c2600','#17202fc9','#19151b')
  c.fillRect(f.left-2,346,f.width+4,191)
  // The illuminated time board is fixed to the far platform.
  c.fillStyle=tint(c,0,503,0,558,'#93734c','#413633','#151722')
  c.fillRect(f.left-1,503,f.width+2,53)
  c.fillStyle='#dbba80';c.fillRect(f.left-2,509,f.width+3,2)
  for(let i=-10;i<14;i++){
    const x=120*i-11
    paint(c,'M'+x+' 504l-40 33',null,1.85,'#1e181dc9')
  }
  spot(c,688,392,398,226,'#120f16b9','#1d131800')
  c.save();c.translate(689,91)
  board(c,t)
  c.restore()
  spot(c,703,105,345,215,'#ffc88020','#ffc98000')
  dust(c,f,t,31)
  c.restore()
}

// After passing the jamb we still see the same locomotive at the same
// point in the wheel cycle. The camera levels out and finds the platform.
function concourse(c:C,w:number,h:number,t:number,a:JuneArt){
  const f=platformCamera(w,h,t)
  platform(c,a,f,t)
  const k=ease(junction,9.93,t),s=w/f.width
  const [tx,ty]=at(f,noseAtBoard(t),platformY)
  let x=tx,y=ty,mag=platformScale*s
  if(k<1){
    const room=deskCamera(w,h,t)
    const [rx,ry]=at(room,nose(t),trackY(nose(t)))
    x=mix(rx,x,k);y=mix(ry,y,k)
    mag=(scale*w/room.width)**(1-k)*mag**k
  }
  const l=-x/mag-84,r=(w-x)/mag+84
  const travel=departDistance(t)
  c.save();c.transform(mag,mag*slope*(1-k),0,mag,x,y)
  c.fillStyle=tint(c,0,57,0,402,'#191d29','#122334','#0c1924')
  c.fillRect(l,0,r-l,h/mag+64)
  rail(c,l,r,-travel-694/scale,false)
  c.fillStyle='#776859';c.fillRect(l,50,r-l,4)
  consist(c,a,travel,l,r)
  c.restore()
}

export const stopX=795,stopY=451,postX=884,postY=156,postScale=1.34
export const stopNose=(t:number)=>stopX-.866*stationDistance(t)
export const lantern=(t:number)=>ease(cues.red-.1,cues.red+.1,t)
export function horizon(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const lead=1-ease(22.15,24.76,t)
  const follow=ease(23.48,29.74,t)
  const size=small?Math.max(686,a*947):Math.max(1029,598*a)
  const k=1-.046*follow
  const f=shot(w,h,635+39*follow-327*lead,278,size*k,small?.5:.671,small?.632:.51)
  // The train's red signal and the next watch share one centre and bezel.
  const zoom=ease(32.63,35.06,t)
  const scale=watchRadius(w,h)/(postScale*34)
  const close=shot(w,h,postX,postY,w/scale,small?.5:.698,small?.622:.519)
  return dolly(f,close,postX,postY,zoom)
}

export const watchRadius=(w:number,h:number)=>w/h<1.12?Math.min(.362*w,.244*h):Math.min(.204*w,.325*h)

function viaduct(c:C,f:Frame){
  const y=stopY-43,l=f.left-2,span=f.width+4
  c.fillStyle=tint(c,0,y,0,y+251,'#19232c','#142739','#0c1624')
  c.fillRect(l,y,span,Math.max(0,bottom(f)-y+1))
  const edge='#111720'
  for(let x=-1260;x<1910;x+=126){
    if(x+176<l||x>l+span)continue
    c.save();c.translate(x,y)
    paint(c,'M-6 0V-57H3V0 M0 67L126 167L134 151L12 62 M112 66L1 150V171L134 76',tint(c,0,0,0,160,'#324153','#263344','#151a23'),2,edge)
    for(const v of [66,166]){
      c.fillStyle='#39404a';c.fillRect(-5,v-6,13,12)
      oval(c,1.5,v,3,3,'#262430',0,1,edge)
      oval(c,1,v-1,1.6,1.3,'#ffd49767')
    }
    c.restore()
  }
  for(const v of [-57,-41,-17,24,58,153]){
    const d=v>0?13:4
    c.fillStyle=tint(c,0,y+v,0,y+v+d,'#d8aa69','#443737','#152232')
    c.fillRect(l,y+v,span,d)
  }
}

function vapour(c:C,x:number,y:number,t:number){
  // Water vapour leaves the wheels at the brake cue. Eddies slow down
  // and rise even after the locomotive comes to a complete stop.
  if(t<cues.brake)return
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<58;i++){
    const birth=cues.brake+rand(i+57)*3.31
    const life=1.49+rand(i+211)*2.08,u=(t-birth)/life
    if(u<0||u>=1)continue
    const cx=stopNose(birth)-45-rand(i+24)*256+(x-stopNose(birth))*(1-u)*.56-59*u*u
    const cy=y-10-(42+91*rand(i+35))*u*u+Math.sin(9*u+i)*11
    const r=7+(33+rand(i+8)*41)*u
    c.globalAlpha=.46*ease(0,.23,u)*(1-ease(.3,1,u))
    spot(c,cx,cy,r*1.34,r,'#d7e3e0b4','#abc1cf53','#bad1d700')
  }
  c.restore()
}

function river(c:C,w:number,h:number,t:number,a:JuneArt){
  const f=horizon(w,h,t),red=lantern(t)
  c.save();lens(c,f)
  const x=stopNose(t)
  const px=f.left*.466-426
  surround(c,a.river,f,px,-31,1556,666,'#152134','#13212a')
  const dark=ease(25.52,29.9,t)
  c.save()
  c.fillStyle=tint(c,0,-130,0,421,'#071e34','#0e243596','#191731')
  c.globalAlpha=.13+.66*dark;c.fillRect(f.left-2,f.top-1,f.width+3,bottom(f)-f.top+2)
  c.restore()
  // The reflected skyline breaks into narrow moving ripples.
  c.save()
  for(let i=0;i<71;i++){
    const v=294+103*rand(i*51)
    const u=px+(157+1219*rand(i+9))+8*Math.sin(.81*t+i)
    c.globalAlpha=(.3+.16*Math.sin(t*1.22+i))*(1-.74*dark)
    oval(c,u,v,2+11*rand(i*31),.68,'#ffdfaa')
  }
  c.restore()
  viaduct(c,f)
  const l=(f.left-x)/.866-110,r=l+f.width/.866+220
  c.save();c.translate(x,stopY);c.scale(.866,.866)
  rail(c,l,r,-x/.866,false)
  consist(c,a,-stationDistance(t),l,r,red)
  c.restore()
  vapour(c,x,stopY,t)
  signal(c,postX,postY,postScale,red)
  c.save()
  c.globalCompositeOperation='screen';c.globalAlpha=red
  spot(c,postX,stopY+10,89,24,'#fe391785','#ed280c00')
  spot(c,postX,postY,119,119,'#fc531622','#b9310a00')
  c.restore()
  c.restore()
}

export function station(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low){
    if(t<11)arrival(c,w,h,t<3.6?2.39:5.02,true,a)
    else if(t<24)concourse(c,w,h,t<17.65?14.62:19.16,a)
    else river(c,w,h,t<25.54?25.34:30.05,a)
    return
  }
  if(t<9){
    passingPier(c,w,h,(t-6.75)/1.62,()=>arrival(c,w,h,t,false,a),()=>concourse(c,w,h,t,a))
    return
  }
  passingPier(c,w,h,(t-22.42)/1.82,()=>concourse(c,w,h,t,a),()=>river(c,w,h,t,a))
}
