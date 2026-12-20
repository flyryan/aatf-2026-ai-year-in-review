import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,windowed} from '../../overture/paint.ts'
import {alpha,edge,flare,portrait,shot} from '../../august/stage.ts'
import {layer,rand,rem,set,star} from '../../september/stage.ts'
import {travel} from '../../september/camera.ts'
import {legend} from './weather.ts'

// The painting is illustrative. Use the same mask for the empty patches,
// the moving edge of the new light and the permanent key for estimates.
const missing='M302 348Q300 331 331 329T366 319Q380 305 392 309Q388 283 417 278'+
  'Q419 257 437 258Q449 239 474 244Q487 230 507 239Q519 231 531 228'+
  'Q543 207 558 217Q580 201 591 211Q617 188 636 206T668 206'+
  'Q693 199 690 216Q700 228 674 230Q659 246 642 239Q632 259 607 251'+
  'Q593 263 582 258Q576 276 552 273Q546 288 529 290Q517 322 485 314'+
  'Q467 332 443 316Q426 340 409 330Q389 353 369 343Q350 357 340 350Q309 365 302 348Z'
function missingLight(c:C,t:number){
  const u=ease(44,46.6,t)
  const sky=new Path2D(missing)
  for(const [x,y,r] of [[565,306,11],[477,208,12],[385,281,14],[603,273,7],[434,345,8],[593,180,8]]){
    sky.moveTo(x+r,y);sky.arc(x,y,r,0,Math.PI*2)
  }
  const x=mix(204,732,u)
  const front=(v:number)=>x+41*Math.cos((v-270)*.018)
  const shade=new Path2D()
  for(let y=142;y<=378;y+=4)shade.lineTo(front(y),y)
  shade.lineTo(774,378);shade.lineTo(774,142);shade.closePath()
  c.save();c.clip(sky)
  // A void appears in the survey. Retain hatching after the fill so the
  // viewer can follow the distinction even without the colour difference.
  c.fillStyle='#49a2e825';c.fillRect(275,141,444,227)
  for(let v=207;v<x+44;v+=8){
    edge(c,[v,383],[v+93,153],1.07,'#091536b8')
    edge(c,[v+1.32,383],[v+94.32,153],.82,'#7ef8f587')
  }
  paint(c,shade,'#09162a')
  c.save();c.clip(shade)
  for(let j=0;j<8;j++){
    const y=192+j*23
    paint(c,`M262 ${y+47}Q486 ${y-9} 710 ${y-51}`,null,.91,'#76d2f13c')
    const x=312+j*51
    paint(c,`M${x} 174Q${x-41} 262 ${x+45} 387`,null,.83,'#99d6fb2f')
  }
  c.restore()
  if(u>0&&u<1){
    paint(c,shade,null,2.34,'#b5f8fc')
    const y=344-134*u
    spot(c,front(y),y,39,56,'#fffbcdcc','#a9f7ec55','#97eaff00')
    flare(c,front(y),y,22,'#fff4bf',.81)
  }
  c.restore()
  paint(c,sky,null,2.31,'#14243a78')
  paint(c,sky,null,.97,'#abffefc9')
  alpha(c,windowed(t,44.72,45.67,47.61,48.23),()=>{
    edge(c,[519,301],[541,335],1.42,'#bafffc')
    oval(c,519,301,3.74,3.74,'#c6fff2',0,1.3,'#082042')
    legend(c,'Estimated',556,350,20,'#d1fffa')
  })
}

function stars(c:C,t:number){
  const turn=t-41.5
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
  star(c,7,-4,22*pulse(t,42.24,.26),turn*.53)
  c.restore()
}
export const deepSky:Shot=(c,w,h,t,a)=>{
  const phone=portrait(w,h),ratio=w/h
  const pull=travel(t,[[40.9,.45],[42.55,.78],[44.27,.96],[46.91,1],[48.3,1.09],[50,1.41]])
  const width=(phone?Math.max(465,463*ratio):Math.max(747,491*ratio))*pull
  const rise=ease(47.78,49.89,t)
  const f=shot(w,h,493,278,width,phone?.5:.69,(phone?.631:.482)-.62*rise)
  set(c,f,a['sky-starlight'],'#081123')
  stars(c,t)
  alpha(c,windowed(t,42.47,43.52,47.38,48.39),()=>missingLight(c,t))
  const pan=ease(42.57,47.46,t)
  const size=Math.max(1321,1.65*width*Math.max(1,h/w))*(1+.72*(1-pan)-.64*rise)
  alpha(c,ease(42.7,44.28,t)*(1-ease(48.07,49.05,t)),()=>{
    c.translate(493,278);c.rotate(.33-.056*(t-42))
    layer(c,a['sky-dome'],0,0,size)
    const r=size*.165
    const turn=travel(t,[[43,-2.83],[46.82,-1.31],[48.32,.66],[49,1.32]])
    flare(c,r*Math.cos(turn),r*Math.sin(turn),26,'#ffd97d',.47)
  })
  alpha(c,windowed(t,47.29,48.21,48.48,49.47),()=>{
    spot(c,493,278,281,168,'#ffcb7463','#ffeb7600')
    flare(c,493,278,62,'#ffe5a1',.45*pulse(t,48.32,.28))
  })
  c.restore()
}
