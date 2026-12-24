import {type C,type Point,ease,mix,oval,paint,spot,tint,windowed} from '../overture/paint.ts'
import {rand,fract} from '../stage/math.ts'
import {alpha,edge} from './stage.ts'

// Time, rail centre and apparent gauge on the clean 1000-unit painting.
// The locomotive and every axle run the same curve, in train order.
const rails=[
  [-4,-358,693,21],[-2,-26,595,17],[-1,141,542,15.7],[0,284,482,14.2],
  [.6,352,451,13.25],[1.1,401,426,12.16],[1.68,451,397,11.2],
  [2.24,495,367.9,10.62],[2.82,534,336.5,9.85],[3.39,564.8,307.5,9.04],
  [3.94,584.65,278.2,8.45],[4.37,593.55,256.8,7.95],[4.72,596,238.8,7.39],
  [5.1,592.6,221,6.74],[5.5,583.3,204.9,6.26],[5.97,567.4,189.6,5.83],
  [6.48,546,175,5.11],[7.12,520,162,4.48],[8.2,469,139,4.1]
]
export function rail(t:number){
  const i=rails.findIndex(k=>k[0]>=t)
  const j=Math.min(rails.length-2,Math.max(0,i<0?rails.length-2:i-1))
  const a=rails[Math.max(0,j-1)],b=rails[j],d=rails[j+1],e=rails[Math.min(j+2,rails.length-1)]
  const span=d[0]-b[0],u=(t-b[0])/span,v=1-u
  function sample(k:number){
    const left=(d[k]-a[k])/(d[0]-a[0]),right=(e[k]-b[k])/(e[0]-b[0])
    return mix(b[k],d[k],u*u*(3-2*u))+u*v*span*(v*left-u*right)
  }
  return {x:sample(1),y:sample(2),g:sample(3)}
}

function axle(t:number){
  const a=rail(t),b=rail(t+.004)
  const x=b.x-a.x,y=b.y-a.y
  const d=Math.hypot(x,y/.56)
  const tx=-y/.56/d,ty=.56*x/d
  // The two wheelsets stay tangent to the rails through the turn.
  return (side:number,height:number):Point=>[a.x+side*a.g*tx,a.y+a.g*(side*ty-height)]
}

function carriage(c:C,t:number,no:number){
  const a=axle(t),b=axle(t-.362)
  const g=rail(t).g,ink='#241b1c',light='#ffcd77'
  const pt=(u:number,s:number,z:number):Point=>{
    const p=a(s,z),q=b(s,z)
    return [mix(p[0],q[0],u),mix(p[1],q[1],u)]
  }
  function face(fill:string|CanvasGradient,...p:Point[]){
    const shape=new Path2D()
    for(const xy of p)shape.lineTo(...xy)
    shape.closePath()
    paint(c,shape,fill,g*.051,ink)
  }
  const side=a(1,0)[1]>a(-1,0)[1]?1:-1
  const end=a(0,0)[1]>b(0,0)[1]?a:b
  face('#201410a2',a(-.9,0),a(1,0),b(1,0),b(-.9,0))
  for(const u of [.13,.24,.78,.89]){
    const [x,y]=pt(u,side*.64,.17)
    oval(c,x,y,g*.16,g*.18,ink,0,.034*g,'#9f6e43')
  }
  face('#3b2a20',end(-.74,.23),end(.74,.23),end(.74,1.36),end(-.74,1.36))
  face('#1c454b',a(side*.74,.24),b(side*.74,.24),b(side*.74,1.38),a(side*.74,1.38))
  for(const z of [.39,1.26])edge(c,a(side*.75,z),b(side*.75,z),.053*g,'#df9a50')
  for(let i=0;i<5;i++){
    if(!no&&i<3)continue
    const p=i*.182+.065,q=p+.12
    face(light,pt(p,side*.755,.72),pt(p,side*.755,1.14),pt(q,side*.755,1.14),pt(q,side*.755,.72))
  }
  const p=a(-.79,1.33),q=a(.79,1.33)
  face(tint(c,...p,...q,'#352727','#69817b','#384f58','#c69055'),p,q,b(.79,1.33),b(-.79,1.33))
  edge(c,a(.72,1.39),b(.72,1.39),g*.061,'#ffdc91')
  if(no){
    for(const u of [.22,.5,.78])edge(c,pt(u,-.66,1.37),pt(u,.65,1.37),.04*g,'#16252f')
    return
  }
  // Boiler straps and cab frame, in the same plane as the driving wheels.
  for(const u of [.08,.28,.49]){
    edge(c,pt(u,side*.76,.59),pt(u,side*.76,1.28),.06*g,'#af753f')
  }
  for(const u of [.16,.38,.6]){
    const [wx,wy]=pt(u,side*.82,.27)
    oval(c,wx,wy,g*.268,g*.27,'#352125',0,g*.044,'#ab7142')
    oval(c,wx,wy,g*.08,g*.077,'#ffe29b')
  }
  edge(c,pt(.14,side*.82,.23),pt(.64,side*.82,.23),.049*g,'#d59a58')
  // The mouth of the chimney travels with the engine.
  for(const u of [.05,.29,.5]){
    edge(c,pt(u,-.61,1.39),pt(u,.61,1.39),.1*g,'#af6c2c')
    edge(c,pt(u,-.6,1.414),pt(u,.57,1.414),.032*g,'#ffcd74')
  }
  const [x,y]=pt(.15,0,1.37)
  edge(c,[x,y],[x,y-g*.76],g*.42,ink)
  oval(c,x,y-g*.77,g*.33,g*.21,'#221817',0,g*.061,'#b6884e')
  const [x1,y1]=pt(0,0,.93)
  spot(c,x1,y1,g*.63,g*.42,'#fff1c6','#ff9d3200')
}

export function sails(t:number,near:boolean){
  return (near?.76:1.49)-(near?1.47:1.17)*t
}

function mill(c:C,t:number,near:boolean){
  c.save()
  if(near)c.translate(601.75,466.4)
  else c.translate(335.68,389.32)
  c.transform(near?.941:.63,.066,-.033,near?1:.649,0,0)
  c.rotate(sails(t,near))
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2)
    paint(c,'M-.75 0V-25H1V0Z','#b4572c',.59,'#56331d')
    paint(c,'M1 -24.5H5.5L4.55 -6.5H1Z','#efc18c9a',.64,'#3b241c')
    for(let k=0;k<7;k++)edge(c,[1,-24+2.54*k],[5.49-.14*k,-24+2.54*k],.61,'#66351d')
    edge(c,[.37,-25],[.37,-3],.59,'#ffda8f')
  }
  oval(c,0,0,1.94,1.94,'#bd8149',0,.77,'#3f2117')
  oval(c,-.28,-.35,.71,.71,'#ffe4ab')
  c.restore()
}

// The train is already on the bridge when the camera comes through the
// marble. It pulls away gently and has its full speed when the title is up.
const gentle=.2,gather=-.9,full=.64
function running(t:number){
  if(t>=full)return t
  const u=Math.max(0,(t-gather)/(full-gather))
  return t+(1-gentle)*((full-gather)*(.5-u+u**3-.5*u**4)+Math.max(0,gather-t))
}

export function railway(c:C,time:number){
  const t=running(time)
  mill(c,time,false)
  for(let j=0;j<8;j++){
    const at=t-j*.389
    alpha(c,1-.94*ease(4.34,6.33,at),()=>carriage(c,at,j))
  }
  // The near end of the bridge falls into the same shadow as its piers.
  c.fillStyle=tint(c,0,479,0,563,'#07162500','#07162588','#071625')
  c.fillRect(-250,479,1500,420)
  mill(c,time,true)
  for(let i=0;i<38;i++){
    const age=fract(.83*time+i/38)
    const v=rand(i*135+1)
    const {x,y,g}=rail(running(time-.052-age*.87))
    const r=g*(.3+age*(1.12+v*.9))
    const u=x+g*age*((v-.5)*2-1.64)
    const h=y-g*(2.08+age*(3.7+v))
    alpha(c,.53*(1-ease(4.66,6.55,t))*windowed(age,0,.12,.25,1),()=>spot(c,u,h,r,r*.81,
      '#fffef5','#ffefd4ae','#f6f8ff00'))
  }
}
