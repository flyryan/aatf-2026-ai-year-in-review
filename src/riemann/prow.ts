import {type C,type Point,tint,ease,paint,pulse} from '../overture/paint.ts'
import {type Art} from './art.ts'
import {type View,track,dissolve,halo,sparkle} from './light.ts'
import {type Flight} from './causeway.ts'
import {threads,cast,reply,carvedTip} from './filaments.ts'
import {pivot,shoulder,lift,elbow,bend} from './salute.ts'
import {plus,mul} from './origami.ts'

// Camera just astern of the figurehead. As we crest the bridge, an
// airship rises into the shot and falls into step alongside us.
// The hull, feet, pennant and tail share this single point on the deck.
export function dock(v:View,g:Flight,t:number){
  const {w,h,portrait:p}=v
  const size=p?Math.min(w*.001212,h*.000719):Math.min(h*.001337,w*.00081)
  const column=size*(p?400:406)
  const contact=h-(p?118:111)*size+71*size*ease(144,149.6,t)
  const lean=track(t,[[136,-.171],[137.14,-.093,.078],[139.74,.022],[142.43,-.018],[144.44,.009,.013],[146.8,-.009],[149.9,.013]])
  const left=track(t,[[136,-.958,.308],[137.5,-.34,.265],[140.16,.083],[142.88,-.134],[144.2,-.073,.068],[145.1,-.047],[149.8,-.253,-.064]])
  const rise=track(t,[[136.43,10.41,-3.52],[137.47,5.08,-5.36],[138.62,1.31,-1.45],[140.1,-.092],[142.73,.119],[144.1,.005,-.11],[146.5,-.073],[149.9,.083]])
  const distance=g.f*.0089/size+track(t,[[136,-1.32,.27],[137.47,-.659,.53],[140,0,.115],[144,.222,.052],[150,.423,.016]])
  const x=(column-g.x)*distance/g.f+left
  const y=(g.y-contact)*distance/g.f
  const anchor=plus(plus(g.camera,mul(g.dir,distance)),plus(mul(g.X,x),mul(g.Y,y)))
  anchor[1]-=rise
  anchor[1]+=.038*Math.sin(t*3.54)+.043*Math.sin(t*1.681)
  const screen=g.world(anchor)
  const k=g.f*.0089/screen.z
  return {x:screen.x,y:screen.y,k,angle:lean+.0097*Math.cos(2.418*t),z:screen.z}
}

function part(c:C,art:Art,selection:Path2D){
  c.save()
  c.clip(selection)
  c.drawImage(art.figurehead,0,0,840,630)
  c.restore()
}

// A loose knot, a broad curved strip of cloth and the thinner return
// along the lower edge. The root remains fixed to the base of his neck.
export function ribbon(u:number,t:number):Point{
  const a=u*7.08-t*8.43
  const b=u*4.89-t*3.62
  const hair=1.21+.76*Math.sin(a)+.68*Math.cos(b)
  return [407-156*u+3.4*Math.sin(b)*u,215+u*(-10+12*Math.cos(b)+11*Math.sin(a)+1.9*Math.sin(a*2.13))+8*Math.sin(u*3.14159)+hair*2*u]
}
function scarf(c:C,t:number){
  const edge:Point[]=[],lower:Point[]=[],crease:Point[]=[]
  for(let j=0;j<=48;j++){
    const u=j/48,[x,y]=ribbon(u,t)
    const h=(4.8+3.93*Math.sin(Math.PI*u)**.52+1.811*Math.cos(8.67*u-t*8.205))*(1-ease(.927,1,u))
    edge.push([x,y-h])
    lower.push([x,y+.95*h])
    crease.push([x,y+.17*h])
  }
  const path=(a:Point[],b:Point[])=>{
    const p=new Path2D()
    p.moveTo(...a[0])
    for(let i=1;i<a.length;i++)p.lineTo(...a[i])
    for(let i=b.length-1;i>=0;i--)p.lineTo(...b[i])
    p.closePath()
    return p
  }
  const red=tint(c,242,202,413,214,'#e2582f','#ff5025','#981928','#ec3823','#ac1720','#570e1a')
  const vermilion=tint(c,254,216,413,214,'#e73628','#84131a','#db3020','#751625','#8b131c','#490e1a')
  const p=path(edge,lower)
  paint(c,p,red,2.64,'#1e1019')
  paint(c,path(crease,lower),vermilion)
  paint(c,p,null,1.26,'#140e11')
  c.save()
  c.clip(p)
  const g=c.createLinearGradient(232,0,433,0)
  for(let i=0;i<=24;i++){
    const h=Math.sin(i*.477+t*7.28)
    g.addColorStop(i/24,h>0?'rgba(255,161,93,'+h*.37+')':'rgba(67,12,29,'+-h*.593+')')
  }
  c.fillStyle=g
  c.fillRect(217,141,244,163)
  c.restore()
}

// The bow and Skunky were drawn as one pose. Rigid cels take their
// pivots from the painting. Neither the eyes nor the muzzle morph.
const cuts:Record<string,string>={
  head:'M321 26H566V240L496 224L481 208Q431 208 395 210L378 188L330 185Z',
  anchored:'M0 475H339L358 434L368 413Q408 409 401 370L363 363L334 349L345 244L375 242L383 237L392 231L402 226L456 216L490 224L484 239L456 266L458 283L467 316L477 323L483 333L495 338L500 370L510 382L550 382L582 331L720 333V678H0Z',
  upper:'M452 243Q451 233 466 229Q485 230 498 247L519 270L524 301Q517 327 490 326.6L484.5 321L484.3 324.9Q480.7 323.2 478.1 315L475.2 318.8C471.8 313 473.3 293.7 457.3 277Z',
  lower:'M487 315Q507 304 512 295L540 304L563 379L516 382L511 349L491.6 327.5L483 320Z',
  collar:'M397 204L409 198L433 203L481 202L503 227L517 249L461 245L405 229L395 225L393 216Z',
  tail:'M53 236H265L322 264L328 327Q347 367 395 364L408 382L389 414L365 431L351 439L329 465L136 462L58 425Z'
}
const cache=new Map<string,Path2D>()
function cel(id:string){
  if(!cache.has(id))cache.set(id,new Path2D(cuts[id]))
  return cache.get(id)!
}
function reach(c:C,a:Art,t:number){
  // The small sliver of fur normally covered by his elbow.
  const shade=tint(c,468,318,488,314,'#282528','#2f2827','#3e342f','#876c51')
  paint(c,'M449 253Q480 253 486 299L492 335L488 342L478 338L464 318Z',shade)
  const light=tint(c,477.55,332,490.92,331.82,'#39332c','#574939','#908170','#ddc9ac','#ead8b8','#eddab8','#f7e3c1','#fae7c6','#ffefd2')
  paint(c,'M475 298Q489 304 492.2 325L492 346L482.5 341L477.3 317L480 322L478 310L479.4 315Z',light)
  paint(c,'M474 291Q493.51 307 493.61 341L491.38 341Q490.97 306 474 291Z','#352019')
  part(c,a,cel('anchored'))
  c.save()
  pivot(c,shoulder,lift(t))
  part(c,a,cel('upper'))
  pivot(c,elbow,bend(t))
  part(c,a,cel('lower'))
  c.restore()
}
function crew(c:C,t:number,a:Art){
  const seconds=t-136
  const wake=pulse(t,139.12,.677)-.553*pulse(t,140.12,.607)+.53*pulse(t,142.39,.731)
  const gaze=.047*Math.sin(seconds*2.3)-.092*wake-.068*ease(138.58,141.84,t)
  const brush=.056*Math.sin(seconds*4.11)+.058*Math.sin(seconds*2.047)+.029*Math.sin(seconds*5.17)-.086*wake
  reach(c,a,t)
  paint(c,'M361 365L389 368L407 358L422 402L389 417L372 414Z','#211e27')
  c.save()
  pivot(c,[393,386],brush)
  part(c,a,cel('tail'))
  c.restore()
  paint(c,'M406 184L462 187L484 227L405 227L382 240Q389 231 397 223Z','#231c21')
  paint(c,'M375 244 Q386 236 398 222',null,1.88,'#1b1318')
  scarf(c,t)
  c.save()
  pivot(c,[451,210],gaze)
  part(c,a,cel('head'))
  c.restore()
  part(c,a,cel('collar'))
}

// `gone` runs from 0 to 1, where the last tuft of his hair is below the picture.
export function passenger(c:C,v:View,t:number,g:Flight,a:Art,gone=0){
  if(t<136.5||gone>=1)return
  const {x,y,k,angle,z}=dock(v,g,t)
  if(z<1||y-v.h>650*k)return
  const s=k*(1+.2*gone)
  c.save()
  c.translate(x,y+gone*(v.h-y+490*s));c.rotate(angle);c.scale(s,s);c.translate(-447,-482)
  crew(c,t,a)
  threads(c,t)
  c.globalCompositeOperation='screen'
  const shine=pulse(t,cast+.052,.231)+.25*pulse(t,cast+.211,.55)
  dissolve(c,.172+.11*Math.sin(2.5*t)**2,()=>{
    halo(c,491,109,121,121)
    halo(c,529,251,76,158)
  })
  dissolve(c,.627*pulse(t,reply+1.117,.348),()=>{
    halo(c,501,116,145,118)
    halo(c,512,245,96,152)
    halo(c,434,311,156,74)
  })
  dissolve(c,shine,()=>{
    halo(c,...carvedTip,156,51)
    halo(c,...carvedTip,36,36,'white')
    sparkle(c,...carvedTip,22,.17*t)
  })
  c.restore()
}
