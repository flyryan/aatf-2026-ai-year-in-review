import {type C,type Point,tint,paint,ease,mix,pulse,oval} from '../overture/paint.ts'
import type {Art,Cel} from './art.ts'
import {type Key,type View,dissolve,track,halo,line} from './light.ts'
import {clearance} from './choreography.ts'
import {eyes,faceLight} from './reflection.ts'
import {smear,stockSmear} from './smear.ts'
import {whole} from '../stage/whole.ts'

// Pivot in the fur just behind the scarf knot. Every move through
// Skunky's reflection is specified in terms of that eye, including
// rotation of the head. No second painting or dissolve on the push in.
const neck:Point=[353,555]
const pixel=801/1750
export function closeCamera(v:View,t:number){
  const {w,h,portrait:p}=v
  const look=eyes(t)
  const roll=track(t,[[60.5,.038],[61.43,-.038],[62.24,.026,.065],[63.09,.092],[63.93,-.041],[64.72,.027],[66.56,.003]])
  const lean=track(t,[[60,.048],[61.67,0],[62.57,-.029],[63.58,-.011],[64.49,0]])
  const k=(p?Math.min(h*.786,Math.max(h*.704,w*.97)):h*1.075)/801
  const drift=track(t,[[59.44,Math.max(5.1,w/h*2.58)],[60.47,1.28,-1.32],[61.01,.589,-1.091],[61.74,.057,-.248],[62.28,.009,-.039],[64,-.008],[65,0]])
  const bx=w*((p?.742:.802)+(p?.093:.042)*clearance(v))+h*(drift+lean)
  const by=h*(p?.666:.532)+Math.sin(t*3.07)*3.5
  const ix=(350+look.x)*pixel,iy=(450+look.y)*pixel
  const cs=Math.cos(roll),sn=Math.sin(roll)
  const eyeX=neck[0]+(ix-neck[0])*cs-(iy-neck[1])*sn
  const eyeY=neck[1]+(iy-neck[1])*cs+(ix-neck[0])*sn
  const eyeW=bx+(eyeX-394)*k,eyeH=by+(eyeY-376)*k
  const pull=ease(64.56,69.13,t)
  const aimX=w*(p?.5:.669)-w*(p?0:.169)*ease(67.34,69.3,t)
  const aimY=h*(p?.626:.53)-h*(p?.126:.03)*ease(67.34,69.3,t)
  const x=mix(eyeW,aimX,pull),y=mix(eyeH,aimY,pull)
  // On an upright screen his other eye, nose and fur leave the picture on the way
  // in. There the camera sets off sooner and goes evenly, so they do not flicker by.
  const dive:Key[]=p?[[62.6,-.005,.06],[64,.3,.48],[65.65,1.2,.57]]:
    [[63.59,.044,.092],[64.41,.149,.40],[65.65,1.18,.94],[66.96,2.029,.408]]
  const zoom=Math.exp(track(t,[[60,-.154],[61.89,-.04,.058],...dive,[67.52,2.282,.678],[68.82,3.876,1.84],[69.82,6.061,2]]))
  // Keep the balcony behind him until every corner falls on opaque fur.
  // A fixed zoom cutoff leaves the distant columns visible on wide screens.
  const magnification=k*zoom
  const covers=eyeX-x/magnification>=222&&eyeX+(w-x)/magnification<=518&&
    eyeY-y/magnification>=213&&eyeY+(h-y)/magnification<=463
  return {x,y,eyeX,eyeY,k,roll,zoom,drift,covers}
}

function knots(c:C,a:Cel,t:number){
  const lift=.066*Math.sin(t*4)-.086*pulse(t,63.31,.55)
  c.save()
  c.translate(577,551);c.rotate(lift);c.translate(-577,-551)
  c.clip(new Path2D('M569 524L654 469H752V618L610 618L579 570Z'))
  c.drawImage(a,0,0,801,801)
  c.restore()
}
function rig(c:C,art:Art,t:number,roll:number,k:number){
  const a=art.joy
  if(k<8){
    knots(c,a,t)
    c.save()
    c.clip(new Path2D('M249 564L382 528L559 517L588 534L587 564L624 615L767 655L780 818H56V631Z'))
    c.drawImage(a,0,0,801,801)
    c.restore()
    paint(c,'M248 509L289 599Q328 631 416 592L557 526L552 460L371 416Z','#282024')
  }
  c.save()
  c.translate(...neck);c.rotate(roll);c.translate(-neck[0],-neck[1])
  if(k<180){
    c.save()
    c.clip(new Path2D('M59 8H690L691 418L605 491L556 522Q499 553 444 576Q337 624 331 618Q297 609 286 573L249 564L62 536Z'))
    c.drawImage(a,0,0,801,801)
    c.restore()
    // The light in his eyes begins a new pass on a graphics card. The one before it holds
    // only his turned head, and its lower edge would stay on his scarf as a thin line.
    whole(c)
  }
  faceLight(c,t)
  c.save();c.globalCompositeOperation='screen'
  const near=pulse(t,62.99,.64)+.59*pulse(t,61.59,.36)
  dissolve(c,.23+.47*near,()=>{
    halo(c,137,395,202,175)
    halo(c,169,418,29,13,'white')
    halo(c,292,272,157,71)
    halo(c,212,138,164,123)
  })
  c.restore()
  c.restore()
}

// Where the arcade stands, and how far the lens spreads it. At full speed a
// short exposure leaves each column a solid core. While the camera settles the
// exposure is longer, or the last edges would flicker.
const exposure=[.15,.085] as const
// Sky and city go into the shade with it, so its edges stand out less, and the
// light comes back when Skunky has arrived.
const shade=.3
export function arcade(v:View,t:number){
  const {w,h,portrait}=v,{drift,zoom}=closeCamera(v,t)
  return {x:w*(portrait?.56:.71)+drift*h*.81,W:Math.max(2.24*w,h*3.17)*(1-.39*(1-zoom))}
}
export function swing(v:View,t:number){
  const speed=Math.abs(arcade(v,t+.008).x-arcade(v,t-.008).x)/.016
  // The last drift of the resting camera stays sharp.
  return Math.max(0,Math.min(v.w*.5,speed*mix(...exposure,ease(.4,1.1,speed/v.h)))-2)
}
export function closeup(c:C,v:View,t:number,art:Art){
  if(t<59.44||t>=69.83)return
  const {w,h,portrait}=v
  const g=closeCamera(v,t)
  const {x,y,zoom,eyeX,eyeY}=g
  c.save()
  const passing=swing(v,t),{x:tx,W}=arcade(v,t)
  if(!g.covers)dissolve(c,shade*ease(59.5,60.4,t)*ease(0,.1,passing/h),()=>{c.fillStyle='#0e1a35';c.fillRect(0,0,w,h)})
  // Nothing of it is in the picture at first: time to lay out the layers.
  if(tx-(W+passing)/2>w)stockSmear(v)
  else if(!g.covers)smear(c,v,passing,c=>{
    // The arcade is farther away than the balcony, the far stone
    // pillars crossing more slowly than the near edge of the terrace.
    const H=W*art.cloister.height/art.cloister.width
    c.drawImage(art.cloister,tx-.5*W,h-H,W,H)
    c.save()
    const top=h*(portrait?.912:.887)
    const railing=new Path2D()
    railing.moveTo(tx-W*.43,h*1.26)
    railing.quadraticCurveTo(tx,h*.549,tx+W*.36,h*1.28)
    c.save();c.clip(railing)
    for(let i=-18;i<=17;i++){
      const u=tx+i*83
      line(c,[u,top-251],[u,h],8,tint(c,u-5,0,u+5,0,'#391519','#f3bc55','#fce792','#41242b'))
    }
    c.restore()
    paint(c,railing,null,21,'#25171d')
    paint(c,railing,null,15,'#82502f')
    c.translate(0,-3)
    paint(c,railing,null,5,'#f6c27a')
    c.restore()
  })
  c.translate(x,y)
  const k=zoom*g.k
  c.scale(k,k);c.translate(-eyeX,-eyeY)
  rig(c,art,t,g.roll,k)
  c.restore()
}
