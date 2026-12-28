import {type C,type Paints,glow,oval,paint,spot,tint} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {head,type Gaze} from '../overture/face.ts'
import {chest,collar} from '../overture/arms.ts'
import {rand} from '../stage/math.ts'
import {type Art} from './art.ts'
import {life} from './opening.ts'
import {bust,type Head} from './bust.ts'
import {flat,type Seat} from './reach.ts'
import {emptied} from '../overture/kept.ts'

// Skunky at his desk, on the opening's drawing grid, with the pose from
// June: elbows down, cheeks in both paws, watching something small.
export type Pose={x:number,y:number,turn:number,breath:number,tail:number,gaze:Gaze,warm:number,cool:number,cel?:Cel,lids?:number,lean?:number,head?:Head,
  // How far he holds the pencil out. The town draws that arm. Without the
  // town it is drawn here, and this says how far he has ducked. Bare means
  // that no page lies in front of him either.
  reach?:number,flat?:number,bare?:boolean}
export type Cel='awe'|'string'|'offer'
export type Frame={x:number,y:number,width:number,desk?:boolean,duck?:number}
const shoulder='M116 381 L1250 516 L1280 -197 L132 -197Z'
let resting:HTMLCanvasElement|undefined
emptied(()=>{resting=undefined})
function paw(image:HTMLImageElement){
  if(!resting){
    resting=document.createElement('canvas');resting.width=540;resting.height=720
    const c=resting.getContext('2d')!;c.imageSmoothingQuality='high';c.drawImage(source(image),0,0,540,720)
  }
  return resting
}
export function skunky(c:C,a:Art,t:number,p:Pose,low=false){
  const art=a as unknown as Paints,{x,y,turn,breath,tail,gaze}=p
  const X=776+x,Y=346+y,size=.838,body=.8
  c.save();c.clip(new Path2D(shoulder))
  c.save();c.translate(900+x*.2,460);c.rotate(tail);c.drawImage(source(art.tail),-105,-346,412,412);c.restore()
  c.save();c.translate(X-body*641,Y-body*315);c.scale(body,body)
  chest(c,0,0);collar(c,art,0,0);c.restore()
  c.save();c.translate(805+x*.4,349+y*.3)
  paint(c,'M-11 31C4 -19 63 -19 75 28L92 109Q72 140 50 119Z',tint(c,25,15,61,93,'#685541','#373038','#151925'),1.8);c.restore()
  c.restore()
  spot(c,661,447,63,12,'#201011b3','#10080700')
  c.save();c.translate(x*.35,31+y*.2)
  paint(c,'M744 302Q664 309 624 372Q606 419 660 413Q698 398 728 364Z',tint(c,638,311,664,405,'#51433a','#322f32','#1d1c24'),1.86)
  c.restore()
  c.save();c.translate(X,Y+1.52*breath);c.scale(size,size)
  head(c,art,t,0,0,turn,low,false,undefined,gaze);c.restore()
  // Light from whatever is on the desk reaches the underside of his face.
  const lit=(color:string,k:number)=>{if(k<.004)return
    c.save();c.globalCompositeOperation='soft-light';c.globalAlpha*=k
    glow(c,X-96,Y-34,190,170,color,color.slice(0,7)+'50',color.slice(0,7)+'00');c.restore()}
  c.save();c.translate(651+x*.5,448+y*.12);c.scale(-.767,.767);c.rotate(.065+.012*breath);c.drawImage(paw(a.cheek),-111,-215,177,236);c.restore()
  spot(c,872,479,72,16,'#261208b8','#1c0e0800')
  c.save();c.translate(869+x*.5,476+y*.12);c.rotate(-.01+.012*breath);c.drawImage(paw(a.cheek),-111,-215,177,236);c.restore()
  lit('#ffb657cc',p.warm);lit('#8fc4ffb0',p.cool)
}

// Three drawings for the moments the resting pose cannot act: looking up at
// the tree, holding the moon's string and passing the pencil on.
export const cels:Record<Cel,{x:number,y:number,size:number,arms:[number,number],pivot:[number,number],arm?:[number,number][]}>={
  awe:{x:548,y:-4,size:512,arms:[600,900],pivot:[770,470]},
  string:{x:490,y:-42,size:635,arms:[738,905],pivot:[850,520],
    // The outline of the arm on the desk, in 900ths of the drawing. His chest
    // stays behind the edge right up to it.
    arm:[[350,768],[358,745],[372,727],[392,716],[420,713],[445,717],[470,712],[505,700],[560,682],[620,680],[640,760],[620,820],[350,820]]},
  offer:{x:508,y:2,size:573,arms:[480,905],pivot:[760,500]}
}
// His closed eyes for each of them, from tools/opus/blink.mjs: where they are
// in blink.webp and, as fractions of the drawing, where they go.
const shut:Record<Cel,number[]>={
  awe:[0,480,304,.21933,.18533,.32,.20267],string:[488,400,283,.3,.27333,.26667,.18867],offer:[896,481,352,.27067,.24,.32067,.23467]
}
// Where the thread leaves his fingers, in the same units.
export const pinch:[number,number]=[529,136]
export function posed(p:Pose):[number,number]{
  const {pivot:[a,b]}=cels.string,c=Math.cos(p.turn),s=Math.sin(p.turn),dx=pinch[0]-a,dy=pinch[1]-b
  return [a+c*dx-s*dy+p.x,b+s*dx+c*dy+p.y]
}
// Where a place in one of the drawings ends up, in fractions of the drawing.
export function seated(p:Pose):Seat{
  const k=cels[p.cel!],[a,b]=k.pivot,c=Math.cos(p.turn),s=Math.sin(p.turn)
  return (u,v)=>{
    const dx=(k.x+u*k.size-a)*(1-.0025*p.breath),dy=(k.y+v*k.size-b)*(1+.005*p.breath)
    return [a+p.x+c*dx-s*dy,b+p.y+s*dx+c*dy]
  }
}
const ledge=(x:number)=>381+(x-116)*.119
// All that is behind the edge of the desk, or hangs over it by this much.
const behind=(low:number)=>new Path2D(`M-400 -900H1700V${ledge(1700)+low}L-400 ${ledge(-400)+low}Z`)
function cel(c:C,a:Art,p:Pose){
  // The page hides the rest of his sleeves, until the camera goes under it.
  const k=cels[p.cel!],[l,r]=k.arms,reach=p.cel==='offer'?502:620
  spot(c,(l+r)/2,ledge((l+r)/2)+33,(r-l)*.62,20,'#201011b8','#10080700')
  c.save()
  // Behind the desk, except for the arms that lie on it.
  if(k.arm){
    const over=new Path2D(`M-400 -900H1700V${ledge(1700)}L-400 ${ledge(-400)}Z`),sin=Math.sin(p.turn),cos=Math.cos(p.turn),[a,b]=k.pivot
    k.arm.forEach(([u,v],i)=>{
      const x=k.x+u/900*k.size-a,y=k.y+v/900*k.size-b
      over[i?'lineTo':'moveTo'](a+p.x+cos*x-sin*y,b+p.y+sin*x+cos*y)
    })
    c.clip(over)
    // Without the page his arm lies on the desk until he ducks behind it.
  }else if(p.bare&&p.flat!==undefined)c.clip(behind(Math.max(0,60-1.33*p.flat)))
  else c.clip(new Path2D(`M-400 -900H1700V${ledge(1700)}L${r} ${ledge(r)}V${reach}H${l}V${ledge(l)}L-400 ${ledge(-400)}Z`))
  c.translate(k.pivot[0]+p.x,k.pivot[1]+p.y);c.rotate(p.turn);c.scale(1-.0025*p.breath,1+.005*p.breath)
  if(p.head){
    c.save();c.translate(k.x-k.pivot[0],k.y-k.pivot[1]);c.scale(k.size/1500,k.size/1500);bust(c,a,p.head);c.restore();c.restore()
    return
  }
  c.drawImage(source(a[p.cel!]),k.x-k.pivot[0],k.y-k.pivot[1],k.size,k.size)
  if(p.lids){
    // The lids come down over the open eyes like a blind.
    const [sx,sw,sh,u,v,uw,vh]=shut[p.cel!],down=p.lids>.97?1:.24+.5*p.lids
    c.drawImage(source(a.blink),sx,0,sw,sh*down,k.x-k.pivot[0]+u*k.size,k.y-k.pivot[1]+v*k.size,uw*k.size,vh*k.size*down)
  }
  if(p.reach!==undefined){
    // The paw shades his chest while it is close to it.
    const near=p.flat!==undefined?0:1-p.reach
    if(near>.01){c.globalAlpha=near;spot(c,k.x-k.pivot[0]+.595*k.size,k.y-k.pivot[1]+.785*k.size,.13*k.size,.07*k.size,'#1a0f1c8c','#1a0f1c00');c.globalAlpha=1}
    if(p.flat!==undefined){
      // Over the edge of the desk, and behind it once he ducks.
      c.restore();c.save();c.clip(behind(Math.max(0,45-p.flat)))
      c.translate(k.pivot[0]+p.x,k.pivot[1]+p.y);c.rotate(p.turn);c.scale(1-.0025*p.breath,1+.005*p.breath)
      const arm=a['offer-arm'],image=source(arm),{naturalWidth:W,naturalHeight:H}=arm
      flat((sx,sy,sw,sh,u,v,w,h)=>c.drawImage(image,sx*W,sy*H,sw*W,sh*H,k.x-k.pivot[0]+u*k.size,k.y-k.pivot[1]+v*k.size,w*k.size,h*k.size))
    }
  }
  c.restore()
}
export function room(c:C,a:Art,f:Frame,t:number,p:Pose|undefined,dim:number,low=false,early?:number,small=false){
  const {width:w,height:h}=c.canvas,k=w/f.width,tall=w/h<1.2
  c.save();c.setTransform(k,0,0,k,w/2-f.x*k,h/2-f.y*k)
  // The last shot needs more of the desk than the studio plate shows.
  const desk=!tall&&f.desk,plate=tall?a['studio-phone']:desk?a.room:a.studio
  const W=tall?660:desk?1400:1215,H=tall?1174:desk?787.5:689,left=desk?-241:(tall?560:451)-W*.5
  const top=desk?-53:445-H*(tall?.702+.081*(650-left)/W:.647+.2348*(650-left)/W)
  const x0=f.x-f.width/2-2,x1=f.x+f.width/2+2,y0=f.y-f.width*h/w/2-2,y1=f.y+f.width*h/w/2+2
  c.fillStyle='#0a1a2c';c.fillRect(x0,y0,x1-x0,y1-y0)
  // In half the size it is out of focus: nobody sees the finer scaling, and Safari makes a new copy for each.
  c.imageSmoothingQuality=small||k*W>plate.naturalWidth?'medium':'high'
  // Past the painting, the desk and the wall simply continue: each edge is
  // folded over, so the grain and the light meet at the join.
  const image=source(plate)
  for(const [on,fx,fy] of [[true,0,0],[x0<left,-1,0],[x1>left+W,1,0],[y1>top+H,0,1],[x0<left&&y1>top+H,-1,1],[x1>left+W&&y1>top+H,1,1]] as [boolean,number,number][]){
    if(!on)continue
    c.save();c.translate(fx<0?left*2+.6:fx?2*(left+W)-.6:0,fy?2*(top+H)-.6:0);c.scale(fx?-1:1,fy?-1:1)
    c.drawImage(image,left,top,W,H);c.restore()
  }
  if(!low){
    // The lights outside. Safari takes twenty times as long under this clip,
    // so only the few that touch the window's frame are drawn with it.
    const [l,u,r,near,far]=tall?[344,-520,860,330,390]:desk?[-36,-60,880,400,470]:[175,-90,770,250,285]
    const pane=new Path2D(`M${l} ${u}H${r}V${near}L${l} ${far}Z`)
    for(let i=1;i<80;i++){
      const s=rand(i*3),x=mod(rand(i)*640+9*Math.sin(t*.5+s*44),640)+180,y=mod(rand(i*58)+t*(.02+.03*s),1)*820-430
      const size=.5+1.5*s,within=Math.min(x-l,r-x,y-u,far-(far-near)*(x-l)/(r-l)-y),edge=size+3/k
      if(within<-edge)continue
      c.save();if(within<edge)c.clip(pane)
      c.globalAlpha=.1+.2*rand(i*7);oval(c,x,y,size,size,'#caedff');c.restore()
    }
  }
  if(early!==undefined&&!low)life(c,early,tall)
  if(p){
    if(p.cel)cel(c,a,p)
    else{
      // He leans in over his elbows, along the edge of the desk.
      const near=1+.07*(p.lean??0)
      c.save();if(near>1){c.translate(776,ledge(776));c.scale(near,near);c.translate(-776,-ledge(776))}
      skunky(c,a,t,p,low);c.restore()
    }
  }
  c.restore()
  if(dim>0){c.save();c.globalAlpha=dim;c.globalCompositeOperation='multiply';c.fillStyle='#33456f';c.fillRect(0,0,w,h);c.restore()}
}
const mod=(v:number,m:number)=>((v%m)+m)%m
