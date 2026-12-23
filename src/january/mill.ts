import {type C,type Point,type Ink,paint,oval,tint,scaled} from '../overture/paint.ts'
import type {Lens} from './lens.ts'

const ink='#3b2822',roof='#962e21',wood='#9f6038'
const Z=30,high=7.68
// The original coastal view has its windows, door and axle on different
// longitudes. The March toy is built with a single front elevation.
const coast={door:.44,window:-.36,shaft:-.19}
export const front={door:0,window:0,shaft:0}
const radius=(y:number)=>3.03-.094*y
function wall(v:Lens,a:number,y:number,extra=0){
  const r=radius(y)+extra
  return v.p(Math.sin(a)*r,y,Z-Math.cos(a)*r)
}
function polygon(c:C,points:Point[],color:Ink|null,edge:number=0,line=ink){
  const path=new Path2D()
  for(const p of points)path.lineTo(...p)
  path.closePath()
  return paint(c,path,color,edge,line)
}
function windows(c:C,v:Lens,a:number,bottom:number,height:number,half:number,door=false){
  const f=v.size(Z-2)*.037
  const at=(x:number,y:number)=>wall(v,a+x*half,bottom+y*height,.03)
  const arch=(w:number,up=0)=>[at(-w,0),at(-w,.91+up),at(-.64*w,.989+up),at(0,1.02+up),at(.64*w,.989+up),at(w,.91+up),at(w,0)]
  polygon(c,arch(1.25,.07),'#cbad83',f*.81,'#8c6347')
  if(door){
    for(let j=-3;j<=3;j++){
      const x=j*.345
      const wedge=(t:number)=>1.03-.114*t*t
      polygon(c,[at(x-.16,wedge(x-.16)),at(x+.16,wedge(x+.16)),at(x+.19,wedge(x+.19)+.126),at(x-.19,wedge(x-.19)+.126)],j%2?'#a76546':'#bb7550',f*.56)
    }
  }
  polygon(c,arch(1),door?'#633e2b':'#29282d',1.6*f)
  if(door){
    for(let i=-3;i<=3;i++){
      const path=new Path2D();path.moveTo(...at(i*.24,0));path.lineTo(...at(i*.24,.95))
      paint(c,path,null,.95*f,i===0?'#291b1c':'#402616')
    }
    for(const h of [.25,.76])polygon(c,[at(-.99,h),at(.99,h),at(.99,h+.05),at(-.99,h+.05)],'#241d1d')
    oval(c,...at(-.38,.48),2.21*f,2.3*f,'#e9ad58')
  }else {
    polygon(c,[at(-.93,.04),at(-.72,.04),at(-.72,.9),at(-.93,.89)],'#ecc383')
    polygon(c,[at(.12,.02),at(-.1,.02),at(-.1,.92),at(.12,.92)],'#665e4a')
  }
  polygon(c,[at(-1.38,-.041),at(1.38,-.041),at(1.38,.04),at(-1.38,.04)],'#e7d2af',.82*f)
}
function wallBody(c:C,v:Lens,tex:HTMLImageElement,face:typeof coast){
  const scale=v.size(Z),l=scale*.047
  const turn=Math.atan2(v.x,Z-v.z)
  const ring=(i:number,y:number)=>wall(v,turn+(i/48-.5)*2.958,y)
  const faces=Array.from({length:49},(_,i)=>i)
  const body=new Path2D()
  faces.forEach(i=>body.lineTo(...ring(i,0)))
  for(let i=48;i>=0;i--)body.lineTo(...ring(i,high))
  body.closePath()
  const [x,y]=v.p(0,0,Z),w=3.06*scale
  c.save();c.clip(body)
  c.fillStyle='#ffeac4';c.fillRect(x-w,y-10*scale,w*2,12*scale)
  // Map the limewash around the taper. Visible longitude follows the lens.
  for(let i=0;i<48;i++){
    const a=ring(i,0),b=ring(i+1,0),top=ring(i,high)
    const sx=(i/48+.009+turn*.28)*tex.width
    scaled(c,tex,Math.max(0,sx),0,tex.width/48+1,tex.height,a[0]-.8,top[1],Math.max(1,b[0]-a[0]+1.6),a[1]-top[1]+1.2)
  }
  c.fillStyle=tint(c,x-w,y,x+w,y,'#b8723461','#ffe47f26','#fffbdd21','#8a67420c','#89684879','#35415193','#1a2b3ac7')
  c.fillRect(x-w*1.1,y-11*scale,w*2.2,12*scale)
  const base=faces.map(i=>wall(v,turn+(i/48-.5)*2.958,.21+.041*Math.sin(i*2)))
  polygon(c,[...base,[x+w,y+scale],[x-w,y+scale]],'#90725b9c',l*.54,'#745035')
  windows(c,v,face.door,.01,1.79,.195,true)
  windows(c,v,face.window,3.16,.86,.092)
  windows(c,v,face.window,5.68,.81,.098)
  const shadow=faces.map(i=>wall(v,turn+(i/48-.5)*2.958,high-.37-.16*Math.sin(i*.088)))
  polygon(c,[...shadow,[x+w,y-10*scale],[x-w,y-10*scale]],'#45302a72')
  c.restore()
  paint(c,body,null,l*1.63)
  return body
}
function cap(c:C,v:Lens){
  const [x,y]=v.p(0,high,Z),s=v.size(Z),b=s*.047
  const ring=(a:number,u:number)=>{
    const radius=(1-u)*2.68+.19*Math.sin(u*Math.PI)
    return v.p(radius*Math.sin(a),high+u*2.52,Z-radius*Math.cos(a))
  }
  const wall=Array.from({length:25},(_,i)=>ring(i/24*Math.PI-Math.PI/2,0))
  polygon(c,[...wall,[x+2.46*s,y+.04*s],[x-2.46*s,y+.04*s]],tint(c,x-2.6*s,0,x+2.35*s,0,'#7d4732','#532b22','#221c20'),1.35*b)
  for(let j=7;j>=0;j--){
    const slice=j/8
    const arc=Array.from({length:31},(_,i)=>ring(i/30*Math.PI-Math.PI/2,slice))
    const back=Array.from({length:31},(_,i)=>ring(Math.PI/2-i/30*Math.PI,slice+.157))
    const material=tint(c,x-2.6*s,y,x+2.3*s,y,'#fc9766','#cc5331','#ac3425','#7a2928','#48242a')
    polygon(c,[...arc,...back],material,b*.61,'#572321')
    for(let i=1;i<29;i+=2){
      const a=-Math.PI/2+(i+j%2)*Math.PI/30
      const tile=new Path2D();tile.moveTo(...ring(a,slice));tile.lineTo(...ring(a,slice+.11))
      paint(c,tile,null,b*.49,i<12?'#ff9f585c':'#461c2582')
    }
  }
  const trim=new Path2D()
  for(const pt of wall)trim.lineTo(...pt)
  paint(c,trim,null,3.9*b,'#352123')
  c.save();c.translate(0,-1.1*b);paint(c,trim,null,1.12*b,'#f2a86b');c.restore()
  const pole=new Path2D()
  pole.moveTo(...v.p(0,9.82,30));pole.lineTo(...v.p(0,10.98,30))
  paint(c,pole,null,b*2.83,ink)
  polygon(c,[v.p(0,10.75,30),v.p(1.34,10.5,30),v.p(0,10.28,30)],roof,b)
}
function sails(c:C,v:Lens,theta:number,body:Path2D,yaw:number){
  const base=2.93,hubHeight=8.87
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const hub=(deep:number)=>v.p(sn*deep,hubHeight,Z-deep*cs)
  const k=v.size(Z-base)*.042
  const axle=new Path2D()
  axle.moveTo(...hub(1.08));axle.lineTo(...hub(base))
  paint(c,axle,null,k*11.3,ink);paint(c,axle,null,k*7.8,wood)
  // The sail frame projects both its lit face and the cast shadow.
  for(const shade of [true,false]){
    c.save()
    if(shade){c.clip(body);c.globalAlpha*=.22}
    for(let i=0;i<4;i++){
      const a=theta+i*Math.PI/2,u=Math.cos(a),r=Math.sin(a)
      const pos=(d:number,q:number,deep=0):Point=>{
        const sx=d*u-q*r,sy=d*r+q*u,z=base+deep+q*.19
        return v.p(sn*z+sx*cs+(shade?.74:0),hubHeight+sy-(shade?.78:0),Z-cs*z+sx*sn)
      }
      const strip=(x:number,y:number,end:number,b:number,col:string,outline=1)=>{
        polygon(c,[pos(x,y),pos(end,y),pos(end,b),pos(x,b)],shade?'#2e2520':col,k*outline,ink)
      }
      strip(.01,-.127,6.49,.117,'#a26942',1.5)
      strip(.7,-.33,6.33,-.12,'#bc402b',.98)
      if(shade){strip(.92,.12,6.41,1.01,ink);continue}
      strip(.12,.046,6.29,.117,'#edb978',0)
      strip(1.11,-.21,6.27,-.11,'#e4754b',0)
      for(let j=0;j<=12;j++){
        const d=.98+.455*j
        strip(d,-.02,d+.079,1.11,'#cca067',.84)
      }
      strip(.895,.532,6.561,.604,'#edc481',.94)
      strip(.92,1.009,6.56,1.11,'#a36641',1.16)
      strip(1.13,1.049,6.51,1.096,'#f7c780',0)
    }
    c.restore()
  }
  const [x,y]=hub(base+.12)
  oval(c,x,y,9.6*k,9.9*k,ink)
  oval(c,x,y-1.03*k,7.9*k,7.83*k,tint(c,x,y-8*k,x,y+6*k,'#f8c081','#824c2d'))
  oval(c,x,y,3.5*k,3.58*k,'#513528',0,k*.89)
  oval(c,x-k,y-k,k,k,'#ffe4af')
}
export function mill(c:C,v:Lens,texture:HTMLImageElement,rotation:number,face=coast){
  const body=wallBody(c,v,texture,face)
  cap(c,v)
  sails(c,v,rotation,body,face.shaft)
}
