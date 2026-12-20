import {type C,type Ink,type Point,TAU,ease,tint,windowed} from '../overture/paint.ts'
import {type Vec,delta,cross,dot,unit,mul,plus} from './origami.ts'
import {type View,dissolve,pen,halo,line,track} from './light.ts'
import {type Flight} from './causeway.ts'

// Gliders inherit the forked tail and the two pigments of the paper
// swallows. They actually overtake the camera coming out of the cloud.
export function passage(j:number,t:number):Vec{
  const f=t-138
  if(j===0)return [
    track(t,[[135,107,-19],[137,69,-19],[138.28,49,-11],[139.37,42.8],[140.86,69,17],[142.11,89,11],[143,93],[144.85,65,-24]]),
    track(t,[[135,25,27],[137,79,27],[138.86,129,21],[139.37,134],[140.7,123],[142.95,157,26],[144.9,202,26]]),
    -677-62.8*f-1.09*f*f
  ]
  if(j<=2){
    const i=j-1
    return [-168-78*i-14*f+3.41*f*f+.643*f**2*Math.sin(f*.74),205+13*i+16*f+1.44*f*f,-904-52*i-69*f]
  }
  const i=j-3
  return [263+75*i+4.9*f-3.62*f*f,169-9*i+7.4*f+2.84*f*f,-962+64*i-82*f]
}
export function glide(j:number,t:number){
  const at=passage(j,t)
  const x=delta(passage(j,t+.038),passage(j,t-.038))
  const heading=unit(x)
  const lateral=unit(cross(heading,[0,1,0]))
  const vertical=cross(lateral,heading)
  const y=unit(delta(passage(j,t+.585),at))
  const z=unit(delta(at,passage(j,t-.585)))
  const turn=dot(delta(y,z),lateral)
  const bank=-Math.atan(turn*2.37)+.089*Math.sin(t*2.19+j*3.42)
  const axis=plus(mul(lateral,Math.cos(bank)),mul(vertical,Math.sin(bank)))
  const up=cross(axis,heading)
  const k=j===0?1:j%2===0?.79:1.159
  const place=(x:number,y:number,s:number):Vec=>plus(at,mul(plus(plus(mul(axis,x),mul(up,y)),mul(heading,s)),k))
  return {at,heading,axis,up,place,bank,k}
}

// Lateen sails and lacquered nacelles. Darts in the canvas billow a
// little. All ribs and stitching follow those same three-dimensional seams.
function skiff(c:C,g:Flight,t:number,j:number){
  const {at,axis,up,place,k}=glide(j,t)
  const ship=g.world(at)
  const px=g.f*k/ship.z
  const side=dot(delta(g.camera,at),axis)<0?-1:1
  const above=ease(-.011,.126,dot(delta(g.camera,at),up)/ship.z)
  const pt=(...p:Vec)=>g.pixel(place(...p))
  const rim='#39232a'
  const metal='#754327'
  const wt=(n:number)=>Math.max(.38,px*n)
  const stroke=(path:Path2D,w:number,h:Ink)=>{
    c.strokeStyle=h;c.lineWidth=wt(w);c.stroke(path)
  }
  const fill=(shape:Path2D,color:Ink,w:number,h:Ink)=>{
    c.fillStyle=color;c.fill(shape)
    stroke(shape,w,h)
  }
  const wing=(sign:number)=>{
    const cambre=.923+.053*Math.sin(4*t+sign*.411+j)
    const boom=(f:number):Vec=>[
      sign*(.66+7.44*f),
      .34+.153*f+1.22*Math.sin(3.283*f-.53)*cambre+.083*f*Math.sin(t*4.8),
      1.833-1.4*f-.73*f*f
    ]
    const blade=(f:number):Vec=>f===1?boom(1):[
      sign*(.74+7.36*f),
      .14+1.13*Math.sin(3.23*f-.532)*cambre-.484*(1-f)+.057*f*Math.sin(t*4.8)+.276*f*f,
      -.423-2.429*Math.sin(f*Math.PI)+.126*f
    ]
    const n=6,body=new Path2D(),seams=new Path2D(),edge=new Path2D()
    const V=(a:Vec)=>pt(...a)
    const start=V(boom(0))
    edge.moveTo(...start);body.moveTo(...start)
    for(let i=1;i<=32;i++){
      const p=V(boom(i/32))
      edge.lineTo(...p);body.lineTo(...p)
    }
    for(let i=n;i>0;i--){
      const a=blade(i/n),b=blade((i-1)/n)
      const m=plus(mul(plus(a,b),.5),[0,.27,.47])
      body.quadraticCurveTo(...V(m),...V(b))
      const d=boom(.785*(i-1)/n)
      seams.moveTo(...V(d))
      seams.quadraticCurveTo(...V(plus(mul(plus(d,b),.5),[sign*.412,.153,.318])),...V(b))
    }
    body.closePath()
    const angle=dot(up,[.192,.892,-.366])
    const vellum=angle>.51?['#f59731','#ffce5a','#fff3be','#ffe483','#fff9c0']:['#bd611a','#e39832','#ffde86','#daa44a','#ffc85a']
    fill(body,tint(c,...start,...V(boom(1)),...vellum),.062,rim)
    stroke(seams,.036,'#884c27')
    const silk=new Path2D()
    silk.moveTo(...start)
    for(let i=1;i<=12;i++)silk.lineTo(...V(boom(i/36)))
    silk.quadraticCurveTo(...pt(sign*1.79,.52,.55),...V(blade(0)))
    silk.closePath()
    fill(silk,tint(c,...V(blade(0)),...V(boom(.31)),'#701729','#e23f21','#ffa836'),.044,metal)
    stroke(edge,.183,rim);stroke(edge,.121,'#df953b')
    if(px>4)stroke(edge,.042,'#ffec9a')
    const aft=new Path2D()
    aft.moveTo(...pt(sign*.51,.25,-1.39))
    aft.quadraticCurveTo(...pt(sign*2,.58,-1.79),...pt(sign*3.18,.96,-3.734))
    aft.bezierCurveTo(...pt(sign*2.64,.53,-3.17),...pt(sign*1.4,.27,-3.16),...pt(sign*.53,.14,-3.72))
    aft.closePath()
    fill(aft,tint(c,...pt(0,0,-2),...pt(sign*3,1,-3),'#cb7d33','#ffebbb','#f4b844'),.073,rim)
  }
  const tube=(width:number,dy:number,dx:number,sections:Vec[],ink:string[])=>{
    const ring=(a:number,[distance,r,h]:Vec)=>pt(dx+width*r*Math.sin(a),dy+h+r*Math.cos(a),distance)
    const n=px>5?16:9
    const panels:{quad:Point[],z:number,i:number,index:number}[]=[]
    for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n
      for(let f=0;f<sections.length-1;f++){
        const m=sections[f],q=sections[f+1]
        const quad=[ring(a,m),ring(b,m),ring(b,q),ring(a,q)]
        const [x,y]=quad[0],[x1,y1]=quad[1],[x2,y2]=quad[2]
        if((x1-x)*(y2-y)-(y1-y)*(x2-x)>0)continue
        const depth=g.world(place(dx+width*Math.sin(a)*m[1],dy+m[2]+m[1]*Math.cos(a),m[0])).z
        panels.push({quad,z:depth,i,index:f})
      }
    }
    panels.sort((a,b)=>b.z-a.z)
    for(const {quad,i,index} of panels){
      const a=(i+.5)*TAU/n
      const factor=Math.cos(a)*.33+Math.sin(a)*.167
      const h=ink[index]
      pen(c,quad,h,.68,h)
      pen(c,quad,factor>.22?'#fffeda67':factor>.06?'#ffab5840':factor<-.187?'#1d102284':'#130f252c')
    }
    if(px>6){
      for(const s of [0,1,sections.length-2]){
        const h=new Path2D()
        for(let i=0;i<=n;i++)h.lineTo(...ring(TAU*i/n,sections[s]))
        stroke(h,.031,metal)
      }
    }
  }
  // Carvel-built stern, gold cap rail, two inset engine bells and a
  // tapering keel. We see the burnished underside until the craft banks.
  const power=c.globalAlpha
  if(j===0){
    c.save()
    for(const dir of [-1,1]){
      let last=pt(1.137*dir,-.274,-3.188)
      for(let i=0;i<=24;i++){
        const f=i/24
        const tail=glide(j,t-f*(.217+.268*ease(139,142,t)))
        const b=g.world(tail.place(dir*(1.137+.126*f),-.274+.25*f*f,-3.188))
        if(b.z<=3)break
        const next:Point=[b.x,b.y]
        const w=Math.max(.642,g.f*(1-f*.611)*.094/b.z)
        c.globalCompositeOperation='source-over'
        c.globalAlpha=power*(1-f)**1.33
        line(c,next,last,w*1.21,'#d46e26')
        c.globalCompositeOperation='screen'
        line(c,next,last,w,'#ffffc1')
        halo(c,...next,4.9*w,4.9*w)
        last=next
      }
    }
    c.restore()
  }
  wing(-side)
  tube(1.32,0,0,[[-3.561,.277,.16],[-3.4,.438,.157],[-3,.57,.093],[-2.39,.866,.02],[-1,.943,-.092],
    [.72,.838,-.07],[2.75,.516,.152],[4.43,.058,.58]],['#edb04d','#3d2825','#a46432','#fbdf9c','#ede2c6','#f7db9b','#c37730'])
  const pinstripe=(u:number,dy:number,color:string,d:number)=>{
    const p=new Path2D()
    p.moveTo(...pt(0,.58,4.43))
    p.bezierCurveTo(...pt(u*1.82,dy,1.73),...pt(u*1.55,dy*.6,-2.17),...pt(0,.24,-3.62))
    stroke(p,d,color)
  }
  dissolve(c,above,()=>pinstripe(-side,.327,metal,.154))
  pinstripe(side,.327,rim,.194)
  pinstripe(side,.327,'#efb243',.093)
  dissolve(c,above,()=>{
    const cabin=new Path2D()
    cabin.moveTo(...pt(0,.653,3.244))
    cabin.bezierCurveTo(...pt(.94,1.13,1.53),...pt(.94,1.29,-2),...pt(0,.972,-2.62))
    cabin.bezierCurveTo(...pt(-.94,1.21,-2),...pt(-.94,1.13,1.73),...pt(0,.653,3.244))
    fill(cabin,tint(c,...pt(.6,1.2,0),...pt(-.6,1.2,0),'#6d392a','#47899f','#334867','#2b273a'),.096,metal)
  })
  const fin=new Path2D()
  fin.moveTo(...pt(0,.456,-.716))
  fin.quadraticCurveTo(...pt(0,1.697,-1.62),...pt(0,2.061,-3.743))
  fin.quadraticCurveTo(...pt(0,.997,-2.641),...pt(0,.356,-3.948))
  fin.closePath()
  fill(fin,tint(c,...pt(0,1.818,-3.25),...pt(0,.39,-3.22),'#ffd870','#d44120','#85112a'),.104,rim)
  wing(side)
  for(const u of [-side,side]){
    const x=1.137*u
    const d=pt(x,-.274,-3.11)
    tube(.999,-.274,x,[[-3.16,.348,0],[-2.853,.43,0],[-2.7,.431,0],[-2.14,.379,0],[-1.99,.411,0],[-1.064,.021,.29]],
      ['#9c5d29','#ffca63','#655653','#dca552','#896740'])
    const exhaust=new Path2D()
    for(let i=0;i<20;i++){
      const a=TAU*i/20
      exhaust.lineTo(...pt(x+.345*Math.cos(a),-.274+.345*Math.sin(a),-3.188))
    }
    exhaust.closePath()
    fill(exhaust,'#ffcd68',.091,rim)
    c.save()
    c.globalCompositeOperation='screen'
    halo(c,...d,px*1.759,px*1.12)
    halo(c,...d,px*.556,px*.548,'white')
    c.restore()
  }
}
export function flotilla(c:C,v:View,t:number,g:Flight){
  if(t<135.29)return
  c.save()
  c.lineJoin='round';c.lineCap='round'
  for(const j of [3,4,2,1,0]){
    const {at,k}=glide(j,t),p=g.world(at)
    if(p.z<9)continue
    const box=11*g.f*k/p.z
    if(p.x< -box||p.x>v.w+box||p.y< -box||p.y>v.h+box)continue
    const life=j===0?1:windowed(t,135.31+.23*j,136.5+.32*j,145,146)*.79
    dissolve(c,life,()=>skiff(c,g,t,j))
  }
  c.restore()
}
