import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,windowed} from '../../overture/paint.ts'
import {alpha,edge,flare,portrait,shot} from '../../august/stage.ts'
import {layer,rand,rem,set,star} from '../../september/stage.ts'
import {travel} from '../../september/camera.ts'
import {legend} from './weather.ts'

// The survey missed much of the Galactic plane and small patches around
// bright stars. Keep this illustrative footprint fixed on the painting.
// https://menard.pha.jhu.edu/uvmap/
const missing='M302 348Q300 331 331 329T366 319Q380 305 392 309Q388 283 417 278'+
  'Q419 257 437 258Q449 239 474 244Q487 230 507 239Q519 231 531 228'+
  'Q543 207 558 217Q580 201 591 211Q617 188 636 206T668 206'+
  'Q693 199 690 216Q700 228 674 230Q659 246 642 239Q632 259 607 251'+
  'Q593 263 582 258Q576 276 552 273Q546 288 529 290Q517 322 485 314'+
  'Q467 332 443 316Q426 340 409 330Q389 353 369 343Q350 357 340 350Q309 365 302 348Z'

export function survey(t:number){
  const u=travel(t,[[46.58,0],[47.16,.138],[49.51,.853],[50.15,1]])
  const x=mix(273,728,u)
  const front=(y:number)=>x+23*Math.cos((y-270)*.025)
  return {u,front}
}

function missingLight(c:C,t:number,em:number){
  const {u,front}=survey(t)
  const sky=new Path2D(missing)
  for(const [x,y,r] of [[565,306,11],[477,208,12],[385,281,14],[603,273,7],[434,345,8],[593,180,8]]){
    sky.moveTo(x+r,y);sky.arc(x,y,r,0,Math.PI*2)
  }

  // Cover the gap on the very first frame, before the dome or legend
  // enters. The sweep is the only way for stars to appear inside it.
  const shade=new Path2D()
  for(let y=142;y<=378;y+=4)shade.lineTo(front(y),y)
  shade.lineTo(774,378);shade.lineTo(774,142);shade.closePath()
  c.save();c.clip(sky)
  // Let the restored glow through, keeping the stripes and the pin.
  const ink=1-.36*ease(50,51.33,t)
  if(u>0)alpha(c,ink,()=>{
    for(let v=210;v<694;v+=9){
      edge(c,[v,383],[v+93,153],1.12,'#07143385')
      edge(c,[v+1.4,383],[v+94.4,153],.83,'#b1ffff87')
    }
  })
  if(u<1){
    paint(c,shade,'#061123')
    c.save();c.clip(shade)
    for(let j=0;j<8;j++){
      const y=192+j*23
      paint(c,`M262 ${y+47}Q486 ${y-9} 710 ${y-51}`,null,.91,'#76d2f13c')
      const x=312+j*51
      paint(c,`M${x} 174Q${x-41} 262 ${x+45} 387`,null,.83,'#99d6fb2f')
    }
    c.restore()
    if(u>0){
      const y=mix(361,197,u)
      paint(c,shade,null,2.22,'#b5f8fc')
      spot(c,front(y),y,39,56,'#fffbcdcc','#a9f7ec55','#97eaff00')
      flare(c,front(y),y,26,'#fff4bf',.88)
    }
  }
  c.restore()
  alpha(c,ink,()=>{
    paint(c,sky,null,2.24,'#14243a78')
    paint(c,sky,null,1.06,'#abffefcc')
  })

  // The same pin describes the empty area and the light reconstructed
  // there. Switch only after the advancing edge crosses that point.
  function key(words:string){
    edge(c,[516,294],[545,345],3.2,'#081629')
    edge(c,[516,294],[545,345],1.47,'#bafffc')
    oval(c,516,294,3.77,3.77,'#c6fff2',0,1.36,'#082042')
    legend(c,words,554,346+.77*em,em,'#d1fffa')
  }
  alpha(c,windowed(t,44.27,44.82,47.59,48.19),()=>key('No data'))
  alpha(c,windowed(t,48.48,49.03,51.54,52.08),()=>key('Estimated'))
}

function stars(c:C,t:number){
  const turn=t-43.5
  c.save();c.translate(493,278);c.rotate(.014*turn)
  for(let i=0;i<247;i++){
    const x=(rand(i*67)-.5)*1254
    const y=(rand(i*48)-.5)*831
    const phase=rem(i*.327+t*(.16+.29*rand(i*61)))
    const r=.29+rand(i*29)**5*1.23
    const k=Math.sin(phase*Math.PI)
    alpha(c,k,()=>{
      if(i%13===0)star(c,x,y,k*4.03,i)
      else oval(c,x,y,r,r,'#d1f8ff')
    })
  }
  star(c,-61,-46,16*pulse(t,44.24,.26),turn*.53)
  c.restore()
}
export const deepSky:Shot=(c,w,h,t,a)=>{
  const phone=portrait(w,h),ratio=w/h
  const pull=travel(t,[[43,.48],[44.48,.82],[46.53,.965],[50.27,1],[52.3,1.09],[54,1.41]])
  const width=(phone?Math.max(482,592*ratio):Math.max(781,503*ratio))*pull
  const rise=ease(51.78,53.89,t)
  const f=shot(w,h,493,278,width,phone?.5:.696,(phone?.631:.48)-.62*rise)
  set(c,f,a['sky-starlight'],'#081123')
  stars(c,t)
  missingLight(c,t,width*Math.min(phone?.047:.0215,(phone?.032:.042)/ratio))
  const pan=ease(44.57,51.46,t)
  const size=Math.max(1321,1.65*width*Math.max(1,h/w))*(1+.72*(1-pan)-.64*rise)
  alpha(c,ease(44.7,46.28,t)*(1-ease(52.07,53.05,t)),()=>{
    c.translate(493,278);c.rotate(.33-.046*(t-44))
    layer(c,a['sky-dome'],0,0,size)
    const r=size*.165
    const turn=travel(t,[[45,-2.83],[50.82,-1.31],[52.32,.66],[53,1.32]])
    flare(c,r*Math.cos(turn),r*Math.sin(turn),26,'#ffd97d',.47)
  })
  alpha(c,windowed(t,51.29,52.21,52.48,53.47),()=>{
    spot(c,493,278,281,168,'#ffcb7463','#ffeb7600')
    flare(c,493,278,62,'#ffe5a1',.45*pulse(t,52.32,.28))
  })
  c.restore()
}
