import {type C,type Set,type Point,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,rand,
  halo,sparkle,specks,steel,enamel,spot,bench,camera,locate,pulse,windowed,ease,mix,track,cover,sat,sheet,indicator} from './stage.ts'
import {type V,transform,cameraDistance} from './space.ts'
import {point,parts,foldProgress} from './fold.ts'

function ring(c:C,x:number,y:number,angle:number,half=false){
  c.save();c.translate(x,y);c.rotate(angle)
  const curve=new Path2D()
  curve.ellipse(0,0,64,50,0,half?4.21:0,half?6.23:TAU)
  paint(c,curve,null,19,'#643318')
  paint(c,curve,null,15,tint(c,-68,0,67,0,'#823e15','#ffcf58','#fded9a','#b76c26','#ffe785','#f4b93e','#9b4f1c'))
  paint(c,curve,null,3.4,'#fff0a4cd')
  c.restore()
}
const foil='#bf7931'
function card(c:C,t:number){
  c.fillStyle=tint(c,-289,-195,231,198,'#fbc889','#fff7d5','#ffeed3','#f8c384')
  c.fillRect(-300,-192,600,384)
  rect(c,-286,-178,572,356,0,null,4,'#9b5121')
  rect(c,-277,-169,554,338,5,null,1.8,foil)
  for(const side of [-1,1])for(const sign of [-1,1]){
    c.save();c.translate(side*269,sign*158);c.scale(-side,-sign)
    const leaf='M0 0 C25 3 14 14 39 17 C9 25 4 13 0 0'
    paint(c,leaf,foil)
    c.scale(1,-1);c.rotate(-Math.PI/2);paint(c,leaf,foil)
    c.restore()
  }
  const show=1-ease(4.61,5.51,t)
  c.save();c.globalAlpha*=show
  text(c,'You’re invited',0,-82,57,'#5a2926','italic Georgia','center',428)
  text(c,'Virtual wedding',0,132,44,'#5a2926','bold Georgia','center',437)
  for(let i=0;i<28;i++){
    const a=(i/28)*TAU
    const r=1+3*rand(i)
    oval(c,167*Math.cos(a),4+79*Math.sin(a),r,r,'#c49650')
  }
  const link=ease(2.19,3.23,t)
  const x=130-88*link,y=5
  ring(c,-x,y,.55-.24*link)
  ring(c,x,y,-.55+.24*link)
  if(link>.74)ring(c,-x,y,.55-.24*link,true)
  c.restore()
}
function fail(s:Set,t:number){
  const {c,a}=s
  rect(c,-356,-221,712,449,20,brass(c,-235,226),5,edge)
  rect(c,-343,-208,686,420,14,'#082533',4,edge)
  c.drawImage(a.chip,-319,-141,275,275)
  for(let i=0;i<6;i++){
    const y=-49+18*i
    line(c,[-48,y],[47,y],3,i%2?'#4e7d81':'#9b8746')
    const x=mix(-48,47,modulo(t*1.93-i*.14))
    halo(c,x,y,17,12,'cyan')
  }
  rect(c,38,-146,266,296,16,'#111a29',3,'#54817c')
  text(c,'Chip test',171,-81,37,pearl,'700 Gotham','center')
  const red='#ff7853'
  const u=ease(.14,.55,t)
  for(let i=0;i<3;i++){
    const x=86+i*83
    indicator(c,x,-25,16,ease(.13*i,.24+.13*i,t),i===2?red:cyan)
  }
  dissolve(c,ease(.55,.85,t),()=>{
    rect(c,64,31,214,84,9,'#812f28',2,red)
    text(c,'Failed',171,91,48,pearl,'900 Gotham','center')
    halo(c,171,68,196,139,'rose')
  })
  c.fillStyle='#121724'
  c.fillRect(62,8,217,6)
  c.fillStyle=red;c.fillRect(62,8,217*u,6)
}
function modulo(n:number){return n-Math.floor(n)}

const portrait=(p:V):Point=>[p[0]*cameraDistance/(cameraDistance-p[2]),p[1]*cameraDistance/(cameraDistance-p[2])]
function projectCard(c:C,im:HTMLCanvasElement,src:Point[],dst:Point[]){
  const [[x,y],[a,b],[m,n]]=src,[[u,v],[j,k],[l,h]]=dst
  const den=(a-x)*(n-y)-(m-x)*(b-y)
  if(Math.abs(den)<.001)return
  const A=((j-u)*(n-y)-(l-u)*(b-y))/den,B=((k-v)*(n-y)-(h-v)*(b-y))/den
  const C=((l-u)*(a-x)-(j-u)*(m-x))/den,D=((h-v)*(a-x)-(k-v)*(m-x))/den
  if(Math.abs(A*D-B*C)<.0003)return
  c.transform(A,B,C,D,u-x*A-y*C,v-x*B-y*D)
  c.drawImage(im,-300,-192,600,384)
}
function beam(c:C,t:number,r:number){
  const v=ease(2.55,3.4,t)
  const k=1-ease(3.87,4.65,t)
  if(v*k<=0)return
  for(let i=0;i<4;i++){
    c.save()
    c.lineWidth=(i%2?1.5:3)*r
    c.lineCap='round'
    const l=i*27-99
    const q=new Path2D()
    q.moveTo(-134,l)
    q.bezierCurveTo(-490,l+61,-521,l-72*Math.cos(t*6+i),-1078,l-138)
    c.globalAlpha=v*k*.9
    paint(c,q,null,i===1?4:2,tint(c,-914,0,-168,0,'#ffde4c00','#f1d0737d','#fff9c3'))
    c.restore()
  }
}
function origami(c:C,im:HTMLCanvasElement,t:number,angle:number){
  const folds=foldProgress(t)
  const bank=ease(1.4,3.42,t)
  const pitch=.51*ease(.23,1.1,t)-.49*ease(1.1,1.89,t)+bank*(.81+.29*Math.sin(3.7*t))
  const yaw=-.38*ease(.31,1.64,t)+.57*ease(2.44,4,t)
  const spine=transform(yaw,pitch)(300,0,0)
  const view=transform(yaw,pitch,angle-Math.atan2(spine[1],spine[0]))
  const centers=new Map<number,number>()
  const faces=parts.map((leaf,index)=>{
    const {side,uv,active}=leaf
    const p=uv.map(v=>view(...point(leaf,v,folds)))
    const dest=p.map(portrait)
    const z=p.reduce((sum,v)=>sum+v[2],0)/p.length
    const [a,b,e]=dest
    const area=(b[0]-a[0])*(e[1]-a[1])-(e[0]-a[0])*(b[1]-a[1])
    const back=area<0
    // Keep coincident faces in physical fold order. A second fold
    // reverses the first two layers, and a bank exposes their backs.
    const inner=active[0],outer=active[1]
    const layer=outer?(inner?2:3):inner?1:0
    const panel=(active[2]?2:1)*side
    const above=back===(inner!==outer)
    if(!centers.has(panel))centers.set(panel,view(...point(leaf,[-211,side*(active[2]?123:31)],folds))[2])
    if(!inner&&!outer)centers.set(panel,z)
    const crease=active.reduce((acc,on,i)=>Math.max(acc,on?folds[i]:0),0)
    return {uv,dest,back,side,layer,above,panel,z,index,crease,active}
  }).sort((a,b)=>{
    if(t>=1.69&&a.panel!==b.panel)return centers.get(a.panel)!-centers.get(b.panel)!
    if(t>=1.69)return (a.layer-b.layer)*(a.above?1:-1)
    if(t>=.83&&t<1.69&&a.active[1]===b.active[1])return (a.layer-b.layer)*(a.above?1:-1)
    return a.z-b.z
  })
  if(t<1.75){
    c.save();c.translate(-9-31*folds[0],11+36*folds[0])
    c.globalAlpha=.45*(1-ease(.7,1.75,t))
    const shadow=new Path2D()
    for(const {dest} of faces){
      shadow.moveTo(...dest[0])
      for(const p of dest)shadow.lineTo(...p)
      shadow.closePath()
    }
    paint(c,shadow,'#111421')
    c.restore()
  }
  for(const {dest,uv,back,active,side,crease} of faces){
    const p=new Path2D()
    for(const [x,y] of dest)p.lineTo(x,y)
    p.closePath()
    const outside=back||active[2]&&folds[2]>.1
    const paper=back?tint(c,-193,-183,135,185,'#a73922','#f06a33','#e44323','#7d1e1b'):'#fff0c6'
    paint(c,p,paper,2.2,paper)
    c.save();c.clip(p)
    if(!back)projectCard(c,im,uv,dest)
    const bright=side<0?1:0
    if(crease>.1){
      if(outside)paint(c,p,bright?'#ffe9ba20':'#3e141439')
      else paint(c,p,tint(c,...dest[0],...dest[2],'#230c1729','#2206187c'))
    }
    c.restore()
    const ink=back?'#650f16':'#703126'
    for(let j=0;j<dest.length;j++){
      const k=(j+1)%dest.length
      const end=uv[j][0]===-300&&uv[k][0]===-300
      const rim=Math.abs(uv[j][1])===192&&Math.abs(uv[k][1])===192
      if(end||rim)line(c,dest[j],dest[k],3.35,ink)
      else if(crease>.06)dissolve(c,.85*crease,()=>line(c,dest[j],dest[k],1.98,ink))
    }
  }
}
let letter:C|undefined
export function wedding(s:Set){
  const {t,c,w,h,a}=s
  const f=t-4.8
  const entered=ease(1.11,2.07,t)
  const float=ease(.07,2.33,f)
  const lift=ease(2.32,3.91,f)
  const depart=ease(3.76,4.99,f)
  c.save()
  cover(c,a['diode-mat'],w,h)
  dissolve(c,float,()=>cover(c,a.sidereal,w,h,.41,.45))
  c.save();locate(s)
  dissolve(c,float,()=>specks(c,t,111));c.restore()
  c.save();locate(s,1.18-.185*ease(.08,1.24,t),0,8,.038)
  dissolve(c,1-ease(2.23,4.14,t),()=>fail(s,t))
  c.restore()
  const u=1-entered
  const x=52*u+580*u*u-80*float+66*lift+994*depart
  const y=766*u-16*entered+50*lift-286*depart
  const angle=-.23*u-.074+.096*float-.30*lift+.044*Math.sin(5*f)*lift
  if(t>1.11){
    c.save();locate(s,1.12+.065*float+.14*depart,x,y)
    dissolve(c,1-float,()=>{
      c.save();c.translate(-8,18);c.rotate(angle)
      spot(c,0,29,491,328,'#0d1014e6','#070e1400')
      if(f<=.024)rect(c,-301,-190,600,390,1,'#141424aa')
      c.restore()
    })
    if(f<=.024){
      c.save();c.rotate(angle)
      rect(c,-301,-192,602,385,2,pearl,3,edge)
      card(c,t)
      const p=pulse(t,3.29,.18)
      if(p>.01){
        halo(c,74,-29,145*p,144*p)
        sparkle(c,74,-29,63*p,.36)
      }
      c.restore()
    }else{
      const surface=letter??=sheet(1200,768)
      if(f<.72||!letterReady){
        surface.save();surface.scale(2,2);surface.translate(300,192)
        card(surface,t);surface.restore()
        letterReady=f>=.72
      }
      beam(c,f,1)
      origami(c,surface.canvas,f,angle)
    }
    c.restore()
  }
  c.restore()
}
let letterReady=false
