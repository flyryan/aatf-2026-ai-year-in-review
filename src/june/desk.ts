import {source} from '../overture/plates.ts'
import {type C,ease,oval,paint,pulse,sheet,spot,tint} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {chest,collar} from '../overture/arms.ts'
import {blink} from '../february/desk.ts'
import {studyRoom} from '../may/study.ts'
import {lens} from '../march/camera.ts'
import {dust} from './camera.ts'
import {slope,scale,trackY,nose,exit,deskCamera} from './framing.ts'
import {type JuneArt} from './art.ts'
import {bevel,consist,rail,signal} from './train.ts'
import {cues,departDistance} from './timing.ts'

const edge='M341 357L1340 522V-265H341Z'

// Both paws use the same filtered plate. Chromium can otherwise switch
// the WebP decode size between the two scales on the first frame.
let paws:HTMLCanvasElement|undefined
function cheek(image:HTMLImageElement){
  if(!paws){
    const ctx=sheet(540,720)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(source(image),0,0,540,720)
    paws=ctx.canvas
  }
  return paws
}

// On the train shot the paws support his cheeks. At the magnifier the
// pivot is the neck inside the scarf, on the opening's torso drawing.
// Keep the head and its contact shadow in those same coordinates.
const torsoX=641,torsoY=315,bodyScale=.8
function chipNeck(watch:number,tilt:number,breath:number){
  return {
    x:643-4*watch-2*tilt,
    y:363+2*watch+2.4*tilt+1.9*breath
  }
}

export function spectator(c:C,a:JuneArt,t:number,low:boolean,night=false){
  const p=a.character
  const watch=night?ease(1.8,6.6,t):ease(4.28,7.1,t)
  const tilt=low?0:pulse(t,night?2.52:2.27,.39)
  const breath=low?0:Math.sin(2.28*t+.3)
  const x=night?789-6*watch:764+13*watch
  const y=night?303+6*watch:320-7*tilt-5*watch
  const scale=night?.788:.838
  const beat=low?0:blink(t,night?[1.18,4.32,7.76]:[1.73,3.99,6.64])
  c.save();c.clip(new Path2D(edge))
  c.save();c.translate(900,429);c.rotate(.033+.068*breath+.09*tilt)
  c.drawImage(source(p.tail),-105,-346,412,412);c.restore()
  const neck=night?chipNeck(watch,tilt,breath):undefined
  c.save();c.translate(x-bodyScale*torsoX,y-bodyScale*torsoY)
  c.scale(bodyScale,bodyScale)
  // The seated pose exposes more of his back. Carry the fur past the
  // sloping desktop and let the desk mask determine the bottom edge.
  c.save()
  if(night){c.translate(0,torsoY);c.scale(1,1.125);c.translate(0,-torsoY)}
  chest(c,0,0)
  c.restore()
  collar(c,p,0,0)
  if(neck)spot(c,neck.x+27,neck.y-11,104,38,'#2c0c0d80','#241a1700')
  c.restore()
  if(night){
    // The near shoulder follows the chest, with the elbow and both
    // paws hidden below the edge of the table.
    c.save();c.translate(x+88,y+42)
    const arm='M-18 -2Q-30 13 -28 37Q-29 53 -37 61L-31 59Q-35 76 -28 115L59 135Q48 86 46 57Q47 36 42 24L45 26Q40 8 30 1'
    const fur=tint(c,-24,22,39,70,'#4d413b','#393337','#2e2a2e','#1a1d27')
    paint(c,arm+'Q16 -16 -3 -12L1 -15Q-6 -16 -18 -2',fur)
    paint(c,arm,null,1.86,'#14141c')
    spot(c,6,-6,30,17,'#2d2a31d1','#2d2a3100')
    paint(c,'M-23 24Q-14 3 7 4L-6 11L1 10Q-12 15 -23 24Z','#67534a')
    paint(c,'M-25 55L-23 48L-28 55Q-24 46 -25 33',null,1.13,'#635750')
    for(let i=0;i<3;i++){
      const j=i*11,b=39+j*.46
      paint(c,'M'+(j-14)+' '+b+' l3 21l12 11l6 47',null,1.74,'#aea897')
      oval(c,j-14,b,2.74,2.74,'#352f2b',0,1.67,'#c1b8a4')
    }
    c.restore()
  }else{
    c.save();c.translate(805,318)
    paint(c,'M-11 31C4 -19 63 -19 75 28L92 109Q72 140 50 119Z',tint(c,25,15,61,93,'#685541','#373038','#151925'),1.8)
    c.restore()
  }
  c.restore()
  if(!night){
    spot(c,661,416,63,12,'#201011b3','#10080700')
    paint(c,'M744 302Q664 309 624 372Q606 419 660 413Q698 398 728 364Z',
      tint(c,638,311,664,405,'#51433a','#322f32','#1d1c24'),1.86)
  }
  c.save()
  if(neck)c.translate(x+bodyScale*(neck.x-torsoX),y+bodyScale*(neck.y-torsoY))
  else c.translate(x,y+1.52*breath)
  c.scale(scale,scale)
  const look=night?-.77+.3*watch:-.63+1.27*watch+.26*tilt
  const gaze={look,down:night?.87:.84-.12*tilt-.17*watch,blink:beat,wide:.38+.42*tilt+.18*watch,
    glint:.43+.47*watch,smile:.16+.55*watch+.39*tilt,snap:tilt*.42,quirk:.39+.43*tilt}
  head(c,p,374+t,0,0,-.071+.083*watch-.039*tilt+.006*breath,low,false,undefined,gaze)
  c.restore()
  if(!night){
    // The far elbow connects behind the cheek. Its fingers cup the
    // lower edge of the muzzle while the chin stays free to turn.
    c.save();c.translate(651,418);c.scale(-.767,.767);c.rotate(.065+.012*breath)
    c.drawImage(cheek(a.cheek),-111,-215,177,236)
    c.restore()
    spot(c,872,449,72,16,'#261208b8','#1c0e0800')
    c.save();c.translate(869,446);c.rotate(.027-.056*watch+.012*breath)
    c.drawImage(cheek(a.cheek),-111,-215,177,236)
    c.restore()
  }
}

function platform(c:C,a:JuneArt,front:boolean){
  const column=(x:number,y:number,end:number)=>{
    const height=end-y
    c.save();c.translate(x,y)
    spot(c,4,height,37,9,'#1a1108b7','#1a0b0900')
    const gold=tint(c,-8,0,8,0,...bevel)
    for(const side of [-1,1]){
      if(side===1&&x>364||side===-1&&x<35)continue
      c.save();c.scale(side,1)
      paint(c,'M0 53Q6 1 54 0H33Q12 19 0 37Z',gold,2.1)
      c.restore()
    }
    c.fillStyle=gold;c.fillRect(-7,-4,14,height)
    for(const [v,w] of [[3,13],[12,11],[height-19,11],[height-12,15],[height-5,20]]){
      c.fillStyle=tint(c,-w,0,w,0,...bevel);c.fillRect(-w,v-3,w*2,9)
      c.fillStyle='#44291e';c.fillRect(-w,v+6,w*2,2)
    }
    c.restore()
  }
  const k=.56
  c.save();c.translate(258,trackY(258)-151);c.scale(k,k)
  if(!front){
    paint(c,'M-24 264L369 322L571 270L175 205Z','#1d130c83')
    for(let i=0;i<3;i++)column(144+191*i,100+26*i,217+30*i)
    for(const i of [0,1,2,3]){
      c.save();c.translate(118+98*i,121+14*i)
      c.fillStyle='#332011';c.fillRect(-2,-7,4,40)
      oval(c,0,36,10,7,'#ffe4a9')
      paint(c,'M-18 35Q0 7 18 35Z',tint(c,-12,0,14,0,...bevel),2)
      spot(c,0,36,64,69,'#fff4acb0','#ffa24538','#fe931300')
      c.restore()
    }
  }else{
    // This slab is between the track and the viewer. The supports
    // emerge from its top at the same perspective as the canopy.
    paint(c,'M-49 324L396 394L453 369L9 300Z','#24130897')
    paint(c,'M-49 301L396 371V388L-49 319Z',tint(c,0,320,0,386,'#214049','#2a2123'),2)
    paint(c,'M396 371L451 344V363L396 388Z','#694325',2)
    paint(c,'M-49 301L396 371L451 344L6 274Z',tint(c,0,260,0,379,'#f3dba0','#a87748','#ecc17e'),2)
    for(let i=0;i<16;i++)paint(c,'M'+(-49+27*i)+' '+(301+4.25*i)+'l56 -27',null,1.4,'#62472db0')
    for(let i=0;i<4;i++)column(28+122*i,134+i*19.7,299+i*19.2)
    c.drawImage(source(a.canopy),0,0,555,555*3/7)
  }
  c.restore()
}

// The back of the desk turns a corner before the first coach. Carry the
// rails across the gap on a miniature bridge built into the station plinth.
function trestle(c:C,left:number){
  if(left>=324)return
  c.save()
  c.transform(1,slope,0,1,0,375)
  const iron='#142431',copper='#977655'
  const l=left-72
  const cap=tint(c,0,-13,0,23,'#b59156','#233244','#30272a','#775d42')
  const shadow='M'+l+' 13H262L305 1L313 22H'+l+'Z'
  paint(c,shadow,'#100f14b3')
  spot(c,212,16,129,10,'#190c09a6','#210e0900')
  // A lattice slung underneath the deck, with a short stone abutment
  // at the point where the track meets the wood.
  for(let x=200;x>l-68;x-=66){
    paint(c,'M'+x+' 14l-66 33M'+x+' 47l-66 -33',null,5.3,iron)
    paint(c,'M'+x+' 13l-66 33M'+x+' 46l-66 -33',null,1.3,copper)
    paint(c,'M'+x+' 11V48',null,7.2,iron)
    for(const y of [19,43])oval(c,x,y,1.74,1.63,copper)
  }
  c.fillStyle=cap;c.fillRect(l,44,203-l,8)
  c.fillStyle='#d2a85a';c.fillRect(l,43,203-l,1)
  paint(c,'M182 11H221L230 44H173Z',tint(c,170,23,230,23,'#352f2c','#5c5345','#987b53'),1.5,iron)
  paint(c,'M221 11L248 0L261 29L230 44Z','#473728',1.2,iron)
  paint(c,'M173 42H232L263 28V34L233 49H173Z','#453837',1.6,iron)
  paint(c,'M'+l+' -19H290L265 10H'+l+'Z',cap,1.24,iron)
  paint(c,'M'+l+' 8H266L263 17H'+l+'Z',cap,1.36,iron)
  paint(c,'M'+l+' 9H266',null,1.5,'#fabd6c')
  for(let x=230;x>l;x-=22)oval(c,x,13,1.3,1.2,'#bf9558')
  c.restore()
}

export function railway(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  const f=deskCamera(w,h,t)
  if(!low&&t<1.61)f.left-=f.width*.308*(1-ease(-.85,1.61,t))
  const front=nose(t),travel=departDistance(t)
  c.save();lens(c,f)
  studyRoom(c,a.study,f)
  spot(c,454,352,286,216,'#ffc8635e','#efa14919','#f19f3800')
  spectator(c,a,t,low)
  trestle(c,f.left)
  platform(c,a,false)
  c.save()
  c.transform(scale,slope*scale,0,scale,0,375)
  rail(c,(f.left-50)/scale,(f.left+f.width+50)/scale,0,true)
  c.restore()
  signal(c,exit+37,trackY(exit+37)-126,.51,1-ease(cues.green-.095,cues.green+.105,t))
  c.save();c.transform(scale,slope*scale,0,scale,front,trackY(front))
  consist(c,a,travel,(f.left-front-30)/scale,(f.left+f.width-front+30)/scale)
  c.restore()
  platform(c,a,true)
  dust(c,f,t,37)
  c.restore()
}
