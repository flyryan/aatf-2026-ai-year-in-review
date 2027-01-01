import {type C,ease,mix,oval,paint,pulse,sheet,spot,tint,within} from '../overture/paint.ts'
import {alpha,edge,rand,source,sky} from '../september/stage.ts'
import {enter,polygon} from './studio.ts'
import {type Art} from './art.ts'
import {type Camera,type Mark,bays,eaves,level,radius,opening,crown,step,point,glass} from './cupola.ts'
import {iris} from './iris.ts'
import {moon} from './moon.ts'
import {desk,desks,lamplight,lay,morning} from './desks.ts'
import {emptied} from '../overture/kept.ts'

// One family of brass spandrels and three sets of books, sampled from the
// same painted bindings we'll meet close-up in the second half of October.
const brass=['#1b1217','#805029','#dba86b','#885131','#392230','#27171a']
const dark='#170f18'
function shelves(pic:HTMLImageElement,variant:number,k=1){
  const c=sheet(216*k,388*k)
  c.scale(k,k)
  const im=source(pic),s=im.width/1000
  c.fillStyle=tint(c,0,0,20,388,'#1e191c','#462733','#784426','#2c1520')
  c.fillRect(0,0,216,388)
  c.save()
  const arch='M17 373V117A91 91 0 0 1 199 117V373Z'
  c.clip(new Path2D(arch))
  for(let row=0;row<5;row++){
    const x=rand(3*variant+21*row)*488
    const y=[0,153,379,601][(variant+row)%4]
    c.drawImage(im,x*s,y*s,498*s,Math.min(221,750-y)*s,15,20+row*74,186,74)
  }
  c.fillStyle=tint(c,0,0,0,390,'#170d1de8','#0d141c33','#180a1328','#160a16ba')
  c.fillRect(0,0,216,389)
  c.fillStyle=tint(c,18,0,198,0,'#21111ddd','#29191f17','#13081700','#29191f17','#140718db')
  c.fillRect(0,0,216,389)
  c.restore()
  paint(c,arch,null,9,dark)
  paint(c,arch,null,4.2,tint(c,10,0,197,62,...brass))
  paint(c,'M9 113A99 99 0 0 1 207 113',null,4,'#714831')
  for(const side of [0,1]){
    c.save()
    if(side){c.translate(216,0);c.scale(-1,1)}
    paint(c,'M0 110V21H60Q13 44 0 110Z','#4f3126',2,dark)
    paint(c,'M0 83V30H34Q14 41 0 83Z','#211521',1.8,'#9b683a')
    oval(c,7,37,5.2,5.2,'#985e33',0,2,dark)
    c.fillStyle=tint(c,-14,0,13,0,...brass)
    c.fillRect(0,116,11,258)
    paint(c,'M0 108H18L15 118H9L10 129H0Z',tint(c,-15,0,14,0,...brass),2,dark)
    paint(c,'M0 364H16L10 342H0Z',tint(c,-21,0,14,0,...brass),2,dark)
    c.restore()
  }
  for(const [y,h] of [[0,17],[361,27]]){
    c.fillStyle=tint(c,0,y,0,y+h,...brass)
    c.fillRect(0,y,216,h)
  }
  paint(c,'M92 15H124L116 36H100Z',tint(c,97,0,123,0,...brass),2.1,dark)
  return c.canvas
}

function rail(k=1){
  const c=sheet(216*k,138*k)
  c.scale(k,k)
  const metal=(x:number)=>tint(c,x-8,0,x+8,0,...brass)
  for(let i=0;i<=6;i++){
    c.save();c.translate(36*i,0)
    paint(c,'M-6 101V93Q-1 90 -2 72Q-11 64 -6 44Q-3 36 -6 16H6Q3 36 6 44Q11 64 2 72Q1 90 6 93V101Z',metal(0),2,dark)
    c.restore()
  }
  for(const [y,h] of [[3,14],[96,32],[127,11]]){
    c.fillStyle=tint(c,0,y,0,y+h,...brass)
    c.fillRect(0,y,216,h)
  }
  return c.canvas
}
const blue='#081528'
let texture=new WeakMap<HTMLImageElement,{volumes:HTMLCanvasElement[],rail:HTMLCanvasElement}>()
function bind(pic:HTMLImageElement){
  let entry=texture.get(pic)
  if(!entry){
    entry={volumes:[0,1,2].map(i=>shelves(pic,i)),rail:rail()}
    texture.set(pic,entry)
  }
  return entry
}
// The same brass and bindings twice as fine, and finer still for the moment the camera is right beside
// them: three sets of books and, last, the rail.
let close=new WeakMap<HTMLImageElement,Record<'small'|'middle'|'fine',HTMLCanvasElement[]>>()
emptied(()=>{texture=new WeakMap();close=new WeakMap()},'october')
export function prepareGallery(pic:HTMLImageElement){
  let entry=close.get(pic)
  if(!entry){
    const own=bind(pic),all=(k:number,rails=k)=>[...[0,1,2].map(i=>shelves(pic,i,k)),rail(rails)]
    entry={small:[...own.volumes,own.rail],middle:all(2),fine:all(4,5)}
    for(const im of entry.middle)halves(im)
    close.set(pic,entry)
  }
  return entry
}

function outside(cam:Camera,a:Mark,b:Mark,d:Mark,e:Mark){
  const {w,h}=cam
  return a.depth<=0&&b.depth<=0&&d.depth<=0&&e.depth<=0||
    a.x<0&&b.x<0&&d.x<0&&e.x<0||a.y<0&&b.y<0&&d.y<0&&e.y<0||
    a.x>w&&b.x>w&&d.x>w&&e.x>w||a.y>h&&b.y>h&&d.y>h&&e.y>h
}

// Under a slanted clip a picture costs Safari twenty times as much. Cut the
// small paintings, which come by the hundred, along their diagonal once. The
// first half runs four pixels past it, so the second covers the joint.
const cuts=new WeakMap<HTMLCanvasElement,HTMLCanvasElement[]>()
export function halves(im:HTMLCanvasElement){
  let pair=cuts.get(im)
  if(!pair){
    const {width:w,height:h}=im,past=4*Math.hypot(w,h)
    pair=[past,0].map((spare,second)=>{
      const c=sheet(w,h)
      c.drawImage(im,0,0)
      c.globalCompositeOperation='destination-in'
      c.beginPath()
      if(second){c.moveTo(w,0);c.lineTo(w,h);c.lineTo(0,h)}
      else{c.moveTo(0,0);c.lineTo(w+spare/h,0);c.lineTo(0,h+spare/w)}
      c.fill()
      return c.canvas
    })
    cuts.set(im,pair)
  }
  return pair
}

// The rail in the dark. As a second layer over the first, the night lay there twice wherever two
// pieces overlap, and a dark scar ran across every rail.
const nights=new WeakMap<HTMLCanvasElement,{c:C,dim:number}>()
function night(im:HTMLCanvasElement,dim:number){
  if(!dim)return im
  let own=nights.get(im)
  if(!own)nights.set(im,own={c:sheet(im.width,im.height),dim:0})
  const {c}=own
  if(own.dim!==dim){
    own.dim=dim
    c.globalCompositeOperation='copy';c.globalAlpha=1;c.drawImage(im,0,0)
    c.globalCompositeOperation='source-atop';c.globalAlpha=dim;c.fillStyle=blue;c.fillRect(0,0,im.width,im.height)
  }
  return c.canvas
}

// Texture one panel. Its left and right sides are projected separately,
// including the inner gallery, so the rail moves past the books in depth.
export function panel(c:C,im:HTMLCanvasElement,a:Mark,b:Mark,d:Mark,e:Mark,
  crop?:[number,number,number,number]){
  const cut=!crop&&im.width*im.height<1e5?halves(im):undefined
  function half(p:Mark,q:Mark,r:Mark,flipped=false){
    const ux=q.x-p.x,uy=q.y-p.y,vx=r.x-p.x,vy=r.y-p.y
    const area=ux*vy-vx*uy
    if(area<.8)return
    c.save()
    c.transform(ux,uy,vx,vy,p.x,p.y)
    const px=.38/Math.hypot(ux,uy),py=.38/Math.hypot(vx,vy)
    if(!cut){
      const dz=.57*Math.hypot(ux-vx,uy-vy)/area
      c.beginPath();c.moveTo(-px,-py);c.lineTo(1+dz,-py);c.lineTo(-px,1+dz);c.closePath();c.clip()
    }
    if(flipped)c.transform(-1,0,0,-1,1,1)
    if(crop){
      const [x,y,w,h]=crop
      within(c,im,x-px*w,y-py*h,w*(1+2*px),h*(1+2*py),-px,-py,1+2*px,1+2*py)
    }else c.drawImage(cut?.[+flipped]??im,-px,-py,1+2*px,1+2*py)
    c.restore()
  }
  half(a,b,e)
  half(d,e,b,true)
}

// Where a panel between two posts of a ring lies, `u` across and `v` down. Ten metres ahead of us and
// more it is flat and in two halves, as `panel` lays it. Within seven it stands in the room as the
// builders made it, straight from post to post. In between each post has its own share of that, so
// two panels always meet, and none of them jumps.
export function hung(cam:Camera,t:number,i:number,r:number,top:number,bottom:number){
  const shell=(i:number,y:number)=>cam.ring((i-.5)*step,r,y)
  const A=shell(i,top),B=shell(i+1,top),D=shell(i+1,bottom),E=shell(i,bottom)
  // Until `morning` all of them are flat, also near ones.
  const share=(i:number)=>ease(morning,morning+2,t)*(1-ease(7,10,cam.r+r*Math.cos((i-.5)*step+cam.axis)))
  const left=share(i),right=share(i+1),turned=left+right
  const at=(second:number)=>{
    const [o,p,q]=second?[D,E,B]:[A,B,E]
    return (u:number,v:number):Mark=>{
      const a=second?1-u:u,b=second?1-v:v
      const x=o.x+(p.x-o.x)*a+(q.x-o.x)*b,y=o.y+(p.y-o.y)*a+(q.y-o.y)*b
      if(!turned)return {x,y,depth:o.depth}
      const height=top+(bottom-top)*v,l=shell(i,height),m=shell(i+1,height)
      const k=u*m.depth/(l.depth+u*(m.depth-l.depth)||1),s=mix(left,right,u)
      return {x:mix(x,l.x+(m.x-l.x)*k,s),y:mix(y,l.y+(m.y-l.y)*k,s),depth:l.depth+(m.depth-l.depth)*u}
    }
  }
  return {A,B,D,E,turned,at}
}

// The light of the shock on the books of one panel.
function shine(c:C,cam:Camera,a:number,y:number,k:number){
  const p=cam.ring(a,radius-.11,y-1.7),s=cam.f/p.depth
  if(k>.005&&p.depth>.6)alpha(c,k,()=>{
    c.globalCompositeOperation='screen'
    spot(c,p.x,p.y,s*1.8,s*2.14,'#ffdf87','#f7aa43ca','#fe6e0600')
  })
}

// With people at work in the galleries: every storey from the far one to the
// near one, each with its floor, its desks and then the rail in front.
const steps=desks.map(d=>({d,n:Math.min(d.bay,bays-d.bay)})).sort((a,b)=>b.n-a.n)
function galleries(c:C,cam:Camera,art:Art,t:number){
  const {small,middle,fine}=prepareGallery(art.shelf)
  const shell=(i:number,r:number,y:number)=>cam.ring((i-.5)*step,r,y)
  const face=(i:number,r:number,top:number,bottom:number,n:number,dim=0)=>{
    const {A,B,D,E,turned,at}=hung(cam,t,i,r,top,bottom)
    if(outside(cam,A,B,D,E))return false
    const ends=[Math.min(A.depth,B.depth),Math.min(D.depth,E.depth)],wide=Math.max(Math.abs(B.x-A.x),Math.abs(D.x-E.x))
    // Leave out what stands behind the lens.
    const from=ends[0]>.42?0:(.42-ends[0])/(ends[1]-ends[0])
    if(ends[1]<.42)return false
    const bent=Math.abs(Math.log(A.depth>.3&&B.depth>.3?A.depth/B.depth:D.depth/E.depth))>.02
    // Each painting up to its own width, so nobody sees one take over from the other.
    const whole=turned===2,im=(wide<216?small:wide<432||!whole?middle:fine)[n]
    // A little past every edge, or a dark line stays open between two panels.
    const past=turned?1:.38,px=past/Math.max(20,wide),py=past/Math.max(20,Math.hypot(E.x-A.x,E.y-A.y),Math.hypot(D.x-B.x,D.y-B.y))
    // While it turns, no strip is more than about a dot wider than the one above, or the posts look
    // notched. The corner that a half leaves bare is not laid: the first runs a little past the diagonal.
    const cols=turned&&bent?3:1,rows=turned&&!whole?Math.ceil(wide*Math.abs(Math.log(ends[0]/ends[1]))/cols/1.1):1
    for(const [second,part] of (whole?[im]:halves(im)).entries()){
      const place=at(second),empty=(u:number,v:number,U:number,V:number)=>!whole&&(second?U+V<1:u+v>1.04)
      lay(c,night(part,dim),(u,v)=>place(u+(2*u-1)*px,v+(2*v-1)*py),rows,cols,from,turned?300:1,empty)
    }
    return true
  }
  for(let i=0;i<bays;i++)for(let j=0;j<6;j++){
    const y=eaves-level*j
    // What the shock left on the books goes out while the desks come in.
    if(face(i,radius,y,y-level,(i*5+j)%3)&&j<5)shine(c,cam,i*step,y,.187*(1-ease(morning,morning+.8,t)))
  }
  const inner=radius-1.17,floors=Array.from({length:6},(_,j)=>eaves-level*j-.05)
  const order=[...floors.keys()].sort((a,b)=>Math.abs(floors[b]-cam.altitude)-Math.abs(floors[a]-cam.altitude))
  const dim=shadow(t)
  function storey(j:number,dim:number){
    const y=floors[j],floor=y>cam.altitude?y-.27:y
    for(let i=0;i<bays;i++){
      const ends=[shell(i,radius,floor),shell(i+1,radius,floor),shell(i+1,inner,floor),shell(i,inner,floor)] as const
      if(outside(cam,...ends)||Math.min(...ends.map(p=>p.depth))<.3)continue
      const shape=ends.map(point)
      polygon(c,shape,floor<cam.altitude?'#775137':'#29191d',1.3,dark)
      if(dim)alpha(c,dim,()=>polygon(c,shape,blue))
    }
    for(const {d} of steps)if(d.story===j)desk(c,cam,d,t,art)
    for(let i=0;i<bays;i++)face(i,inner,y+1.03,y-.38,3,dim)
  }
  storey(0,0)
  roof(c,cam,t)
  // Dim the books and the roof first. The lamps shine into the dark.
  alpha(c,dim,()=>{c.fillStyle=blue;c.fillRect(0,0,cam.w,cam.h)})
  for(const j of order)if(j)storey(j,dim)
}
function walls(c:C,cam:Camera,art:Art,t:number){
  const {volumes,rail}=bind(art.shelf)
  const shell=(i:number,r:number,y:number)=>cam.ring((i-.5)*step,r,y)
  for(let i=0;i<bays;i++){
    const a=(i<=bays/2?i:i-bays)*step
    for(let j=0;j<6;j++){
      const y=eaves-level*j
      const A=shell(i,radius,y),B=shell(i+1,radius,y)
      const D=shell(i+1,radius,y-level),E=shell(i,radius,y-level)
      if(outside(cam,A,B,D,E))continue
      panel(c,volumes[(i*5+j)%3],A,B,D,E)
      const lit=t-30.81-.431*Math.abs(a+.231)-.095*(eaves-y)
      if(j<5)shine(c,cam,a,y,.74*pulse(lit,.15,.23)+.187*ease(0,.46,lit))
    }
  }

  const inner=radius-1.17
  for(let i=0;i<bays;i++){
    for(let j=0;j<6;j++){
      const y=eaves-level*j-.05
      const A=shell(i,inner,y+1.03),B=shell(i+1,inner,y+1.03)
      const D=shell(i+1,inner,y-.38),E=shell(i,inner,y-.38)
      if(outside(cam,A,B,D,E))continue
      const floor=y>cam.altitude?y-.27:y
      polygon(c,[shell(i,radius,floor),shell(i+1,radius,floor),shell(i+1,inner,floor),shell(i,inner,floor)].map(point),floor<cam.altitude?'#775137':'#29191d',1.3,dark)
      panel(c,rail,A,B,D,E)
    }
  }
}
function roof(c:C,cam:Camera,t:number){
  const ray=(i:number,v:number)=>{
    const r=opening+(radius-opening)*Math.sin(v*Math.PI*.5)
    return cam.ring((i-.5)*step,r,eaves+(crown-eaves)*Math.cos(v*Math.PI*.5))
  }
  const metal=tint(c,0,0,cam.w,cam.h,'#352331','#cca265','#966138','#4f2a21')
  for(let i=0;i<bays;i++){
    for(let j=0;j<4;j++){
      const a=ray(i,j/4),b=ray(i+1,j/4),d=ray(i+1,(j+1)/4),e=ray(i,(j+1)/4)
      if(outside(cam,a,b,d,e))continue
      polygon(c,[a,b,d,e].map(point),tint(c,a.x,a.y,e.x,e.y,'#0e2434dd','#224554ce','#122935d9'),1.3,dark)
      const k=cam.f/Math.max(1,a.depth)
      const rib=(p:Mark,q:Mark,k:number)=>{
        edge(c,point(p),point(q),k*.143,dark)
        edge(c,point(p),point(q),k*.097,metal)
      }
      const light=(p:Mark,k:number,i:number)=>{
        if(k<=0||k>=cam.k*.5)return
        const v=point(p),lamp=pulse(t,26.61+.041*Math.min(i,bays-i),.49)+pulse(t,30.87,.41)
        oval(c,...v,.049*k,.049*k,'#ffe7a6',0,.052*k,metal)
        alpha(c,.16+.82*lamp,()=>spot(c,...v,.96*k,.96*k,'#eee7ae','#f8963f63','#ff8f1100'))
      }
      const lit=j===0||j===3
      rib(a,e,k)
      edge(c,point(a),point(b),k*.056,metal)
      if(lit&&i)light(j===0?a:e,k,i)
      // The last pane lies over the first rib. Close the ring with that rib
      // and its lamps once more, or they'd be cut in half.
      if(i===bays-1){
        const k=cam.f/Math.max(1,b.depth)
        rib(b,d,k)
        if(lit)light(j===0?b:d,k,0)
      }
    }
  }
}
// In a tilted view the centre of the ellipse is not the projection of
// the centre of the glass. Project its extrema so there's never a gap
// between the brass lip and the stars, even at the start of the tilt.
function skylight(c:C,cam:Camera,a:Art,t:number){
  const {axis,bank,ring,f}=cam
  const back=ring(-axis,opening,crown),front=ring(Math.PI-axis,opening,crown)
  if(back.depth<=0||front.depth<=0)return
  const sx=f*opening/Math.sqrt(back.depth*front.depth)/glass.rx
  const sy=Math.hypot(front.x-back.x,front.y-back.y)/(2*glass.ry)
  c.save()
  c.translate((front.x+back.x)/2,(front.y+back.y)/2);c.rotate(bank)
  c.scale(sx,sy);c.translate(-glass.x,-glass.y)
  enter(c,{w:1000,h:750,width:1000,left:0,top:0},a.vault)
  moon(c,a,t)
  c.restore()
  c.restore()
}

export function stacks(c:C,cam:Camera,t:number,a:Art){
  const {w,h}=cam
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  skylight(c,cam,a,t)
  iris(c,cam,t)
  const working=t>=morning
  alpha(c,1-ease(76.14,77.94,t),()=>{
    if(working)galleries(c,cam,a,t)
    else{
      walls(c,cam,a,t)
      roof(c,cam,t)
    }
  })
  if(!working)alpha(c,shadow(t),()=>{
    c.fillStyle=blue;c.fillRect(0,0,w,h)
  })
  if(working)alpha(c,1-ease(76.14,77.94,t),()=>lamplight(c,cam,t))
}
// Without the lamps the whole room sinks back into the night.
const shadow=(t:number)=>(.093+.413*ease(26,31,t)+.134*ease(35.49,38.99,t)-.107*ease(46,55,t))*(1-ease(71.41,76.74,t))+
  .17*ease(67.4,69.4,t)*(1-ease(71.2,73.2,t))
