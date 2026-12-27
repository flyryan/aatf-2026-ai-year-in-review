import {type C,type Point,TAU,ease,mix,oval,paint,sheet,spot,tint} from '../overture/paint.ts'
import {cliff,lane,widthAt} from '../january/lens.ts'
import {front,mill} from '../january/mill.ts'
import {mod,rand} from '../stage/math.ts'
import {finish} from '../overture/steps.ts'
import {whole} from '../stage/whole.ts'

// A locked camera on January's coast. The mill, trail, fence posts and the
// snow they collect are all registered to the same ground plane.
const w=1000,h=700,f=922,hy=478,centre=636,height=2.61
const size=(z:number)=>f/z
const p=(x:number,y:number,z:number):Point=>[centre+x*size(z),hy+(height-y)*size(z)]
export const view={w,h,x:0,y:height,z:0,f,hy,front:centre,small:0,p,size,drift:0}
const ground=(x:number,z:number)=>p(x,0,z)
const pathX=(z:number)=>lane(z)-.53*ease(21,26,z)
const posts=Array.from({length:12},(_,i)=>26.64-1.65*i)
const postX=(z:number,s:number)=>pathX(z)+s*(1.33+.03*Math.sin(z*42+s))
const coastline=new Path2D('M324 534 Q346 517 455 505 Q542 495 634 509 Q711 516 759 497 Q824 478 903 487 Q963 497 1002 489 V704 H228 L251 674 L249 663 Q269 649 278 609 L292 598 L292 587 L302 578 Q306 551 324 534Z')
const cliffside=new Path2D('M323 535 Q282 546 273 566 L249 589 L227 626 L217 646 L191 668 L175 705 H379 L384 532 Z')
const walk=new Path2D()
for(const side of [-1,1])for(let i=0;i<=165;i++){
  const q=i/165,z=side===-1?27-17*q:10+17*q
  walk.lineTo(...ground(pathX(z)+side*(widthAt(z)+.065*rand(i+side*.6)),z))
}
walk.closePath()

function* landscape(grass:HTMLImageElement,snow:boolean){
  const c=sheet(w,h-456)
  c.translate(0,-456)
  // The cliff's own edge stayed behind as a line in the sea.
  whole(c)
  const rock=snow?tint(c,237,548,282,673,'#677b8e','#475674','#243d54'):tint(c,237,548,282,673,'#b99163','#816042','#496073')
  paint(c,cliffside,rock,2,'#4a3838')
  c.save();c.clip(cliffside)
  paint(c,'M323 534 L289 563 L267 604 L276 596 L265 628 L247 633 L211 699 L285 700 L358 568Z',snow?'#48617b':'#c49b6c')
  paint(c,'M321 538 L287 593 L290 571 L277 588 L295 550Z M258 592 L240 625 L240 617 L221 636 L244 593Z M238 658 L205 700 L229 652Z',
    snow?'#c3dbef':'#f4cea5')
  for(let j=0;j<18;j++){
    const z=42-j*1.85
    const [x,y]=ground(cliff(z)-.42,z)
    const d=size(z)
    paint(c,'M'+x+' '+y+'l'+(-d*.57)+' '+(d*.88)+'l'+(d*.23)+' '+(-d*.76)+'Z',j%3?'#18273663':'#ffebce69')
  }
  c.restore()
  paint(c,coastline,snow?'#c2d6df':'#7d853f',2,snow?'#425d73':'#4b5437')
  c.save();c.clip(coastline)
  // Match the meadow's perspective by sampling its plan view at the
  // depth of each surface strip. The winter surface keeps the same relief.
  if(!snow){
    for(let y=497;y<704;y+=2){
      if(y%8===1)yield
      const z=f*height/(y-hy)
      const k=size(z)*10
      const sy=mod(z,10)*.097*grass.height
      for(let x=centre-2*k;x<w;x+=k){
        c.drawImage(grass,0,sy,grass.width,Math.max(2,grass.height/k*2),x,y,k+.5,2.3)
      }
    }
  }
  c.fillStyle=snow?tint(c,0,486,35,700,'#829caf','#e3eff1','#a5bfd3','#ecf7f9','#c7dcea'):
    tint(c,0,484,0,700,'#737e42','#abb34ba1','#dec45b33','#df9a2338')
  c.fillRect(0,470,w,h-464)
  paint(c,'M298 540 Q475 486 621 511 Q520 493 520 515 Q492 508 439 526Z M688 513 Q747 512 810 489 Q866 470 959 495 Q866 482 829 509 Q818 502 776 512Z',
    snow?'#ecfaffae':'#dec45b9b')
  if(snow)paint(c,coastline,null,9,'#e8f7ff')
  for(let j=0;j<1200;j++){
    if(j%300===0)yield
    const x=rand(j+.21)*810+245,y=rand(j+99.2)*215+490
    const k=(y-435)*.018
    const col=snow?(j%3?'#48688929':'#ffffff6b'):(j%3?'#7b5a1b47':'#ffef9a8d')
    oval(c,x,y,(1+rand(j+53)*5)*k,k*(.065+rand(j+.17)*.346),col,-.16)
  }
  yield
  if(snow){
    for(let j=0;j<18;j++){
      const x=rand(j+46)*720+261,y=510+rand(j+.47)*210,d=(y-454)*.12
      c.save();c.translate(x,y);c.scale(d,d)
      paint(c,'M-8 0 Q-5 -1 0 -1 Q4 -1.2 8 -1.8 Q6 -.4 0 .1 C-4 .5 -6 -.1 -8 0Z',
        tint(c,0,-1.9,0,.4,'#7596ad66','#9dbece4c','#eff8fa62','#ffffff92'))
      c.restore()
    }
  }
  paint(c,walk,snow?tint(c,0,558,0,700,'#95adbe','#c1d5db','#93aebf','#b0c8d5'):
    tint(c,0,558,0,700,'#c48c59','#ffedc3','#eec791','#eaccab'),snow?4:2,snow?'#eff8ff':'#9e763f')
  for(let j=0;j<650;j++){
    if(j%325===0)yield
    const z=10+17*rand(j+10.2),s=j%2?-1:1
    const [x,y]=ground(pathX(z)+s*widthAt(z)*rand(j+1.32),z)
    oval(c,x,y,(.01+.068*rand(j+.53))*size(z),.01*size(z),
      snow?(j%3?'#56738e42':'#ffffffaf'):(j%3?'#b280545f':'#fffdec92'),-.08)
  }
  for(const z of posts)for(const side of [-1,1]){
    const [x,y]=ground(postX(z,side),z)
    const k=size(z)
    oval(c,x+k*.32,y+k*.085,.45*k,.05*k,snow?'#48749582':'#6e42277d',.24)
  }
  spot(c,centre+15,562,151,24,snow?'#396382c0':'#422715c2','#19243f00')
  c.restore()
  return c.canvas
}

export function barrier(c:C,frost:number){
  for(const side of [-1,1]){
    let last:Point|undefined
    for(const z of posts){
      const k=size(z),x=postX(z,side),top=.78+.05*Math.sin(z*17)
      const [a,b]=ground(x,z)
      const [u,v]=p(x,.59,z)
      if(last){
        const rope=new Path2D()
        rope.moveTo(...last);rope.quadraticCurveTo((last[0]+u)*.5,(last[1]+v)*.5+.163*k,u,v)
        paint(c,rope,null,.053*k,'#302629')
        c.save();c.globalAlpha*=frost;c.translate(0,-.032*k)
        paint(c,rope,null,.025*k,'#ddebf6');c.restore()
      }
      c.save();c.translate(a,b);c.scale(k,k);c.rotate(.064*Math.sin(z*39)+side*.026)
      c.fillStyle=tint(c,-.06,0,.06,0,'#c39160','#956444','#3b2323')
      c.strokeStyle='#332435';c.lineWidth=.016
      c.fillRect(-.06,-top,.12,top);c.strokeRect(-.06,-top,.12,top)
      oval(c,0,-top,.063,.021,'#f4d393',0,.012,'#493223')
      c.fillStyle='#352228';c.fillRect(-.065,-.6,.13,.028)
      c.globalAlpha*=frost
      oval(c,.005,-top-.026*frost,.08,.057*frost,'#f5fbff',0,.01,'#97b5c9')
      oval(c,0,-.015,.19,.06*frost,'#e8f6ff')
      c.restore()
      last=[u,v]
    }
  }
}

function* poppies(){
  const c=sheet(w,202)
  c.translate(0,-498)
  for(let i=0;i<1840;i++){
    if(i%92===0)yield
    const z=40-i/55+4*rand(i+.31),x=cliff(z)+rand(i+.381)*21
    if(Math.abs(x-pathX(z))<widthAt(z)*.993||z>26.4&&Math.abs(x)<3.5)continue
    const [u,v]=ground(x,z)
    if(u<292-(v-578)*.45||u>w+30||v>738)continue
    const d=(.19+rand(i+9.1)*.408)*size(z)
    c.save();c.translate(u,v);c.scale(d,d)
    paint(c,'M0 0Q-.16 -.44 -.52 -.64 Q-.21 -.51 -.09 -.32 Q-.11 -.67 -.15 -.86 Q.05 -.63 .03 -.31 Q.21 -.57 .45 -.57 Q.24 -.36 .12 .03Z',
      ['#939334','#cfa33e','#605c21','#d7c248','#6a702b'][i%5],.024,'#655023')
    if(i%8===0||x-cliff(z)<.7&&i%3===0){
      paint(c,'M0 0 Q.18 -.61 .15 -.9',null,.044,'#343d19')
      paint(c,'M.14 -.74 Q-.14 -.83 -.05 -1.1 Q0 -1.15 .12 -1.1 Q.32 -1.19 .37 -1.03 Q.39 -.88 .14 -.74Z',
        tint(c,0,-1.13,0,-.74,'#ffdf78','#f87827','#a52818'),.031,'#803115')
    }
    c.restore()
  }
  return c.canvas
}

// A fixed height field allows drifts to spread through the grass and up the
// trail. Sampling the same field on every seek keeps the snow reversible.
function* deposits(width:number,height:number){
  const grain=Float32Array.from({length:16384},(_,i)=>rand(2.15*i))
  function sample(x:number,y:number){
    const a=Math.floor(x),b=Math.floor(y)
    const at=(i:number,j:number)=>grain[((a+i)&127)+128*((b+j)&127)]
    const u=ease(a,a+1,x),v=ease(b,b+1,y)
    return mix(mix(at(0,0),at(1,0),u),mix(at(0,1),at(1,1),u),v)
  }
  const depth=new Float32Array(width*height)
  for(let i=0;i<depth.length;i++){
    const x=i%width,y=Math.floor(i/width)
    if(!x&&y%24===0)yield
    const u=x/36,v=(y+.089*x)/13
    const deposit=.08+.22*y/height+.41*sample(u,v)+.23*sample(4*u,3*v)+.12*sample(11*u,11*v)+.09*grain[i&16383]
    depth[i]=.14+.84*ease(.315,.91,deposit)
  }
  return depth
}
function accumulation(depth:Float32Array){
  const mask=sheet(w/2,122),surface=sheet(w,244)
  const alpha=mask.createImageData(mask.canvas.width,mask.canvas.height)
  return (c:C,snow:HTMLCanvasElement,amount:number)=>{
    if(amount<=0)return
    if(amount>=1){c.drawImage(snow,0,456);return}
    const level=amount*1.08+.03
    for(let i=0;i<depth.length;i++)alpha.data[i*4+3]=255*ease(-.11,.104,level-depth[i])
    mask.putImageData(alpha,0,0)
    surface.globalCompositeOperation='copy'
    surface.drawImage(snow,0,0)
    surface.globalCompositeOperation='destination-in'
    surface.drawImage(mask.canvas,0,0,w,244)
    c.drawImage(surface.canvas,0,456)
  }
}

function moon(){
  const c=sheet(490,430)
  spot(c,241,207,239,226,'#fffdeea8','#b8ebf358','#daf3ff00')
  spot(c,241,207,107,107,'#fffac7ee','#fffbe099','#efffff00')
  const sphere=oval(c,241,207,58,58,tint(c,208,142,279,269,'#e0ece6','#f9f7dc','#fff8d5'),0,3,'#fffde8')
  c.clip(sphere)
  for(let j=0;j<66;j++){
    const x=183+rand(j+52.3)*116,y=149+rand(j+.37)*116,r=rand(j+.13)**2*10+1
    oval(c,x,y,r*.91,r,j%3?'#9aabb44e':'#86979d37',-.4,.8,'#e8eee428')
  }
  paint(c,'M190 228 Q198 246 231 252 Q203 251 186 227Z M201 174 Q220 147 259 155 Q231 152 201 174Z','#fffedfa9')
  return c.canvas
}

export function sky(c:C,coast:HTMLImageElement,luna:HTMLCanvasElement,t:number,night:number){
  c.drawImage(coast,-264,hy-918*.68,1632,918)
  c.save();c.globalAlpha*=night
  c.fillStyle=tint(c,0,0,0,h,'#101e35fb','#172c46e5','#264261dd','#3c5a70bc','#1e3c59b5')
  c.fillRect(0,0,w,h)
  c.drawImage(luna,0,-14*(1-night))
  whole(c)
  for(let i=0;i<93;i++){
    const x=rand(i+.7)*w,y=rand(i+.2)*363
    if((x-241)**2+(y-207)**2<4100)continue
    const k=rand(i*13.64)*1.9
    oval(c,x,y,k,k,i%5?'#e5f6ff94':'#fff3e8d6')
  }
  c.restore()
  c.save()
  for(let i=0;i<100;i++){
    const y=hy+rand(i+44.1)*234,x=rand(i+.57)*414
    const phase=t*2.2+rand(i+11)*6.3
    c.fillStyle=i%3?'#fff6cb':'#acfffd'
    c.globalAlpha=(.15+.144*Math.cos(phase))*(1+night*.8)
    c.fillRect(x+9*Math.sin(phase),y,rand(i+4)*28,1.7)
  }
  c.restore()
}

type Flake={x:number,y:number,r:number,d:number,phase:number,drift:number}
export const flakes:Flake[]=Array.from({length:566},(_,i)=>{
  const d=rand(5.36*i+.18)**1.52
  return {x:rand(13.76*i+.11)*1170,y:rand(i+23)*788,r:.93+rand(i+.81)*1.78+d*d*5.2,
    d,phase:rand(i+133.7)*TAU,drift:42+rand(i+.13)*120}
})
function flurry(c:C,t:number,near:boolean){
  if(t<=4.5)return
  const elapsed=t-4.5
  c.save();c.lineCap='round'
  for(const g of flakes){
    if((g.d>.56)!==near)continue
    const a=elapsed*(213+g.d*193)+elapsed*(74-34*ease(2.36,4.11,elapsed))
    const y=mod(a+g.y,788)-44
    if(a<y||y>h+12||y< -12)continue
    const gust=31*Math.sin(t*2.13+g.phase)+24*Math.cos(elapsed+.005*y)
    const x=mod(g.x-elapsed*g.drift+gust*(1+g.d),1170)-85
    if(x< -18||x>w+18)continue
    const b=ease(y,y+81,a)*ease(.01,.23,elapsed)
    const r=g.r*(.87+.13*Math.sin(g.phase+t*2.42))
    c.globalAlpha=b*(.62+.36*g.d)*(.81+.17*Math.sin(3*t+g.phase))
    if(g.r>6.42)spot(c,x,y,r*1.58,r*1.58,'#ffffeee1','#e3faf5a6','#e8ffff00')
    else oval(c,x,y,r*.92,r*1.29,'#f8ffff',.32+.064*Math.sin(g.phase+2*t))
  }
  c.restore()
}

// Clip the snow on the eaves to the space behind the moving sails. These
// strips use the same incidence and spar spacing as January's front face.
function sailMask(c:C,theta:number){
  c.save()
  c.globalCompositeOperation='destination-out'
  const mask=new Path2D()
  for(let j=0;j<4;j++){
    const a=theta+j*Math.PI*.5,u=Math.cos(a),r=Math.sin(a)
    const point=(d:number,q:number)=>p(d*u-q*r,8.87+d*r+q*u,27.07-q*.19)
    function strip(x:number,y:number,b:number,d:number){
      mask.moveTo(...point(x,y));mask.lineTo(...point(b,y))
      mask.lineTo(...point(b,d));mask.lineTo(...point(x,d));mask.closePath()
    }
    strip(.01,-.127,6.49,.117)
    strip(.7,-.33,6.33,-.12)
    for(let i=0;i<13;i++)strip(.98+.455*i,-.02,1.059+.455*i,1.11)
    strip(.895,.532,6.561,.604);strip(.92,1.009,6.56,1.11)
  }
  paint(c,mask,'#000',1.28,'#000')
  oval(c,...p(0,8.87,26.95),14,14,'#000')
  c.restore()
}

export function settled(c:C,depth:number,night:number,theta:number){
  c.clearRect(508,175,256,402)
  c.save();c.globalAlpha=night
  for(const y of [3.16,5.68]){
    const k=size(30-3.06+.094*y)
    const top=p(0,y,30-3.06+.094*y)[1]
    spot(c,centre,top-.42*k,56,56,'#ffbd45ab','#ffac373e','#ffce5200')
    c.save();c.translate(centre,top)
    paint(c,'M-8 -2V-23 Q0 -31 8 -23 V-2Z',tint(c,0,-28,0,0,'#fa9743','#ffdd71','#ffface'))
    paint(c,'M0 -24V-1 M-7 -15H7',null,2.7,'#854526')
    c.restore()
  }
  c.restore()
  if(depth>.001){
    c.save();c.globalAlpha=ease(.01,.65,depth)
    c.translate(centre,313+7*(1-depth))
    paint(c,'M-85 4 Q-77 -17 -55 -25 Q-47 -39 -31 -47 L-14 -69 Q-6 -77 0 -75 Q13 -75 26 -58 Q45 -48 51 -34 Q64 -30 71 -17 Q82 -11 86 4 Q72 -5 64 -4 Q59 -11 46 -12 Q27 -24 20 -20 Q7 -25 -4 -31 Q-21 -20 -32 -23 Q-40 -15 -61 -14 Q-65 -5 -85 4Z',
      tint(c,-72,-55,63,7,'#f6ffff','#d8e7ea','#9ebdd0','#6284a8'),1.6,'#48627a')
    paint(c,'M-82 -2 Q-54 -29 -25 -28 Q-15 -39 4 -39 Q21 -36 25 -24 Q14 -28 0 -30 Q-18 -17 -36 -18 Q-62 -7 -82 -2Z','#f2fbffcf')
    paint(c,'M-85 8Q-77 -5 -55 -7 Q-24 -16 -6 -12 Q6 -16 22 -13 Q50 -14 78 -1 Q84 2 85 8 Q70 4 59 6 L56 16 L53 5 Q38 1 22 0 Q15 4 2 2 L-3 6 L-9 1 Q-27 -1 -56 4 L-62 11 L-65 4Z',
      tint(c,-47,-10,-45,9,'#ffffff','#e2f1fb','#87a2bc'),1.4,'#59728a')
    c.restore()
    c.save();c.globalAlpha=depth
    for(const [y,b] of [[462,13],[377,12],[568,27]]){
      c.save();c.translate(centre,y);c.scale(b/55,depth*(y<500?.53:.85))
      paint(c,'M-55 -2Q-30 -12 -12 -6 Q8 -12 39 -8 Q52 -8 55 -3 Q24 3 3 1 L-5 6 L-9 1 Q-36 4 -55 -2Z',tint(c,0,-11,0,5,'#fff','#dcedf7','#b4cddd'),1.4,'#6987a0')
      c.restore()
    }
    paint(c,'M605 511 Q616 488 633 490 Q651 486 667 511 Q634 497 605 511Z','#f5fbff',1.4,'#6989a2')
    paint(c,'M530 560 Q547 545 571 550 Q599 549 610 563 Q591 569 534 567 M655 566 Q670 545 696 550 Q732 546 752 564 Q689 573 655 566Z',
      tint(c,0,549,0,569,'#f2fffe','#dbe9f1','#92b0c8'))
    c.restore()
  }
  sailMask(c,theta)
}

export type Scenery={coast:HTMLImageElement,plaster:HTMLImageElement,meadow:HTMLImageElement}
// The parts that stand still. They take longer than a frame, so the film
// draws them ahead a piece at a time.
export function* still(art:Scenery){
  const flowers=yield* poppies()
  const day=yield* landscape(art.meadow,false)
  const drifts=yield* landscape(art.meadow,true)
  yield
  const disc=moon()
  yield
  return {flowers,day,drifts,moon:disc,blanket:accumulation(yield* deposits(w/2,122))}
}
type Still=ReturnType<typeof still> extends Generator<void,infer T>?T:never
export class Postcard{
  private c=sheet(w,h)
  private tower=sheet(528,582)
  private roof=sheet(256,402)
  private art:Scenery
  private set:Still
  constructor(art:Scenery,set=finish(still(art))){
    this.art=art;this.set=set
    this.tower.translate(264-centre,0)
    this.roof.translate(-508,-175)
  }
  frame(t:number){
    const {c,tower,roof,art,set}=this
    const night=ease(4.5,6.95,t)
    const depth=ease(5.34,7.99,t)
    const angle=-.81-t*.763-.23*ease(4.66,6.64,t)
    sky(c,art.coast,set.moon,t,night)
    if(depth<1){
      c.drawImage(set.day,0,456)
      c.save();c.globalAlpha=1-ease(.29,.83,depth);c.drawImage(set.flowers,0,498);c.restore()
    }
    set.blanket(c,set.drifts,depth)
    whole(c)
    barrier(c,depth)
    flurry(c,t,false)
    tower.clearRect(centre-264,0,528,582)
    mill(tower,view,art.plaster,angle,front)
    if(night>0){
      tower.save()
      tower.globalCompositeOperation='source-atop';tower.globalAlpha=night
      tower.fillStyle=tint(tower,centre-137,310,centre+105,360,'#82bde124','#19345277','#182e4f9d')
      tower.fillRect(centre-264,0,528,582);tower.restore()
      settled(roof,depth,night,angle)
      tower.drawImage(roof.canvas,508,175)
    }
    c.drawImage(tower.canvas,centre-264,0)
    whole(c)
    flurry(c,t,true)
    return c.canvas
  }
}
