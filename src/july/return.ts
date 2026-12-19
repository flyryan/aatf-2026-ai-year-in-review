
import {type C,type Point,ease,mix,paint,oval,spot,tint,windowed} from '../overture/paint.ts'
import {sat,rand,mod} from '../stage/math.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {dolly} from '../march/camera.ts'
import {lastTurn,fromMoves,solvedAt} from '../march/turn.ts'
import {modelBoard} from '../march/harbor.ts'
import {model,atRest,onBoard} from '../march/windmill.ts'
import {surround} from '../june/camera.ts'
import {amber,at,cubic,flare,lens,panorama,shot,stage} from './frame.ts'
import {carriageWindow} from './passenger.ts'
import {beat,moves,replayTime} from './timing.ts'
import type {JulyArt} from './art.ts'

const hill:Point=[734,274],tower:Point=[onBoard.x,onBoard.y]
const brass:Point=[665,266]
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
  const game=stage(w,h,660,263,861,514,.689,.511,.618)
  const camera=dolly(begin,game,...brass,ease(69.8,72.54,t))
  const mill=stage(w,h,742,195,512,321,.667,.494,.628)
  return dolly(camera,mill,...tower,ease(73.57,76.91,t))
}
export const pivot=(w:number,h:number,t:number)=>at(boardFrame(w,h,t),...brass)

export function returnTrip(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt,layer?:()=>C,window=true){
  const q=low?(t<76.9?75.65:79.36):t
  const sequence=moves(lastTurn())
  const elapsed=replayTime(sequence,Math.max(.001,q-158*beat))
  const state=fromMoves(sequence,elapsed,low)
  const board=boardFrame(w,h,q)
  const change=low?Number(q>=76.9):ease(76.23,77.87,q)*ease(-.52,.88,elapsed-solvedAt(sequence))
  // Keep one and only one windmill in view as each shore comes up
  // underneath it. Match its foot and all four vane tips in screen space.
  const [x0,y0]=at(board,...tower),k0=onBoard.k*w/board.width
  const aspect=w/h
  const land=aspect<1.12
    ?shot(w,h,613,205,Math.max(346,Math.min(645,648*aspect)),.5,.582)
    :shot(w,h,567,209,Math.min(960,Math.max(636,404*aspect)),.46,.507)
  const [x1,y1]=at(land,...hill),k1=.824*w/land.width
  const pull=ease(75.65,79.92,q)
  const x=mix(x0,x1,pull),y=mix(y0,y1,pull),k=k0*(k1/k0)**pull
  if(change<1){
    const layout=shot(w,h,...tower,w*onBoard.k/k,x/w,y/h)
    modelBoard(c,layout,state,a.plaster,a.game,false,(ctx,image,f)=>surround(ctx,image,f,0,0,1000,562.5))
  }
  let final=land
  if(change>0){
    final=shot(w,h,...hill,w*.824/k,x/w,y/h)
    if(change<1&&layer){
      const landscape=layer()
      sunset(landscape,a,final,q)
      c.save();c.globalAlpha=change
      c.drawImage(landscape.canvas,0,0);c.restore()
    }else sunset(c,a,final,q)
  }
  const angle=atRest-1.47*(state.finish-.43*(1-Math.exp(-state.finish/.43)))
  c.save();c.imageSmoothingQuality='medium'
  model(c,a.plaster,x,y,k,angle)
  c.restore()
  if(q>=76.5){
    launch()
    const planes=flock.flatMap(g=>g.pose(q)??[]).sort((a,b)=>a.position.z-b.position.z)
    c.save();lens(c,final)
    for(const p of planes){
      p.alpha*=change
      drawGlider(c,p)
    }
    c.restore()
    if(window)carriageWindow(c,w,h,q,low,a.passenger,ease(77.57,79.24,q))
  }
}
