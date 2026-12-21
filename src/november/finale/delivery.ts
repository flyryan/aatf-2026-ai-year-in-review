import {type C,type Art,rect,tint,pen,paint,oval,line,cover,
  TAU,foley,track,focus,spot,dissolve,ease,mix,sat} from './stage.ts'

const edge='#552c1e',tomato='#aa3623'
// One open carton faces the viewer. The other eight stack
// individually behind it, four on each side of the serving space.
export const carton={half:184,height:61}
export function landing(i:number,t:number){
  const dt=t-foley.pizzas[i]
  const side=i===0?0:i%2?-1:1
  const level=i===0?0:Math.floor((i-1)/2)
  const fall=Math.max(0,-dt/.37)
  const u=sat(1-fall)
  // Continue the approach past the top of the tallest viewport. Hard
  // clipping at the start of a beat makes boxes pop into portrait shots.
  const above=Math.max(0,fall-1)
  const bounce=dt<0?0:Math.exp(-24*dt)*Math.abs(Math.sin(34*dt))
  const gap=(i?710:65)*(1-u*(.74+.26*u)+above*(.74+1.45*above))+13*bounce
  const x=side*(203+fall*fall*154)
  const y=i?-194:206
  const z=level*carton.height+gap
  const yaw=i?side*(.025*Math.cos(11.4*i)+.162*(1-u)+.045*bounce):-.045
  return {x,y,z,yaw,dt,gap,level}
}

type Pose=ReturnType<typeof landing>
type Camera=ReturnType<typeof deliveryView>
const {half:r,height:h}=carton

// Begin over the round pizza at the centre of the cup iris. Pull up and
// tilt gradually so we can see the depth of the two stacks behind it.
export function deliveryView(t:number){
  const pull=ease(323.92,324.86,t),turn=ease(323.84,327.97,t)
  const elevation=mix(1.372,.716,ease(323.74,326.07,t))
  const spin=mix(.134,-.129,turn)
  const sx=Math.sin(elevation),sz=Math.cos(elevation)
  const zoom=mix(1.685,.938,pull)+.044*ease(326.14,328.41,t)
  const centre=landing(0,t)
  const follow=1-ease(323.975,324.696,t)
  const dx=follow*centre.y*Math.sin(spin)
  const dy=follow*((centre.z+31)*sz-centre.y*Math.cos(spin)*sx)+76*ease(324.14,327.23,t)
  return {spin,sx,sz,zoom,dx,dy}
}

// Every face and shadow uses the same two axes on the tabletop and
// the same height scale. A new carton rests on the previous lid.
export function projectCarton(p:Pose,cam:Camera){
  const {spin,sx,sz}=cam
  const co=Math.cos(spin),si=Math.sin(spin)
  const x=co*p.x-si*p.y,y=(si*p.x+co*p.y)*sx-p.z*sz
  const a=p.yaw+spin
  const u=Math.cos(a),v=Math.sin(a)
  return {x,y,v,xx:u,xy:v*sx,yx:-v,yy:u*sx,sz}
}
type Axes=ReturnType<typeof projectCarton>
function flat(c:C,f:Axes,z:number){
  c.transform(f.xx,f.xy,f.yx,f.yy,0,-z*f.sz)
}

function shadow(c:C,f:Axes,p:Pose){
  const a=sat(1-p.gap/436)
  if(!a)return
  c.save()
  flat(c,f,-p.gap)
  c.translate(7+.063*p.gap,12+.15*p.gap)
  // Soft at a distance, tight to the folded lip as it lands.
  for(let i=0;i<6;i++){
    const margin=(i-1)*(2+.049*p.gap)
    rect(c,-r-margin,-r-margin,2*(r+margin),2*(r+margin),6+Math.max(0,margin),
      'rgba(40,13,6,'+(.165*a*a)+')')
  }
  c.restore()
}

function face(c:C,f:Axes,front:boolean,inside=false){
  // Local x follows the fold. Local y starts at the lid and descends to
  // the table. The near edge of the open carton hides the pizza correctly.
  const side=(f.v>0?1:-1)*(inside?-1:1)
  const sign=front?(inside?-1:1):side
  const dx=front?f.xx:f.yx,dy=front?f.xy:f.yy
  const x=sign*r*(front?f.yx:f.xx),y=sign*r*(front?f.yy:f.xy)
  if(Math.abs(dx)<.002)return
  c.save()
  c.transform(dx,dy,0,f.sz,x,y-h*f.sz)
  const fill=inside?tint(c,0,0,0,h,'#84461f','#5f331c','#371811'):
    front?tint(c,-r,0,r,0,'#cc8647','#ffda91','#db9145'):
    tint(c,0,-4,0,h,'#8c491f','#a75729','#683015')
  rect(c,-r,0,2*r,h,2,fill,2.65,edge)
  if(!inside){
    rect(c,-r,.3,2*r,7,2,'#8c4a2896')
    rect(c,-r+2,h-12,2*r-4,6,0,tomato)
    for(const s of [-1,1]){
      line(c,[s*(r-23),3],[s*(r-23),h-5],2,'#954e2c91')
      for(let i=0;i<7;i++){
        const x=s*(42+i*15)
        rect(c,x-6,13+(i%2)*14,14,14,1,'#992f1dec')
        rect(c,x-6,27-(i%2)*14,14,14,1,'#ffe4b9')
      }
    }
    paint(c,'M-27 0L-22 16Q0 23 22 16L27 0Z','#773820')
    paint(c,'M-22 0L-19 11Q0 15 19 11L22 0Z','#eeb36a',2,edge)
    line(c,[-r+3,2],[r-3,2],3,'#ffe1a0')
    line(c,[-r+3,h-3],[r-3,h-3],1.6,'#ffe2a5')
  }
  c.restore()
}

// A little one-colour pizzeria stamp, printed directly on the lid.
function stamp(c:C){
  const paper='#ffe3a5'
  oval(c,0,0,109,109,'transparent',0,4,tomato)
  oval(c,0,0,98,98,tomato)
  c.save();c.rotate(.33)
  paint(c,'M-64 -35Q-59 -46 -49 -42Q-2 -69 62 -52Q77 -49 72 -39L11 78Q4 86 -3 79Z',paper)
  paint(c,'M-70 -41Q-82 -48 -67 -60Q-1 -99 72 -66Q88 -59 78 -46Q75 -39 66 -44Q8 -69 -60 -37Q-66 -34 -70 -41Z',
    paper,5,tomato)
  for(const [x,y] of [[-25,-17],[24,-24],[4,20]])oval(c,x,y,13,13,tomato)
  c.restore()
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++)line(c,[s*121,j*16],[s*(j===0?154:139),j*16],4,tomato)
  }
}

function lid(c:C,f:Axes){
  c.save();flat(c,f,h)
  const kraft=tint(c,-184,-42,177,103,'#e4ae6c','#ffdb9e','#f4bf79','#cd8846')
  rect(c,-r,-r,2*r,2*r,3,kraft,3.45,edge)
  rect(c,-r+8,-r+8,2*r-16,2*r-16,3,null,2.5,'#ffe6ab')
  rect(c,-r+17,-r+22,2*r-34,2*r-44,6,null,2.5,tomato)
  for(const s of [-1,1]){
    for(const x of [-1,1])line(c,[x*(r-3),s*(r-37)],[x*(r-34),s*(r-2)],3,'#8b542e')
    for(let j=0;j<11;j++){
      const x=(j-5)*24
      rect(c,x-11,s*136-8,22,16,1,tomato)
    }
    rect(c,s*59-15,-113,30,9,4,'#512816')
    line(c,[s*59-12,-113],[s*59+12,-113],2.43,'#ad733f')
  }
  stamp(c)
  c.restore()
}

function openCarton(c:C,f:Axes,a:Art){
  c.save();flat(c,f,0)
  rect(c,-r,-r,2*r,2*r,2,'#8c4e29',2,edge)
  c.restore()
  face(c,f,true,true);face(c,f,false,true)
  c.save();flat(c,f,8)
  const liner=tint(c,-154,-156,126,170,'#dca162','#ffebb4','#fae6bb','#d9a25f')
  rect(c,-178,-178,356,356,4,liner,3,edge)
  c.fillStyle='#b93726ad'
  for(let y=0;y<16;y++)for(let x=y%2;x<16;x+=2){
    if((x-7.5)**2+(y-7.5)**2<=39)continue
    c.fillRect(-176+x*22,-176+y*22,22,22)
  }
  spot(c,4,11,188,185,'#17070be8','#200901ce','#240b07b2','#31100a9a','#30150900')
  c.restore()
  // The first quarter of the atlas is the basil and mozzarella pizza.
  const size=a.pizzeria.width/2
  for(const z of [13,18,23]){
    c.save();flat(c,f,z)
    oval(c,0,0,157,157,z===13?'#643217':z===18?'#ac5a20':'#ca7733')
    c.restore()
  }
  c.save();flat(c,f,28)
  c.drawImage(a.pizzeria,0,0,size,size,-182,-182,364,364)
  c.restore()
  for(const s of [-1,1])for(const d of [-1,1]){
    c.save();flat(c,f,h);c.scale(s,d)
    pen(c,[[r,r],[r-37,r],[r,r-37]],'#efbb73',2.7,edge)
    line(c,[r-31,r-2],[r-2,r-31],2.1,'#ffeab3')
    c.restore()
  }
}

function steam(c:C,t:number,f:Axes){
  const age=t-foley.pizzas[0]
  if(age<=0)return
  c.save();c.globalCompositeOperation='screen'
  const a=ease(0,.44,age)
  for(let i=0;i<3;i++){
    const phase=age*3.5+i*2.5
    const x=(i-1)*69+14*Math.sin(phase*.6)
    const y=x*f.xy-32*f.sz
    const top=y-138*a-22*Math.sin(phase*.9)
    const p=new Path2D()
    p.moveTo(x,y)
    p.bezierCurveTo(x+44*Math.sin(phase),y-56*a,x-53*Math.cos(phase),y-82*a,x+31*Math.cos(phase),top)
    const mist=tint(c,x,y,x,top,'#fff3b600','#fff0c93a','#fff7d621','#ffe7bf00')
    paint(c,p,null,14,mist);paint(c,p,null,4.5,mist)
  }
  c.restore()
}

export function board(c:C,w:number,h:number,t:number,a:Art){
  const zoom=track(t,[[323.71,1.16],[324.67,1.084,-.063],[327.81,1.023,-.002],[328.69,1.15,.034],[333.6,1.22]])
  c.save();c.translate(-w*(zoom-1)*.704,-h*(zoom-1)*.571)
  cover(c,a.plinth,w*zoom,h*zoom,.733,.398);c.restore()
}
export function order(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h)
  c.save()
  if(t<324.31){
    const r=k*track(t,[[323.71,.001],[323.81,122,19],[323.98,135,355],[324.32,Math.hypot(w,h)/k]])
    c.beginPath();c.arc(x,y,r,0,TAU);c.clip()
  }
  board(c,w,h,t,a)
  const camera=deliveryView(t)
  c.translate(x,y)
  c.scale(k*camera.zoom,k*camera.zoom)
  c.translate(camera.dx,camera.dy)
  // Stack each column from the table up. The unboxed pie
  // remains in the near tray throughout the tilt.
  for(let j=1;j<=foley.pizzas.length;j++){
    const i=j%foley.pizzas.length
    const p=landing(i,t)
    const f=projectCarton(p,camera)
    const low=f.y+r*(Math.abs(f.xy)+Math.abs(f.yy))
    if(y+(low+camera.dy)*k*camera.zoom<-4)continue
    c.save()
    c.translate(f.x,f.y)
    shadow(c,f,p)
    if(!i)openCarton(c,f,a)
    face(c,f,false);face(c,f,true)
    if(i)lid(c,f)
    else steam(c,t,f)
    c.restore()
  }
  c.restore()
}
