import {type C,type Point,ease,oval,paint,sheet,spot,tint,windowed,TAU} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import land from './land.json' with {type:'json'}
import {early} from '../overture/early.ts'

// Natural Earth 1:110m land polygons, public domain. The source rings
// in land.json store each longitude and latitude in hundredths of a
// degree. Keep polar and dateline contours as separate paths.
const rad=Math.PI/180
export const radius=181
const coast=land.map(ring=>{
  const path=[],solid:number[]=[]
  let min=180,max=-180
  for(let n=0;n<ring.length;n+=2){
    const lon=ring[n]/100,lat=ring[n+1]*.01*rad
    min=Math.min(min,lon);max=Math.max(max,lon)
    path.push({lon,x:Math.cos(lat)*radius,y:-Math.sin(lat)*radius})
    solid.push(Math.cos(lat)*Math.sin(lon*rad),Math.sin(lat),Math.cos(lat)*Math.cos(lon*rad))
  }
  return {path,solid,min,max}
})
export const capitals=[
  [174.78,-41.28,79.49,'NEW ZEALAND'],[149.13,-35.28,80.15,'AUSTRALIA'],[-.13,51.51,82.24,'UK'],
  [-75.69,45.41,83.06,'CANADA'],[-77.04,38.91,83.42,'US']
] as const
export const spin=(t:number)=>179-238*ease(78.42,84.11,t)+28*ease(84.11,91.16,t)
// June's warning tips the globe towards us, until North America and Britain
// stand above its middle. July and November look at the equator.
export const lift=(t:number)=>30*ease(82,84.5,t)
export function project(lon:number,lat:number,turn:number,pitch=0){
  const a=(lon-turn)*rad,b=lat*rad,p=pitch*rad
  const near=Math.cos(a)*Math.cos(b),high=Math.sin(b)
  return {x:radius*Math.sin(a)*Math.cos(b),y:-radius*(high*Math.cos(p)-near*Math.sin(p)),z:near*Math.cos(p)+high*Math.sin(p)}
}
export const lean=.243,letter=16
const sides:Record<string,[number,number]>={'NEW ZEALAND':[-1,1],AUSTRALIA:[-1,-5],UK:[-1,13],CANADA:[1,9],US:[-1,11]}
// The name stands upright beside its light and is gone before it could touch
// the edge of the globe.
export function nameplate(name:string,x:number,y:number,z:number){
  const [side,dy]=sides[name],wide=name.length*.6*letter
  const u=x*Math.cos(lean)-y*Math.sin(lean)+side*11,v=x*Math.sin(lean)+y*Math.cos(lean)+dy
  const reach=Math.max(...[u,u+side*wide].flatMap(a=>[v-.76*letter,v+2].map(b=>Math.hypot(a,b))))
  return {u,v,side,wide,reach,alpha:(1-ease(157,171,reach))*ease(.08*radius,.3*radius,z)}
}
// The same coasts seen from above the equator. What lies beyond the limb is
// drawn along it, so every coast stays closed and nothing crosses the ocean.
function tilted(turn:number,pitch:number){
  const shape=new Path2D()
  const s=Math.sin(turn*rad),k=Math.cos(turn*rad),sp=Math.sin(pitch*rad),cp=Math.cos(pitch*rad)
  for(const {solid} of coast){
    const points:number[]=[]
    let front=false,last=NaN
    for(let i=0;i<solid.length;i+=3){
      const near=solid[i]*s+solid[i+2]*k,high=solid[i+1]
      let x=solid[i]*k-solid[i+2]*s,y=near*sp-high*cp
      if(near*cp+high*sp>=0){front=true;last=NaN}
      else{
        const angle=Math.atan2(y,x)
        let step=angle-last
        step-=TAU*Math.round(step/TAU)
        for(let n=Math.floor(Math.abs(step)/.1),j=1;j<=n;j++){
          const q=last+step*j/(n+1);points.push(Math.cos(q),Math.sin(q))
        }
        x=Math.cos(angle);y=Math.sin(angle);last=angle
      }
      points.push(x,y)
    }
    if(!front)continue
    for(let i=0;i<points.length;i+=2)if(i)shape.lineTo(points[i]*radius,points[i+1]*radius);else shape.moveTo(points[i]*radius,points[i+1]*radius)
    shape.closePath()
  }
  return shape
}
function atlas(turn:number){
  const shape=new Path2D()
  for(const slab of [-360,0,360]){
    const start=turn+slab
    for(const {path,min,max} of coast){
      if(min>start+90||max<start-90)continue
      // A meridian on the far hemisphere runs along the limb. Clamping
      // its visible contour prevents a coast drawing across the ocean.
      let first=true
      for(const p of path){
        const a=p.lon-start
        const x=p.x*(a<=-90?-1:a>=90?1:Math.sin(a*rad))
        if(first){shape.moveTo(x,p.y);first=false}else shape.lineTo(x,p.y)
      }
      shape.closePath()
    }
  }
  return shape
}
// 23,000 strokes, laid down before the globe comes on.
export const weave=early(function*(){
  const s=sheet(826,826)
  s.lineWidth=.77
  for(let i=-200;i<419;i++){
    s.beginPath();s.moveTo(0,4*i);s.lineTo(826,4*i+826)
    s.strokeStyle=i%3===0?'#fff1ce35':'#310f1b30';s.stroke()
  }
  for(let k=0;k<22366;k++){
    if(k%1500===0)yield
    const x=rand(2*k+3)*825,y=rand(2*k+5.21)*825,size=rand(3.749*k)*2.44
    s.fillStyle=k%2?'#ffe6a451':'#0c183d62';s.fillRect(x,y,size,size)
  }
  return s.canvas
},undefined,'june','july','november')
function grain(c:C){
  c.drawImage(weave.get(''),-182,-182,364,364)
}
function tiltedGrid(c:C,turn:number,pitch:number){
  const p=new Path2D(),sp=Math.sin(pitch*rad),cp=Math.cos(pitch*rad)
  const parallel=(path:Path2D,lat:number)=>{
    const a=Math.sin(lat*rad),b=Math.cos(lat*rad),edge=Math.acos(Math.max(-1,Math.min(1,-a*sp/(b*cp))))
    if(edge<.01)return
    path.moveTo(radius*b*Math.sin(edge),radius*(b*sp*Math.cos(edge)-a*cp))
    path.ellipse(0,-radius*a*cp,radius*b,radius*b*sp,0,Math.PI/2-edge,Math.PI/2+edge)
  }
  for(let i=-75;i<90;i+=15)parallel(p,i)
  for(let lon=0;lon<360;lon+=15){
    let drawn=false
    for(let lat=-90;lat<=90;lat+=7.5){
      const {x,y,z}=project(lon,lat,turn,pitch)
      if(z<0){drawn=false;continue}
      if(drawn)p.lineTo(x,y);else p.moveTo(x,y)
      drawn=true
    }
  }
  paint(c,p,null,.67,'#e8e0ae79')
  const equator=new Path2D();parallel(equator,0)
  paint(c,equator,null,1.13,'#fff3b2a1')
}
function grid(c:C,turn:number){
  const p=new Path2D()
  for(let i=-75;i<90;i+=15){
    const y=radius*Math.sin(rad*i),w=radius*Math.cos(rad*i)
    p.moveTo(-w,y);p.lineTo(w,y)
  }
  for(let lon=-90+mod(-turn,15);lon<90;lon+=15){
    const width=radius*Math.sin(lon*rad)
    p.moveTo(0,-radius)
    p.bezierCurveTo(.552285*width,-radius,width,-radius*.552285,width,0)
    p.bezierCurveTo(width,radius*.552285,.552285*width,radius,0,radius)
  }
  paint(c,p,null,.67,'#e8e0ae79')
  paint(c,'M-181 0H181',null,1.13,'#fff3b2a1')
}

function ports(c:C,turn:number,alarm:number,pitch:number,lights:number){
  // Distribute the etched points over land with an equal-area sequence.
  // Their longitudes rotate with the coastline, including at the limb.
  const dots=[new Path2D(),new Path2D()]
  for(let i=1;i<1840;i++){
    const a=mod(i*137.507764-turn+180,360)-180
    if(!pitch&&(a< -90||a>90))continue
    let y=radius*(i/920-1)
    const wide=Math.sqrt(radius**2-y*y),x=wide*Math.sin(rad*a)
    if(pitch){
      const near=wide*Math.cos(rad*a),sp=Math.sin(pitch*rad),cp=Math.cos(pitch*rad)
      if(near*cp-y*sp<0)continue
      y=y*cp+near*sp
    }
    const size=.45+1.04*rand(i*11.232)
    dots[+(i%5===0)].rect(x-.5*size,y-.5*size,size,size)
  }
  c.fillStyle='#b2f8d379';c.fill(dots[0])
  c.fillStyle='#efffc6c6';c.fill(dots[1])
  c.save();c.globalCompositeOperation='screen'
  const cities:Point[]=[[12.48,41.89],[2.3,48.87],[38.7,9.03],[10.51,59.9],[28.97,41],[31.23,30],[100.5,13.8],
    [-122.4,37.7],[-99.1,19.4],[-43,-22.9],[-3.71,40.42],[121.51,25.04],[139.7,35.68],[116.4,39.91],
    [103.8,1.3],[72.8,19.1],[18.42,-33.9],[-73.95,40.73],[-46.6,-23.5],[3.4,6.45],[-122.9,49.2],[-58.4,-34.5]]
  for(const [lon,lat] of cities){
    const {x,y,z}=project(lon,lat,turn,pitch)
    if(z<.04)continue
    // The cities go dark for June's warning, or one could pass for an attack.
    c.globalAlpha=z*(1-alarm)*lights
    oval(c,x,y,1.57,1.57,'#fef9ab')
    spot(c,x,y,6.9,6.9,'#ffd581dd','#ff843a00')
  }
  c.restore()
}

export function earth(c:C,t:number,turn=spin(t),pitch=0,lights=1){
  const alarm=windowed(t,78.4,79.12,90.3,90.9)
  c.save()
  const mask=oval(c,0,0,radius,radius,tint(c,-52,-189,25,166,'#257080','#14465a','#15394e','#092438','#081d31'),0,2.85,'#241923')
  c.clip(mask)
  spot(c,-77,-86,197,182,'#539fb080','#1b555827','#00162c00')
  const continents=pitch?tilted(turn,pitch):atlas(turn)
  c.save()
  c.fillStyle=tint(c,-121,-168,114,128,'#bdd5ba','#7ab49e','#46817b','#3c796d','#367772','#1b504e')
  c.fill(continents,'evenodd')
  c.clip(continents,'evenodd')
  c.lineJoin='round'
  paint(c,continents,null,4.28,'#061e38b4')
  paint(c,continents,null,1.94,'#b7b37a')
  grain(c)
  ports(c,turn,alarm,pitch,lights)
  c.restore()
  if(pitch)tiltedGrid(c,turn,pitch);else grid(c,turn)
  const shade=c.createRadialGradient(-42,-61,55,-14,-19,208)
  for(const [n,v] of [[0,'#fff69e0f'],[.62,'#00143c33'],[.81,'#00102690'],[.935,'#000719b1'],[1,'#81f6ffab']] as const)shade.addColorStop(n,v)
  c.fillStyle=shade;c.fillRect(-182,-182,364,364)
  c.save();c.globalCompositeOperation='screen'
  const glint=paint(c,'M-167 -63Q-110 -185 8 -173Q-53 -159 -93 -114Q-146 -82 -167 -63Z',tint(c,-136,-155,-95,-81,'#ffefb070','#d0ffff08'))
  c.clip(glint)
  paint(c,'M-142 -103L-12 -211 M-171 -99L-37 -214',null,15,'#fff6c928')
  c.restore()
  c.restore()
  oval(c,0,0,179.1,179.1,'#00000000',0,2.22,tint(c,-172,-45,162,55,'#ffedd98b','#ffdf8ac2','#2f515171','#7cefff90'))
}
