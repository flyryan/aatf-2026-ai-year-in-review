import {type C, type Point, TAU, paint, oval, tint, ease, pulse} from '../overture/paint.ts'
import {camera} from '../january/lens.ts'
import {mill} from '../january/mill.ts'
import {rand} from '../stage/math.ts'
import {emptied} from '../overture/kept.ts'

const edge='#54311b'
const bank='M526 316 Q548 308 553 302 Q560 302 559 296 Q560 290 566 290 Q571 277 578 282 Q584 268 592 278 Q598 275 607 283 L656 279 Q664 268 672 276 Q682 270 688 282 Q694 278 700 287 L752 300 L754 358 L528 393Z'
function poppy(c:C,x:number,y:number,k:number){
  c.save();c.translate(x,y);c.scale(k,k)
  paint(c,'M1 21 Q2 11 0 3 M1 19 Q-3 9 -7 8 Q-5 16 1 19 M2 17 Q3 10 7 7 Q6 13 2 17','#445022',1.1,'#46501e')
  paint(c,'M0 4 Q-6 3 -6 -2 Q-5 -6 -2 -4 Q-1 -7 2 -4 Q9 -5 5 1 Q4 4 0 4Z',tint(c,-5,-3,4,1,'#fdca51','#f38433','#c83c1c'),.76,'#864023')
  paint(c,'M-5 -3 Q0 -2 0 4 Q1 -3 5 -3 M2 -3 Q1 -5 -1 -3',null,.64,'#a84721')
  c.restore()
}
function meadow(){
  // All the flowers share a printed sheet. Sample the grain in local
  // coordinates so the small details travel with the card as it unfolds.
  // Rasterize the small print once on the CPU. A GPU-backed source canvas
  // forces a synchronous readback the first time the card enters the shot.
  const paper=document.createElement('canvas')
  paper.width=760;paper.height=429
  const c=paper.getContext('2d',{willReadFrequently:true})!
  c.scale(3,3);c.translate(-518,-266)
  const shape=paint(c,bank,'#fce8b2',5.22,'#ffebc1')
  c.save();c.clip(shape)
  paint(c,shape,tint(c,582,281,592,348,'#43603c','#61733a','#8c9235','#bc983c','#586324'))
  paint(c,'M518 324 Q544 301 578 297 Q613 305 643 293 Q706 273 772 301 V363 L544 409Z',
    tint(c,690,287,663,370,'#e6cb52','#baae46','#949338','#606b26','#514a26'))
  for(let j=0;j<900;j++){
    const x=524+236*rand(j),y=280+rand(j+.71)*96
    const bright=j%4===0
    c.fillStyle=bright?'#fff0a454':'#523e133b'
    c.fillRect(x,y,.6+rand(j+24)*2.73,.5+rand(j+.9)*.88)
  }
  const trail='M643 295 C673 313 603 313 611 360 L657 356 C636 331 695 315 649 295Z'
  paint(c,trail,tint(c,641,300,646,349,'#efdc98','#ead098','#f7dea3','#d7af76'),1.1,'#806633')
  c.save();c.clip(new Path2D(trail))
  for(let i=0;i<66;i++){
    const x=615+rand(i+.22)*58,y=301+42*rand(i)
    oval(c,x,y,rand(i+.3)*3.2,.3+rand(i+62)*.49,i%3?'#75523572':'#fff0bfb3')
  }
  c.restore()
  for(let i=0;i<106;i++){
    const x=526+rand(i+.45)*224,y=290+rand(i+38.22)*78
    if(x>598&&x<680)continue
    const d=rand(i+.31)*4
    paint(c,'M'+x+' '+y+' q-4 -5 -5 -8 q3 2 5 8 q-1 -6 '+d+' -9 q-3 4 '+(-d)+' 9Z',i%2?'#41572f98':'#656c2786')
  }
  for(let i=0;i<46;i++){
    const s=i%2?1:-1
    const x=639+s*(41+rand(i+11)*71),y=290+rand(i+.41)*(s<0?63:38)
    poppy(c,x,y,(.18+.54*rand(i-.6))*(y<313?.55:1))
  }
  for(const pt of [[537,341,.91],[555,331,.82],[565,347,1.16],[585,337,1.03],[544,355,1],[707,315,.71],[731,312,.8]]){
    poppy(c,pt[0],pt[1],pt[2])
  }
  for(const side of [-1,1]){
    let last:Point|undefined
    for(let i=0;i<6;i++){
      const k=i/5,x=647+10*Math.sin(k*6)-23*k+side*(11+24*k),y=305+47*k*k
      const h=7+9*k, u=x+.22*Math.cos(k*6)
      if(last){
        const twine=new Path2D()
        twine.moveTo(...last);twine.quadraticCurveTo((last[0]+u)/2,last[1]+7,u,y-h+2)
        paint(c,twine,null,.88,edge)
      }
      const r=.71+k*.58
      c.fillStyle='#634220';c.fillRect(u-r,y-h,r*2,h)
      c.fillStyle='#ecc079';c.fillRect(u-r*.18,y-h,r*.62,h*.95)
      oval(c,u,y-h,r,.64,'#d6a569',0,.47,edge)
      last=[u,y-h+2]
    }
  }
  c.restore()
  paint(c,shape,null,1.04,'#543926')
  return c.canvas
}

let hill:HTMLCanvasElement|undefined
emptied(()=>{hill=undefined})
export function prepareMeadow(){return hill??=meadow()}
const size=(z:number)=>431/(z+10)
// January's windmill, viewed from the left side of the toy stage.
// Shift its lens to give the sail axle clearance against the postcard.
const lens={...camera(400,281,0),x:-9,y:0,z:-10,size,
  p:(x:number,y:number,z:number):Point=>[628+(x+(30-z)*.225)*size(z),300-y*size(z)]}

export function popUp(c:C,t:number,stock:HTMLImageElement){
  const field=prepareMeadow()
  const rise=ease(.18,1.89,t)*(1-ease(8.03,8.94,t))
  if(t>8.94)return
  const tilt=.028+rise*(Math.PI*.5-.028)+.051*pulse(t,2.03,.119)-.016*pulse(t,2.26,.096)
  const d=Math.cos(tilt)
  // Tilt around a hinge parallel to the shaft. The outer corners travel a
  // longer arc than the base, which stays fixed behind the pin barrel.
  c.save();c.transform(1,-.188,0,1,640,348+35*(1-rise))
  c.transform(1,0,.425*d,Math.sin(tilt)+.097*d,0,0)
  c.transform(1,.188,0,1,0,0);c.translate(-640,-348)
  c.save()
  c.globalAlpha*=.31*rise
  c.translate(-6.7,4.6)
  paint(c,bank,'#291a10')
  paint(c,'M594 300 L601 221 L594 219 L628 192 L663 218 L657 220 L666 300Z','#291a10')
  c.restore()
  c.drawImage(field,518,266,760/3,143)
  // Engage the drive only once the sails have cleared the brasswork.
  const turn=Math.max(0,Math.min(t,8)+.25*(1-Math.exp(-Math.max(t-8,0)*4))-1.46)
  const theta=-.801-TAU/5.66*(turn-.31*(1-Math.exp(-turn/.31)))
  c.save();c.translate(628,300);c.rotate(.058);c.translate(-628,-300)
  paint(c,'M595 299 L603 218 L596 215 L627 188 L660 215 L653 218 L661 299Z','#ffe9b9',3.4,'#ffe9b9')
  mill(c,lens,stock,theta)
  paint(c,'M601 277 L604 275 L605 273 L608 273 L611 277 L615 277 L612 279 L609 279 L608 282 L605 280 L605 278Z M613 296 L615 292 L618 291 L621 295 L624 296 L625 300 L615 300Z',
    '#b58e675f',.46,'#73594291')
  c.restore()
  // A few foreground blades soften the foot of the tower.
  for(let i=0;i<23;i++){
    const x=593+68*rand(i+.5),y=299+rand(i+.16)*3
    if(x>637&&x<656)continue
    paint(c,'M'+x+' '+y+'l-1 -4 2 3 2 -2 -1 3Z',i%2?'#59642b':'#999331')
  }
  c.restore()
}
