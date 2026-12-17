import * as T from 'three'
import {enamel, gold, graphite, group, ink, inst, polar, porcelain, rounded, type Designer, v, PI, cos, sin} from './set.ts'
import {fract, mix, pop, rand, smooth, sprint, TAU, sat} from './math.ts'

export const vault:Designer=s=>{
 const {root}=s
 s.edge.color.set(0xff4d33);s.edge.intensity=4.8
 s.fill.intensity=1.2
 const safe=group(root),brass=s.lit(0xe69a37,78)
 function gear(x:number,y:number,z:number,r:number,n:number,paint:number){
   const cog=group(safe,x,y,z)
   s.hoop(cog,r-.16,.19,paint)
   s.puck(cog,.33,.53,paint)
   s.puck(cog,.14,.58,brass)
   const teeth=s.batch(cog,rounded(.22,.29,.24,.023,1),paint,n)
   for(let i=0;i<n;i++){
     const p=polar(i,n,r+.08)
     inst(teeth,i,p.x,p.y,0,1,1,1,0,0,p.a+PI/2)
   }
   for(let i=0;i<6;i++){
     const p=polar(i,6,r/2)
     s.box(cog,r-.26,.148,.19,paint,p.x,p.y,0).rotation.z=p.a
   }
   return cog
 }
 const gears=[gear(-3.13,.09,-1.13,1.47,18,graphite),gear(-2.53,-2.57,-1.13,1.03,12,0xa46939),gear(2.32,2.64,-1.25,1.25,16,graphite),gear(3.4,.85,-1.25,.67,8,0xc27534)]
 const cogs=s.batch(safe,rounded(.17,.29,.46,.018,1),ink,48)
 for(let i=0;i<48;i++){
   const p=polar(i,48,3.29)
   inst(cogs,i,p.x,p.y,-.12,1,1,1,0,0,p.a+PI/2)
 }
 s.puck(safe,3.23,.82,ink,0,0,-.24,96)
 s.hoop(safe,3.14,.117,graphite,0,0,.14)
 s.puck(safe,2.98,.31,0x8e2122,0,0,.21,96)
 s.hoop(safe,2.83,.128,brass,0,0,.32)
 s.puck(safe,2.66,.23,0x26324a,0,0,.34,96)
 const light=new T.MeshBasicMaterial({color:0xfa3021})
 s.hoop(safe,2.48,.031,light,0,0,.47)
 const shutters:T.Group[]=[],pal=[0x253b55,0x1d2e47,0x3c4f69]
 const aperture=new T.Shape()
 aperture.moveTo(-.12,0);aperture.lineTo(2.65,0);aperture.lineTo(2.14,1.44);aperture.lineTo(.69,1.24)
 aperture.lineTo(-.12,0)
 const plate=new T.ExtrudeGeometry(aperture,{depth:.068,bevelEnabled:false})
 for(let i=0;i<10;i++){
   const p=polar(i,10,2.26)
   const mount=group(safe,p.x,p.y,.55+i*.022)
   const vane=s.obj(mount,plate,pal[i%3],-2.26)
   vane.rotation.x=.105
   s.puck(mount,.094,.11,brass,0,0,.13,8)
   mount.rotation.z=p.a
   shutters.push(mount)
 }
 const disk=group(safe,0,0,.99)
 s.puck(disk,1.37,.22,ink)
 s.puck(disk,1.19,.27,0xc82d2c)
 s.hoop(disk,1.19,.072,brass,0,0,.14)
 const ticks=s.batch(disk,new T.BoxGeometry(.02,.13,.03),porcelain,48)
 for(let i=0;i<48;i++){
   const p=polar(i,48,.95)
   inst(ticks,i,p.x,p.y,.136,i%4?1:2,i%4?.74:1.65,1,0,0,p.a+PI/2)
 }
 s.puck(safe,.72,.28,brass,0,0,1.22)
 s.puck(safe,.215,.04,s.flat(0x190e18),0,.16,1.362)
 s.box(safe,.206,.52,.04,s.flat(0x190e18),0,-.18,1.36)
 const key=group(safe,0,0,1.45)
 s.puck(key,.106,2.47,brass,0,0,1.23)
 for(let i=0;i<4;i++)s.box(key,.14,.34-.05*(i%3),.13,brass,0,-.18,.1+i*.17,.025)
 s.hoop(key,.46,.132,brass,0,0,2.8).rotation.y=PI/2
 s.box(key,.2,.9,.18,brass,0,0,2.8)
 const lightpoint=new T.PointLight(0xff6e22,9,8)
 safe.add(lightpoint)
 const dark=new T.Color(0xe94a28),warm=new T.Color(0xffdf88)
 return f=>{
   const {t,input}=f
   const enter=smooth(.16,2.5,t),close=sprint((t-3.2)/2.55)
   const turn=sprint((t-6.7)/1.43)+sprint((t-10.55)/1.17)
   const release=smooth(8.1,10,t)
   const orbit=smooth(.2,12,t)
   root.rotation.set(-.16+.24*orbit+.09*input.y,.76-.8*enter-.48*release+.15*input.x,.08-.21*orbit)
   root.position.z=1.78-2.58*enter-.17*release
   gears.forEach((o,i)=>o.rotation.z=(t*.18+close*2.61+turn)*[1,-1.5,1,-2][i])
   cogs.rotation.z=-t*.13-close*.53
   shutters.forEach((m,i)=>m.rotation.z=(TAU*i/10)-1.06+close*1.06)
   disk.rotation.z=t*.09+turn*PI
   key.rotation.z=turn*PI-.5+.5*enter
   key.position.z=1.41+5.3*(1-smooth(3.8,6.1,t))+3.4*smooth(11,13.5,t)
   key.position.x=-5*(1-smooth(3.8,6.1,t))-5*smooth(11,13.5,t)
   key.rotation.y=-1.3*(1-smooth(3.8,5.9,t))+.77*smooth(11,13.5,t)
   light.color.copy(dark).lerp(warm,release)
   lightpoint.position.set(cos(t)*3,sin(t)*3,1.9)
 }
}

export const calendar:Designer=s=>{
 const {root}=s
 const book=group(root)
 const w=5.47,h=5.25
 s.box(book,w+.3,h+.48,.6,ink,0,.03,-.4,.16)
 s.box(book,w+.15,h+.23,.39,0xf9e5b5,0,0,-.14,.12)
 for(let i=0;i<3;i++)s.box(book,w+.2,.1,.076,0xfff7ca,0,-2.64-i*.038,-.08*i,.03)
 function page(num:string){
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=768
   const c=canvas.getContext('2d')!
   c.fillStyle='#fff7df';c.fillRect(0,0,768,768);c.textAlign='center'
   c.fillStyle='#dd3038';c.fillRect(0,0,768,178)
   c.fillStyle='white';c.font='bold 80px Gotham,Work,sans-serif';c.fillText('MAY',384,137)
   c.fillStyle='#16243c';c.font='426px Display,sans-serif'
   c.fillText(num,384,611)
   c.font='bold 48px Ticker,monospace'
   c.fillText('2 0 2 6',384,713)
   const map=s.tex(canvas)
   const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
   return mat
 }
 s.plane(book,w,h,page('20'),0,0,.075)
 const sheet=new T.PlaneGeometry(w,h,1,42)
 const peel=s.obj(book,sheet,page('19'),0,0,.1)
 const wire=s.lit(0xb2cce2,90)
 for(let i=0;i<8;i++){
   const x=(i-3.5)*.66
   s.puck(book,.084,.09,ink,x,h/2-.16,.117)
   s.hoop(book,.31,.056,wire,x,h/2+.1,-.046).rotation.y=PI/2
 }
 const diagram=group(root)
 const points:T.Vector3[]=[]
 const edges:[T.Vector3,T.Vector3][]=[]
 for(let y=-3;y<=3;y++)for(let x=-4;x<=4;x++){
   const point=v(x+(y%2)*.5,y*Math.sqrt(3)/2)
   if(point.length()>3.54)continue
   for(const q of points)if(Math.abs(point.distanceTo(q)-1)<.001)edges.push([point,q])
   points.push(point)
 }
 points.sort((a,b)=>a.lengthSq()-b.lengthSq())
 const balls=s.batch(diagram,new T.SphereGeometry(1,16,12),s.lit(0xffffff,64),points.length)
 const rods=s.batch(diagram,new T.CylinderGeometry(1,1,1,6),s.flat(0x88cbfb),edges.length)
 const centers=edges.map(([a,b])=>a.clone().lerp(b,.5))
 const angles=edges.map(([a,b])=>Math.atan2(b.y-a.y,b.x-a.x)-PI/2)
 const ring=s.hoop(diagram,1,.019,s.flat(0xffcb52),0,0,.03)
 const insulator=[0xffcc47,0xe23b46,0x56bbfe,0xfff3d4]
 points.forEach((p,i)=>balls.setColorAt(i,new T.Color(insulator[i===0?1:p.length()<1.02?0:i%2===0?2:3])))
 return f=>{
   const {t,input}=f
   const flip=sprint((t-5.64)/1.14)
   const dissolve=smooth(8.34,10.57,t)
   book.visible=dissolve<1
   book.position.y=.2*sin(t*1.52)+dissolve*8
   book.rotation.set(.114*sin(t)-input.y*.15,.27*sin(t*.74)-input.x*.23,-.12+.17*flip-.3*dissolve)
   book.position.z=-.45+smooth(4.4,6.2,t)*1.34-smooth(6.3,7.27,t)*1.07
   const positions=sheet.attributes.position
   peel.visible=flip<.995
   if(peel.visible){
     let y=h/2,z=0
     for(let j=0;j<43;j++){
       const k=j/42,angle=PI*sat(flip*1.54-.38*(1-k))
       if(j){y-=cos(angle)*h/42;z+=sin(angle)*h/42}
       positions.setY(2*j,y);positions.setY(2*j+1,y)
       positions.setZ(2*j,z);positions.setZ(2*j+1,z)
     }
     positions.needsUpdate=true
   }
   diagram.visible=t>8.35
   if(!diagram.visible)return
   const spin=smooth(9.4,14,t)
   diagram.rotation.set(.92*(1-spin)-input.y*.08,sin(t)*.21+input.x*.12,.63*(1-spin)+.1*sin(t*.57))
   diagram.position.y=.17
   const escape=smooth(17.4,19,t)
   points.forEach((v,i)=>{
      const p=sat((t-8.83-v.length()*.36)/1.64)
      const r=(v.length()<1.01?.195:.119)*pop(p)+escape*.094
      const z=(1-p)*5*cos(i)+escape*rand(i)*2
      inst(balls,i,v.x*mix(2.4,1,p),v.y-escape*escape*rand(i+4)*9,z,r)
   })
   edges.forEach(([a,b],i)=>{
      const p=smooth(9.78+centers[i].length()*.62,10.65+centers[i].length()*.62,t)
      const r=(Math.min(a.length(),b.length())===0?.026:.012)*p*(1-escape)
      inst(rods,i,centers[i].x,centers[i].y,0,r,p,r,0,0,angles[i])
   })
   ring.visible=t<17.6
   ring.scale.setScalar(pop((t-11.74)/1.22))
   balls.instanceMatrix.needsUpdate=true;rods.instanceMatrix.needsUpdate=true
 }
}

// Each voice is a live curve in space. The two rotate around the same axis
// once the stems overlap, maintaining separate colors and a clear gap.
export const duet:Designer=s=>{
 const {root}=s
 const count=138
 const strands=[0xff617e,0x58e8ff].map((color,side)=>{
   const core=s.batch(root,new T.SphereGeometry(1,10,8),s.lit(0xffffff,48),count)
   const dots=s.batch(root,new T.OctahedronGeometry(1),s.flat(color,.77),count*4)
   const white=new T.Color(side?0xd3fbff:0xffc2d0)
   for(let i=0;i<count;i++)core.setColorAt(i,new T.Color(color).lerp(white,rand(i)*.83))
   const halo=s.hoop(root,.74,.045,s.flat(color),-4.54+side*9.08,0,0)
   const housing=group(root,-4.32+side*8.64,0,0)
   for(let i=0;i<3;i++){
      s.puck(housing,1-.21*i,.18, i===1?color:ink,0,0,i*.18)
   }
   s.hoop(housing,.38,.08,s.flat(color),0,0,.46)
   s.puck(housing,.26,.34,graphite,0,0,.52)
   housing.rotation.y=(1-2*side)*1.14
   return {core,dots,halo,housing}
 })
 const bg=s.batch(root,new T.OctahedronGeometry(.021),s.flat(0xffeabc),300)
 for(let i=0;i<300;i++)inst(bg,i,-18+36*rand(i),-8+16*rand(i+313),-i%12,rand(i+60)*2)
 return f=>{
   const {t,input}=f
   const both=smooth(5.74,6.56,t)
   const release=smooth(13.32,15,t)
   root.rotation.set(.07*sin(t)+input.y*.3,input.x*.3+.21*sin(t*.71),.08+.1*sin(t*.75)+.3*both)
   root.position.set(0,.57,-1.47+both*1.1-release*2)
   bg.rotation.z=t*.042
   strands.forEach(({core,dots,halo,housing},side)=>{
     const sign=1-side*2
     const a=PI*side+3*t
     const swing=fract(t/3)
     const active=smooth(-.02,.05,swing-side*.5)*(1-smooth(.39,.5,swing-side*.5))
     const env=mix(active,.8+.2*sin(t*6+side),both)
     housing.position.y=sign*.95*(1-both)
     halo.position.copy(housing.position);halo.rotation.copy(housing.rotation);halo.scale.setScalar(1.38+.27*env+.04*sin(t*28))
     for(let i=0;i<count;i++){
       const p=i/(count-1),x=(p-.5)*7.59
       const envelope=sin(PI*p)**.72
       const k=env*envelope
       const bank=cos(p*8.43-t*.51)
       const frequency=sin(28*p+7*t)*.6+sin(49*p-11*t)*.2+sin(87*p+17*t)*.45
       const curl=TAU*p*1.55+a
       const y=sign*.95*(1-both)+sin(curl)*envelope*both*1.32+k*(bank+frequency)*(1-both*.6)
       const z=cos(curl)*envelope*(both*1.44+.19)
       const thick=.055+k*(.07+.087*bank*bank)
       inst(core,i,x,y,z,thick,thick*(1+.63*Math.abs(frequency)),thick)
       for(let j=0;j<4;j++){
         const theta=j*1.6+t*3.9+x
         const r=envelope*(.2+j*.094+.5*env*Math.abs(frequency))
         const dr=.009+.018*sin(i+j*2.41+t*4)**2
         inst(dots,i*4+j,x,y+r*cos(theta),z+r*sin(theta),dr,dr*1.78,dr,i,p,theta)
       }
     }
     core.instanceMatrix.needsUpdate=dots.instanceMatrix.needsUpdate=true
   })
 }
}
