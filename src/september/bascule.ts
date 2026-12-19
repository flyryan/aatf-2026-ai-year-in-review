import {Vector3} from 'three'
import {rand} from '../stage/math.ts'
import {deckHalfWidth as dx,slab,pierX} from './crossing.ts'
import type {Vec} from './camera.ts'

export type Panel={
  p:[Vec,Vec,Vec,Vec],ink:number,skin:'belfry'|'wharf'|'paint',
  uv:[number,number,number,number],fine:boolean
}
const blue=0x215673,rib=0x19354b,sky=0x73acc1,night=0x141725,gilt=0xecbe72
const v=(p:Vector3):Vec=>[p.x,p.y,p.z]

// Build closed beams, footings and steel arches in world space. Both the
// live scene and its river reflection see this exact same geometry.
export function bascule(){
  const faces:Panel[]=[]
  let fine=false
  function plane(a:Vec,b:Vec,c:Vec,d:Vec,ink:number,skin:Panel['skin']='paint',
    uv:Panel['uv']=[0,0,1,1]){
    faces.push({p:[a,b,c,d],ink,skin,uv,fine})
  }
  function bar(a:Vec,b:Vec,size:number,color:number,top=color,side=rib){
    const p=new Vector3(...a),q=new Vector3(...b)
    const u=q.clone().sub(p).normalize()
    const across=Math.abs(u.z)<.98?new Vector3(0,0,1):new Vector3(1,0,0)
    const orth=new Vector3().crossVectors(u,across).normalize()
    across.crossVectors(orth,u).normalize()
    const corners=(p:Vector3)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>
      v(p.clone().addScaledVector(orth,size*.5*x).addScaledVector(across,size*.5*y)))
    const f=corners(p),l=corners(q)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      plane(f[j],l[j],l[k],f[k],j===0?color:j===3?side:j===1?top:night)
    }
    plane(f[0],f[1],f[2],f[3],side)
    plane(l[0],l[1],l[2],l[3],top)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,ink:number,up:number,under:number){
    const x0=x-w*.5,x1=x+w*.5,z0=z-d*.5,z1=z+d*.5,y0=y-h*.5,y1=y+h*.5
    plane([x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1],ink)
    plane([x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0],rib)
    plane([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],up)
    plane([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],under)
    plane([x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0],ink)
    plane([x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[x1,y0,z0],rib)
  }
  function stone(x:number,west:boolean){
    // Four separate sides, with their own highlights. The stone plinth
    // projects beyond them and goes a little below the water level.
    for(let k=0;k<4;k++){
      const theta=k*Math.PI/2
      const p=(s:number,h:number,z:number):Vec=>[x+s*Math.cos(theta)+z*Math.sin(theta),h,z*Math.cos(theta)-s*Math.sin(theta)]
      const light=[0xe8dee0,0xe4ded8,0xb9bad1,0xafaebe][k]
      plane(p(-9.68,66.11,9.07),p(9.68,66.11,9.07),p(9.68,slab-.1,9.07),p(-9.68,slab-.1,9.07),
        light,'belfry',[.237,.008,.763,.806])
      plane(p(-14.58,slab+.26,15.21),p(14.58,slab+.26,15.21),
        p(14.58,7,15.21),p(-14.58,7,15.21),light,'belfry',[.122,.798,.878,.882])
      plane(p(-14.61,7.04,15.21),p(14.61,7.04,15.21),p(16.33,4.01,16.99),p(-16.33,4.01,16.99),
        light,'belfry',[.097,.887,.903,.925])
      plane(p(-16.33,4.04,16.99),p(16.33,4.04,16.99),p(16.33,-.84,16.99),p(-16.33,-.84,16.99),
        light,'belfry',[.097,.925,.903,.986])
    }
    box(x,slab+.085,0,30.48,.59,30.32,0x6c584d,0xad9176,0x30292d)
    box(x,7.28,0,30.53,.62,30.53,0x544339,0x9a7752,0x211b24)
    box(x,3.93,0,34,.32,34,0x473831,0x846147,0x30262a)
    box(x,slab/2,0,29.1,slab,29.15,0x514341,0x997158,night)
    // Keep the entrance into the tower dark from this angle.
    box(x,20.72,0,12,17.21,15.67,0x211e26,0x2d2228,night)
    box(x,38,0,16.61,20.72,16.67,0x604d48,0x52423d,night)
    for(const s of [-1,1]){
      const corner=x+s*14.59
      bar([corner,7.42,15.25],[corner,slab+.11,15.25],.63,0x76614d,0x886e50)
      fine=true
      for(let j=0;j<4;j++){
        const xx=x+s*(4.87+j*1.141)
        bar([xx,-.06,17.07],[xx,3.96,17.07],.36,0x342e2d,0x5b4639)
      }
      fine=false
    }
    // A short gilded finial catches the last light on the west-facing pier.
    if(west)bar([x,63.68,.1],[x,66.65,.1],.19,gilt,0xffeb96)
  }
  for(const s of [-1,1]){
    stone(s*pierX,s<0)
    const a=s*(pierX+8)
    // Side spans hang from two curved cables each, tied to the suspension
    // towers on the riverbanks. Hangers terminate on the outside beam.
    for(const z of [-dx,dx]){
      for(const offset of [0,2.56]){
        const p=(u:number):Vec=>[a+s*107*u,14.45+offset+29*(1-u)**2+4.2*u**14,z]
        for(let i=0;i<21;i++){
          const k=i/21,q=p(k)
          bar(q,p((i+1)/21),.86,blue,sky)
          if(offset===0){fine=true;bar(q,[q[0],slab,z],.29,blue,sky);fine=false}
        }
      }
      bar([a,slab-.8,z],[s*169,slab-.8,z],2.15,blue,sky)
      bar([a,slab+.47,z],[s*168,slab+.47,z],.72,sky,gilt)
    }
    box(s*164,12,0,7,24,23,0x977757,0xe5b479,0x654734)
    box(s*164,2.7,0,11,5.6,26,0x604a3e,0xedc594,0x302226)
    // Adjoining stretches of the embankment share an edge, including
    // the coping. This keeps the river out of the gaps at shallow angles.
    const bank=(i:number)=>s*(170+5*rand(43*i+s)+15*Math.abs(654-i*189)/580)
    for(let i=0;i<8;i++){
      const z=654-i*189,far=z-189
      const x=bank(i),next=bank(i+1)
      const y=(31+12*rand(i+31*s))*(i===3?.89:1)*(i>5?(8-i)*.3:1)
      const u=rand(i+12*s)*.26
      // The masonry touches the water. The sky is visible between chimneys.
      plane([x,y,z],[next,y,far],[next,-.77,far],[x,-.77,z],
        s<0?0xe7dfd7:0xffe8c4,'wharf',[u,.334,1-.24*rand(i*7+s),.797])
      const nearLip=x-s*.51,farLip=next-s*.51
      plane([nearLip,2.06,z],[farLip,2.06,far],[farLip,-.77,far],[nearLip,-.77,z],0x705541)
      plane([nearLip,2.06,z],[farLip,2.06,far],[next,2.06,far],[x,2.06,z],0xffbc76)
    }
  }
  // The upper galleries and the roadway have independent depth.
  for(const z of [-7.8,7.8]){
    box(0,41.2,z,80,4.1,3.93,blue,sky,night)
    for(const y of [39,43.32])bar([-39,y,z+2],[39,y,z+2],.69,0x193d5e,0x9ad2dd)
    fine=true
    for(let i=-19;i<19;i++){
      const x=i*2
      bar([x,39.81,z+2.02],[x,42.66,z+2.02],.29,sky,0xe5dbac)
      if(i%2===0)bar([x,40.33,z+2.05],[x+1.8,42.34,z+2.05],.14,0x7a9bac,0xedd496)
    }
    fine=false
  }
  box(0,slab-.56,0,366,1.12,dx*2,0x214869,0x675758,0x161c27)
  for(const z of [-dx,dx]){
    const facing=z>0?1:-1
    const arch=(x:number):Vec=>[x,9.59-5*(x/31)**2,z]
    for(let i=0;i<28;i++){
      const x=64*(i/28-.5),xx=x+64/28
      const a=arch(x),b=arch(xx),step=z+facing*.52
      bar(a,b,.94,blue,sky)
      bar([x,a[1]-.42,step],[xx,b[1]-.42,step],.24,0x80acc4,0xc1e6dc)
      bar([x,a[1]+.53,step],[xx,b[1]+.53,step],.173,sky,0xd6e6d6)
      bar([x,a[1],z],[x,slab-.44,z],.354,rib,sky)
      const reverse=i>=14
      const u=reverse?a:b,v=reverse?b:a
      bar([u[0],u[1]+.31,z],[v[0],slab-.81,z],.28,0x2c6080,sky)
      fine=true
      bar([x,slab+.08,z],[x,slab+1.39,z],.169,blue,0x8dc9df)
      bar([x,slab+.31,z],[xx,slab+1.18,z],.108,sky,0xb7d4d0)
      bar([xx,slab+.31,z],[x,slab+1.18,z],.108,sky,0xb7d4d0)
      if(i%4===0){
        bar([x,slab+.91,z],[x,slab+2.78,z],.159,rib,blue)
        box(x,slab+2.74,z,.38,.67,.41,0xffdda1,0xffefcb,gilt)
        box(x,slab+3.127,z,.57,.13,.54,0x152c39,0x2d4251,night)
      }
      fine=false
    }
    for(const height of [slab-.87,slab+.21,slab+1.31]){
      bar([-38,height,z],[38,height,z],height>slab?.27:.72,blue,sky)
      bar([-37,height+.086,z+facing*.25],[37,height+.086,z+facing*.25],.093,0xc6e1df,gilt)
    }
  }
  // Receding cross-girders overhead make the passing shade an actual
  // change in illumination, including as each brace clears the viewer.
  for(let i=-6;i<=6;i++){
    const z=i*1.57
    box(0,10.96,z,65,1.16,.46,0x26344a,0x1b293e,0x2f4150)
    box(0,10.48,z,65,.21,.67,0x476177,0x293246,0x182537)
    if(i===6)continue
    fine=true
    for(let x=-24;x<25;x+=4){
      bar([x,10.71,z],[x+3,10.71,z+1.57],.18,0x263649,0x37546a)
    }
    fine=false
  }
  for(let x=-27;x<=27;x+=4.5)box(x,10.49,0,.3,.6,19.96,0x152839,0x273c51,0x30485a)
  return faces
}
