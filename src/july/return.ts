
import {type C,type Point,ease,mix,paint,oval,spot,tint,windowed} from '../overture/paint.ts'
import {sat,rand,mod} from '../stage/math.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {dolly} from '../march/camera.ts'
import {model,atRest} from '../march/windmill.ts'
import {game} from '../windmill/draw.ts'
import {position} from '../windmill/film.ts'
import {center,marbleLens} from '../windmill/geometry.ts'
import {amber,at,cubic,flare,lens,panorama,shot,stage} from './frame.ts'
import {carriageWindow} from './passenger.ts'
import {july} from './timing.ts'
import type {JulyArt} from './art.ts'

const hill:Point=[734,274]
const brass=center(4)
const top=marbleLens(position('july',july.end))
const flock:Glider[]=[]

// Reuse the folded January planes and their banked 3D flight paths. Form
// the first wave over the railway and let a last red plane lead the turn.
export function launch(){
  if(flock.length)return
  for(let i=0;i<34;i++){
    const e=rand(i*7+4),v=rand(i*23+36)
    const begin=76.55+1.73*e,depth=2400+v*709
    const x=395+174*rand(i+41)
    const y=136+73*v
    const left=i%2===0
    const finish=begin+1.5+1.34*rand(11.15*i)
    const time=(k:number)=>mix(begin,finish,k)
    const s=left?-1:1
    const reach=73+259*rand(i+2)
    const top=8+104*rand(i+93)
    flock.push(new Glider(i+1,[
      [begin,x,y,depth],
      [time(.27),x+s*63,y-23-40*e,depth*.69],
      [time(.52),x+s*reach*.65,top+41,1079],
      [time(.81),x+s*reach,top-11*e,604],
      [finish,x+s*(449+reach),-151-47*e,230]
    ],24+26*rand(8*i+23)))
  }
  flock.push(new Glider(0,[
    [77.62,431,159,1870],[78.19,470,120,1329],[78.83,583,118,960],
    [79.22,661,130,690],[79.79,715,71,512],[80.45,1066,-162,251]
  ],73))
}

// A single point on a curve between the rails locates every car and
// its windows. Shrink the rolling stock as the road curls into the hill.
const bend:Point[]=[[672,271],[548,264],[348,233],[352,196]]
const viaduct=(p:number)=>p<1?cubic(bend[0],bend[1],bend[2],bend[3],p):
  cubic(bend[3],[357,181],[387,176],[400,171],sat((p-1)*3))
function crossing(c:C,t:number){
  const d=(t-76.85)*.329
  if(d<0)return
  c.save()
  const over=new Path2D('M339 164L406 154L434 209L670 225L670 260L649 279L429 273L344 214Z')
  c.clip(over)
  for(let j=8;j>=0;j--){
    const p=d-j*.069
    if(p<0||p>1.324)continue
    const a=viaduct(p),b=viaduct(Math.max(0,p-.064))
    const k=1-.512*p,h=9.3*k
    const x=b[0]-a[0],y=b[1]-a[1]
    const body=new Path2D('M0 0V-'+h+'l'+x+' '+y+'v'+h+'Z')
    c.save();c.translate(...a)
    paint(c,body,tint(c,0,-h,0,0,'#bf8853','#18525c','#183744','#9b562d'),.61,'#211b1a')
    paint(c,'M0 '+(-h)+'l'+x+' '+y+'l1 '+(-1.83*k)+'l'+(-x)+' '+(-y)+'Z',
      '#866945',.43,'#3b2b29')
    paint(c,'M0 '+(-h*.197)+'l'+x+' '+y,null,.63*k,'#c69a53')
    for(let i=1;i<5;i++){
      const delta=i/5
      oval(c,delta*x,delta*y-h*.53,1.11*k,1.49*k,'#ffdf8f')
    }
    if(!j){
      c.scale(k,k)
      paint(c,'M1 -6V-14H5V-6Z','#432d24',.51,'#1c1715')
      flare(c,.4,-4.6,7,amber)
    }
    c.restore()
  }
  c.restore()
  for(let i=0;i<18;i++){
    const age=mod((t+i*.091)*.84,1)
    const q=d-age*.324
    if(q<0||q>1.2)continue
    const [x,y]=viaduct(q),r=4+13*age
    c.save();c.globalAlpha*=.52*windowed(age,0,.14,.19,1)
    spot(c,x+age*12,y-10-age*38-rand(i+7)*8,r,r*.63,'#fffdec','#e8dec600')
    c.restore()
  }
}

function sunset(c:C,a:JulyArt,f:ReturnType<typeof stage>,t:number){
  c.save();lens(c,f)
  panorama(c,a.highlands,f,'#84a9c2','#131b25')
  if(f.top<41){
    c.fillStyle=tint(c,0,Math.min(f.top,-80),0,41,'#152c43','#4e7fa7bf','#86adcd00')
    c.fillRect(f.left-2,f.top-2,f.width+4,44-f.top)
  }
  crossing(c,t)
  c.save();c.globalCompositeOperation='screen'
  const breeze=t-76
  for(let i=0;i<118;i++){
    const x=403+527*rand(i*13.71)
    const y=152+68*rand(41*i)
    if(x<531&&y<185||x>745&&y>183)continue
    const light=.5+.5*Math.sin(breeze*5+97*i)
    c.globalAlpha=.66*light**2
    oval(c,x,y,2+6*light,.47+rand(i*178)*.39,'#ffffff')
  }
  c.restore()
  c.restore()
}

function boardFrame(w:number,h:number,t:number){
  const small=w/h<1.12
  const begin=shot(w,h,...brass,small?135:167,small?.5:.669,small?.617:.535)
  const whole=stage(w,h,660,263,1024,634,.683,.508,.613)
  const camera=dolly(begin,whole,...brass,ease(69.8,71.93,t))
  const middle=stage(w,h,642,253,695,407,.676,.533,.599)
  const near=dolly(camera,middle,...brass,ease(72.94,77.26,t))
  const track=stage(w,h,top.x,top.y,410,255,.673,.524,.617)
  const frame=dolly(near,track,top.x,top.y,ease(76.37,78.77,t))
  // The camera enters the *glass* at the top of the board. The locked
  // blades are never replaced with a moving copy of themselves.
  const end=shot(w,h,top.x,top.y,1.77*top.r*w/Math.hypot(w,h),.5,.5)
  return dolly(frame,end,top.x,top.y,ease(78.28,80.68,t))
}
export const pivot=(w:number,h:number,t:number)=>at(boardFrame(w,h,t),...brass)

function country(c:C,a:JulyArt,f:ReturnType<typeof stage>,q:number){
  sunset(c,a,f,q)
  c.save();lens(c,f)
  model(c,a.plaster,...hill,.824,atRest-1.47*(q-76.35))
  launch()
  const planes=flock.flatMap(g=>g.pose(q)??[]).sort((a,b)=>a.position.z-b.position.z)
  for(const p of planes)drawGlider(c,p)
  c.restore()
}

export function returnTrip(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt,window=true){
  const frame=low?(t<79.65?78.44:81.36):t
  // Preserve the flight and Skunky's pose on both sides of the July seam.
  const q=80+(frame-july.end)
  const board=boardFrame(w,h,frame)
  const aspect=w/h
  const land=aspect<1.12
    ?shot(w,h,613,205,Math.max(346,Math.min(645,648*aspect)),.5,.582)
    :shot(w,h,567,209,Math.min(960,Math.max(636,404*aspect)),.46,.507)
  const [x,y]=at(board,top.x,top.y),r=top.r*w/board.width
  const rim=r*.927
  const inside=rim>Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
  if(!inside)game(c,board,{board:a.game,plaster:a.plaster},'july',frame,low)
  if(q<=76.56)return

  // The viaduct appears inside the curved red rim at its projected size.
  // Ease the magnification off before the horizon takes over the frame.
  const open=ease(76.89,78.46,q)
  const [lx,ly]=at(land,574,221)
  const scale=land.width+w*255/r*(1-open)**1.43
  const f=shot(w,h,574,221,scale,mix(x,lx,open)/w,mix(y,ly,open)/h)
  c.save()
  if(!inside){
    c.beginPath();c.arc(x,y,rim,0,Math.PI*2);c.clip()
    c.globalAlpha*=ease(76.56,77.16,q)
  }
  country(c,a,f,q)
  if(q<78.48){
    c.globalAlpha*=1-ease(77.78,78.48,q)
    const shade=c.createRadialGradient(x,y,rim*.45,x,y,rim)
    shade.addColorStop(0,'#ffcc8600');shade.addColorStop(.74,'#ff884726')
    shade.addColorStop(.99,'#952617c4');shade.addColorStop(1,'#602012ee')
    c.fillStyle=shade;c.fillRect(x-r,y-r,2*r,2*r)
    c.globalAlpha*=1-ease(77.36,78.15,q)
    oval(c,x-.35*r,y-.59*r,r*.287,r*.136,'#fffde2c9',-.51)
    oval(c,x+.13*r,y-.67*r,r*.078,r*.078,'#fffde2da')
  }
  c.restore()
  if(window&&q>77.86)carriageWindow(c,w,h,q,low,a.passenger,ease(77.86,79.28,q))
}
