import {source} from '../overture/plates.ts'
import {type C,type Point,TAU,ease,oval,paint,pulse,sheet,spot,tint,windowed} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import {dolly,lens,shot} from '../march/camera.ts'
import {studyRoom} from '../may/study.ts'
import {spectator} from './desk.ts'
import {windowAt} from './window.ts'
import {june,cues,windowOffset} from './timing.ts'
import {pins} from './package.ts'
import {bottom,dust} from './camera.ts'
import {bevel} from './train.ts'
import type {JuneArt} from './art.ts'
import {emptied} from '../overture/kept.ts'
import {whole} from '../stage/whole.ts'

const cx=558,cy=504
const dark='#281619'
// A contact mask is sampled once from the illustrated copper itself.
// Keep the printed bends, pads and pins in register during the push in.
let masks=new WeakMap<JuneArt['chip'],HTMLCanvasElement>()
emptied(()=>{masks=new WeakMap()},'june')
export function prepareChip(im:JuneArt['chip']){
  if(masks.has(im))return
  const w=im.width,c=sheet(w,w)
  c.drawImage(im,0,0,w,w)
  const texture=c.getImageData(0,0,w,w)
  const p=texture.data
  for(let k=0;k<p.length;k+=4){
    const r=p[k],g=p[k+1],b=p[k+2]
    const mask=ease(24,93,r-b)*ease(83,158,g)
    p[k]=254;p[k+1]=218;p[k+2]=133;p[k+3]*=mask
  }
  c.putImageData(texture,0,0)
  masks.set(im,c.canvas)
}

function current(c:C,a:JuneArt,t:number){
  if(t<cues.trace-.14)return
  const turns=ease(cues.spread-.22,cues.lit,t)
  const mask=masks.get(a.chip)
  const cross=pulse(t,cues.resolve+.01,.34)
  c.save();c.globalCompositeOperation='lighter'
  if(mask){
    c.save();c.globalAlpha=.29*turns+.54*cross
    c.drawImage(mask,-500,-500,1000,1000);c.restore()
    whole(c)
    const first=Math.max(0,Math.floor((t-cues.spread)/.381)-3)
    for(let j=first;j<17;j++){
      const at=j<4?cues.trace-.01+.5625*j:cues.spread+(j-4)*.333
      const u=(t-at)/1.06
      if(u<0||u>1)continue
      const r=34+472*u
      c.save()
      c.beginPath()
      if(j<4){
        c.moveTo(0,0)
        c.arc(0,0,861,-Math.PI*.75+j*Math.PI/2,-Math.PI*.25+j*Math.PI/2)
        c.closePath();c.clip();c.beginPath()
      }
      c.arc(0,0,r,0,TAU)
      c.arc(0,0,Math.max(.01,r-78),0,TAU,true)
      c.clip('evenodd');c.globalAlpha=.88*windowed(u,0,.09,.82,1)
      c.drawImage(mask,-500,-500,1000,1000);c.restore()
      whole(c)
    }
  }
  spot(c,0,0,227,234,'rgba(99,245,252,'+(.21*turns+.36*cross+.38*pulse(t,cues.trace+.02,.34))+')','#1eb7ee00')
  // Only the copper needs the finer filter. WebKit can reuse a flare it
  // scaled for the previous frame, so a seek would change its rays.
  c.imageSmoothingQuality='low'
  for(let side=0;side<4;side++){
    c.save();c.rotate(side*TAU/4)
    const on=cues.trace+side*.5625
    if(t<on){c.restore();continue}
    for(const [j,x] of pins[side].entries()){
      const f=rand(j*17+side*8)
      const d=t-on-.6-f*.47
      const r=windowed(d,0,.06,.14,.41)+turns*(.47+.3*Math.sin(j+5*t))
      if(r<.002)continue
      c.save()
      c.globalAlpha=Math.min(1,r*.84)
      spot(c,x,-432,24,41,'#ffce7d','#e7993900')
      if(!(j%5)){
        const s=46*(.38+Math.abs(Math.cos(t*5+j+side))*.74)
        c.drawImage(a.specimen.flare,x-s,-432-s,s*2,s*2)
      }
      c.restore()
    }
    c.restore()
  }
  c.restore()
  whole(c)
}

// Lift a set of nested blocks orthogonally from the centre of the die.
// Sort their footprints back to front. The roofs and window lights share
// the projection of the paths below, even while the camera pitches.
const towers=Array.from({length:121},(_,id)=>{
  const x=(id%11-5)*23.68,y=(Math.floor(id/11)-5)*23.68
  const d=Math.hypot(x,y)/166
  const height=31+(1-.87*d)*(35+rand(151*id+11)*192)
  return {x,y,d,height,width:6+rand(32*id+17)*4.69,i:id}
})

function districts(c:C,t:number,angle:number,pitch:number){
  if(t<cues.spread+.57)return
  const cs=Math.cos(angle),sn=Math.sin(angle),rise=Math.sqrt(1-pitch*pitch)
  const map=(x:number,y:number,z=0):Point=>[x*cs-y*sn,(x*sn+y*cs)*pitch-rise*z]
  const list=towers.map(b=>({...b,depth:b.x*sn+b.y*cs})).sort((a,b)=>a.depth-b.depth)
  const wake=ease(cues.spread+.7,cues.lit+.13,t)
  const wall=tint(c,0,-208,0,123,'#146f85','#1c6f82','#20505e','#152a43')
  const side=tint(c,0,-135,0,134,'#236e83','#173651','#121931')
  for(const b of list){
    const start=cues.spread+.57+1.35*b.d+rand(b.i+81)*.82
    const u=ease(start,start+.89,t)
    if(u<=0)continue
    const {x,y,width:r,i}=b,z=b.height*u
    const quad=(i:number,j:number)=>map(x+i*r,y+j*r,z)
    const a=quad(-1,-1),q=quad(1,-1),e=quad(1,1),d=quad(-1,1)
    const left=map(x-r,y-r),front=map(x-r,y+r),right=map(x+r,y+r)
    const poly=(pts:Point[],color:CanvasGradient|string)=>{
      const p=new Path2D()
      for(const xy of pts)p.lineTo(...xy)
      p.closePath();paint(c,p,color,1.06,'#6bb8bc')
    }
    poly([left,a,d,front],side)
    poly([front,d,e,right],wall)
    poly([a,q,e,d],i%5?'#6fc5ba':'#ffdf8c')
    const rows=Math.floor(z/12)
    for(let k=1;k<=rows;k++){
      const px=d[0]+1,py=d[1]+k*12*rise
      if((i+k)%5!==0){
        const p=new Path2D()
        p.moveTo(px,py);p.lineTo(px+(e[0]-d[0])*.71,py+(e[1]-d[1])*.71)
        paint(c,p,null,1.68,(i+k)%4===0?'#ffd083':'#7cebf3ae')
      }
    }
    const peak=.46*pulse(t,start+.93,.27)+wake*(.18+.33*Math.cos(i+t*3.65))+.44*pulse(t,cues.resolve+.03,.32)
    if(peak>.24){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=peak
      const [x1,y1]=map(x,y,z)
      spot(c,x1,y1,23,23,i%5?'#95fcff':'#ffd673','#1fb3d000')
      oval(c,x1,y1,2.16,2.16,'#fffed7');c.restore()
    }
  }
}

function traces(c:C,t:number,a:JuneArt){
  const live=ease(cues.spread-.09,cues.lit-.64,t)
  if(!live)return
  c.save();c.globalCompositeOperation='lighter'
  for(let k=0;k<4;k++){
    c.save();c.rotate(k*TAU/4)
    for(const [j,p] of pins[k].entries()){
      const f=rand(j*19+4*k),h=53+41*f
      const u=(j-(pins[k].length-1)/2)*19.5
      const wire=new Path2D()
      wire.moveTo(p,-432);wire.lineTo(p,-432-h);wire.lineTo(p+u,-432-h-Math.abs(u));wire.lineTo(p+u,-2046)
      c.globalAlpha=.44*live;paint(c,wire,null,2.6,j%3?'#ebbd5e':'#5dc9ed')
      const travel=(t-cues.spread-.1-f*.73)*(.74+f*.38)
      if(travel<0)continue
      const dist=mod(travel,1)*1305
      const bend=Math.min(Math.abs(u),Math.max(0,dist-h)/Math.SQRT2)
      const x=p+bend*Math.sign(u),y=-432-dist+bend*(Math.SQRT2-1)
      c.globalAlpha=live*(1-ease(763,1254,dist))
      c.save();c.translate(x,y)
      if(bend>0&&bend<Math.abs(u))c.rotate(Math.sign(u)*TAU/8)
      spot(c,0,0,13,43,j%3?'#ffd485':'#58f5ff','#f4943e00')
      oval(c,0,0,3.6,6,'#fff9c9')
      c.restore()
      if(j%6===0)c.drawImage(a.specimen.flare,x-23,y-23,46,46)
    }
    c.restore()
  }
  c.restore()
}

function handle(c:C,depth:number){
  // The turned handle lies diagonally across the wood. Include the end
  // cap and its shadow even when a tall crop reveals the whole desk.
  c.save();c.scale(1,depth);c.rotate(-.099)
  const gold=tint(c,0,-22,0,23,...bevel)
  const grip=tint(c,0,-22,0,24,'#301921','#895338','#aa6c41','#653423','#341a19','#221519')
  spot(c,-278,16,119,34,'#170d09c4','#1e0e0a91','#1a0e0900')
  paint(c,'M-365 -22Q-308 -12 -235 -21L-206 -15L-193 -10H-146V10H-193L-206 15L-235 21Q-316 13 -365 22Z',grip,2.7,dark)
  paint(c,'M-357 -11Q-321 -5 -257 -10',null,3.31,'#ffd9986f')
  paint(c,'M-355 -6Q-316 -1 -266 -5',null,1.25,'#fff4b774')
  paint(c,'M-240 -21L-222 -20L-193 -10H-146V10H-193L-222 20L-240 21Z',gold,2.74,dark)
  for(const [x,h] of [[-367,23],[-354,22],[-244,22],[-231,23.5],[-221,22],[-209,18],[-176,15]]){
    oval(c,x,0,7,h,gold,0,2,dark)
  }
  oval(c,-373,0,10,21.9,tint(c,-373,-20,-372,22,'#d8a75e','#a86a31','#693717'),0,2,dark)
  oval(c,-374,0,5.8,15.2,'#814c29',0,1.51,'#eab962')
  oval(c,-376,-4,1.38,6.1,'#ffdfa2')
  c.restore()
}
function magnifier(c:C,t:number,a:JuneArt){
  const focus=ease(cues.trace+1.18,cues.resolve+.02,t),awake=ease(cues.lamp+.18,cues.lamp+1.37,t)
  const pitch=.736-.141*focus,angle=-.67+.213*focus
  c.save();c.translate(cx,cy)
  spot(c,-12,20,193,117,'#33180692','#2e180c67','#28130400')
  handle(c,.731)
  c.save();c.scale(1,.734)
  oval(c,0,14,169,169,'#583922',0,2.24,dark)
  oval(c,0,10,169,169,tint(c,-162,4,172,7,...bevel),0,1.93,dark)
  c.restore()
  // A graphics card paints the glass in several passes, and each would leave its edge there
  // as a thin line. So the clip ends before the pass does, and the pass is made whole.
  const glass=new Path2D('M-158 0a158 116 0 1 0 316 0a158 116 0 1 0 -316 0')
  c.save();c.clip(glass)
  c.drawImage(source(a.study),-cx,-cy,1000,1000)
  const grade=ease(cues.trace+1.18,cues.spread+1.84,t)
  c.fillStyle=tint(c,0,-116,0,119,'rgba(37,68,77,'+(.17+.82*grade)+')','rgba(22,33,51,'+(.18+.81*grade)+')','rgba(10,20,33,'+(.27+.73*grade)+')')
  c.fillRect(-170,-135,340,269)
  spot(c,0,2,159,127,'#6edadb3b','#63daf700')
  c.restore();whole(c)
  const s=.169
  c.save();c.clip(glass)
  c.scale(s,s)
  c.translate(0,74*focus)
  c.scale(1,pitch);c.rotate(angle)
  traces(c,t,a)
  spot(c,-11,72,561,454,'#061022','#16152984','#1e192200')
  c.restore();whole(c)
  // The chip lies well inside the rim and needs no clip, so its passes can be made whole too.
  c.save()
  c.scale(s,s)
  c.translate(0,74*focus)
  c.save();c.scale(1,pitch);c.rotate(angle)
  // Extrude only the substrate, leaving a single row of pins per side.
  const rim=new Path2D()
  rim.roundRect(-396,-396,792,792,24)
  for(let j=5;j>=1;j--){
    c.save();c.rotate(-angle);c.translate(0,j*6);c.rotate(angle)
    paint(c,rim,j===5?'#141b2a':j===4?'#416477':'#253952')
    c.restore()
  }
  // At the wide end of the move several copper traces share a pixel.
  // Filter them consistently on first seek and during normal playback.
  c.imageSmoothingQuality='medium'
  c.drawImage(a.chip,-500,-500,1000,1000)
  whole(c)
  current(c,a,t)
  c.restore()
  districts(c,t,angle,pitch)
  c.restore()
  c.save();c.clip(glass)
  c.globalCompositeOperation='screen';c.globalAlpha=(1-.9*grade)*awake
  spot(c,-77,-75,141,89,'#fff4b784','#ffdd8700')
  oval(c,-95,-73,43,5.9,'#fff1c8b1',-.54)
  oval(c,91,65,32,3.5,'#fffcd14d',-.61)
  c.restore()
  c.save();c.scale(1,.734)
  oval(c,0,0,164,164,'#00000000',0,13.9,tint(c,-144,-68,151,68,...bevel))
  oval(c,0,0,171,171,'#00000000',0,2.45,dark)
  oval(c,0,0,157,157,'#00000000',0,1.93,'#411e13')
  oval(c,0,0,160,160,'#00000000',0,1.3,'#fff7bd')
  c.restore();c.restore()
}

export function chip(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<cues.spread?cues.trace+.31:june.signals-windowOffset-.34
  const mobile=w/h<1.12
  const track=ease(cues.trace+.82,cues.resolve+.01,t)
  const f1=shot(w,h,mobile?653:629,322,mobile?Math.max(672,w/h*851):Math.max(1020,w/h*618),mobile?.5:.688,mobile?.62:.491)
  const f2=shot(w,h,cx,cy,mobile?Math.max(248,w/h*301):Math.max(335,w/h*178),mobile?.5:.698,mobile?.619:.524)
  const f=dolly(f1,f2,cx,cy,track)
  const lamp=windowAt(t).light
  // The camera slows as it crosses the desk. Its shade and the pool
  // on the wood brighten separately, well before the chip lights up.
  if(!low)f.left-=f.width*.286*(1-ease(80.05,82.91,t))
  c.save();lens(c,f)
  studyRoom(c,a.study,f)
  spectator(c,a,t-june.silicon+windowOffset,low,true)
  spot(c,519,434,386,223,'#ffc45741','#e6841400')
  magnifier(c,t,a)
  c.save();c.globalAlpha=1-lamp
  c.fillStyle='#071b2dcc'
  c.fillRect(f.left-1,f.top-1,f.width+2,bottom(f)-f.top+3)
  spot(c,803,285,312,301,'#44648258','#142c4200')
  c.restore()
  const bulb=ease(cues.lamp,cues.lamp+.34,t)
  if(bulb<1){
    c.save();c.globalAlpha=1-bulb
    c.translate(473,138);c.rotate(-.383)
    spot(c,0,0,107,86,'#07162285','#13233700')
    oval(c,0,0,54.7,15.6,tint(c,0,-17,0,16,'#0e1722','#163042','#263b4c'),0,1.7,'#3c3931')
    oval(c,-1,-5,17.9,8.8,tint(c,0,-13,0,3,'#23313d','#3f4a52'),0,1.3,'#212934')
    c.restore()
  }
  c.save();c.globalAlpha=bulb
  c.globalCompositeOperation='screen'
  spot(c,473,138,117,117,'#ffe9a396','#fe972e00')
  c.globalAlpha=lamp
  spot(c,494,327,249,361,'#ffcd7456','#ffaa3500')
  const glint=pulse(t,cues.trace+.04,.28)
  if(glint>.01){
    c.globalAlpha=glint
    c.drawImage(a.specimen.flare,cx-53,cy-58,108,108)
  }
  c.restore()
  if(track<.95)dust(c,f,t,31)
  c.restore()
}
