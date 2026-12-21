import {type C,type Point,type Art,rect,tint,pen,paint,oval,line,cover,
  TAU,rand,foley,track,focus,spot,dissolve,ease,mix,sat,halo,windowed} from './stage.ts'

const edge='#603724'
const seats:Point[]=[[0,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]
// A 3 by 3 order. Alternate the four new toppings with the hero pizza.
const flavors=[0,2,4,1,3,2,1,3,4]
export function landing(i:number,t:number){
  const [sx,sy]=seats[i]
  const hit=foley.pizzas[i],dt=t-hit
  const u=sat(1+dt/.333)
  const bounce=dt<0?0:Math.exp(-23*dt)*Math.abs(Math.sin(36*dt))
  const z=(i?203:111)*(1-u*u)+19*bounce
  const yaw=i*2.343+1.337*(1-u)+(i%2?.044:-.037)*bounce
  const pitch=1-.195*(1-u)**2-.031*bounce
  const size=1+z*.00169
  const x=sx*218+(i?(1-u)*(sx*298+(i%2?193:33)):0)
  const y=sy*218-(i?(1-u)*(451-52*sy):0)
  return {x,y,z,yaw,pitch,size,dt}
}
function tray(c:C){
  const dark=tint(c,0,-386,0,391,'#79482c','#d48b56','#a36333','#75402b')
  const fold=tint(c,0,-386,0,380,'#f1c278','#aa7144','#eab36c','#f7c783')
  spot(c,3,326,561,191,'#17061aea','#13090e90','#260e0600')
  rect(c,-364,-357,728,747,17,dark,6,'#2b1618')
  rect(c,-368,-371,736,747,9,fold,4,edge)
  rect(c,-355,-356,710,716,5,tint(c,-266,-310,226,376,'#7e4530','#cd8951','#ac5e37','#f6cd94'),3,edge)
  for(const s of [-1,1]){
    pen(c,[[s*354,358],[s*354,-351],[s*334,-333],[s*334,333]],s>0?'#a96233':'#ecb57a',3,edge)
    line(c,[s*344,-324],[s*344,324],2.28,'#68322777')
  }
  const liner=tint(c,-114,-356,39,347,'#be9963','#f4d397','#fae9c3','#ffe9b9','#e0b573')
  rect(c,-334,-334,668,668,4,liner,3,'#552e20')
  for(let i=0;i<24;i++)for(let j=i%2;j<24;j+=2){
    c.fillStyle=i%5?'#c13a317f':'#bf363488'
    c.fillRect(-333+27.75*i,-333+27.75*j,27.8,27.8)
  }
  // The raised lip is nearest the camera.
  pen(c,[[-363,370],[363,370],[334,332],[-334,332]],'#d6985a',3,edge)
  paint(c,'M-81 370L-74 347Q-73 343 -66 343H66Q74 343 76 351L81 370Z','#ebb878',3,edge)
  line(c,[-333,375],[333,375],2.3,'#ffeab6')
  for(let i=0;i<412;i++){
    const px=rand(i*344)*654-327,py=rand(i*458+13)*654-327
    c.fillStyle=i%3?'#aa612746':'#fffaf666'
    c.fillRect(px,py,2.84,1.76)
  }
}
function pie(c:C,t:number,i:number,a:Art){
  const {x,y,z,yaw,pitch,size,dt}=landing(i,t)
  if(dt<-.334&&i>0)return
  c.save()
  c.translate(x,y)
  const diameter=i===0?238:228
  const penumbra=129+.43*z
  // Hold the shadow on the liner. Lift its caster out towards the lens.
  c.save()
  c.beginPath();c.rect(-334-x,-334-y,668,668);c.clip()
  spot(c,7+z*.126,8+z*.193,penumbra,penumbra,
    '#201009ee','#2e0e09cd',z>40?'#431e1677':'#391e1ae8','#34110d00')
  c.restore()
  c.translate(-z*.092,-z*(i?.64:.067))
  c.scale(size,size*pitch)
  oval(c,0,6,diameter*.413,diameter*.413,'#81401d')
  c.rotate(yaw)
  const f=flavors[i]-1
  if(f<0)c.drawImage(a.margherita,-diameter/2,-diameter/2,diameter,diameter)
  else{
    const sprite=a.pizzeria,side=sprite.width/2
    c.drawImage(sprite,side*(f%2),side*Math.floor(f/2),side,side,-diameter/2,-diameter/2,diameter,diameter)
  }
  c.restore()
  // A few cornmeal crumbs bounce once on contact.
  if(dt<0||dt>.76)return
  dissolve(c,1-ease(.33,.75,dt),()=>{
    for(let j=0;j<7;j++){
      const v=i*157+j
      const r=85+51*rand(v)*ease(0,.29,dt)
      const a=rand(v*33.24)*TAU
      const px=x+r*Math.cos(a),py=y+r*Math.sin(a)
      const h=Math.max(0,dt*(.233-dt))*1077
      if(Math.max(Math.abs(px),Math.abs(py))>333)continue
      oval(c,px+2,py+3,3,2,'#49221b73')
      oval(c,px,py-h,2.44,2.13,'#ffd77b')
    }
  })
}

function steam(c:C,t:number){
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<foley.pizzas.length;i++){
    const [sx,sy]=seats[i],dt=t-foley.pizzas[i]
    if(dt<.044)continue
    const x=218*sx,y=218*sy+15
    for(let j=0;j<3;j++){
      const p=(i*2.91+j*2.89+dt*4.1)
      const start=x+49*Math.sin(i*3+5*j)
      const cloud=new Path2D()
      cloud.moveTo(start,y)
      cloud.bezierCurveTo(start+35*Math.sin(p),y-60,start-47*Math.cos(p),y-95,start+41*Math.cos(p),y-167)
      const fog=tint(c,start,y,start,y-167,'#fff9e900','#fff2d029','#ffe5bd0c','#fffae100')
      dissolve(c,ease(.055,.51,dt),()=>{
        paint(c,cloud,null,19,fog);paint(c,cloud,null,7,fog)
      })
    }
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
  c.translate(x,y)
  const zoom=track(t,[[323.71,1.027],[324.2,1.031],[325.34,.907,-.027],[327.44,.914,.064],[328.6,1.046]])
  c.scale(k*zoom,k*zoom*.993)
  c.rotate(.124-.021*(t-323.8)-.085*ease(327.36,328.49,t))
  tray(c)
  for(let i=0;i<9;i++){
    const show=i?ease(-.338,-.231,t-foley.pizzas[i]):1
    dissolve(c,show,()=>pie(c,t,i,a))
  }
  steam(c,t)
  c.restore()
}
