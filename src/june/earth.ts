import {type C,type Point,ease,oval,paint,pulse,sheet,spot,tint,windowed,TAU} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import land from './land.json' with {type:'json'}

// Natural Earth 1:110m land polygons, public domain. The source rings
// in land.json store each longitude and latitude in hundredths of a
// degree. Keep polar and dateline contours as separate paths.
const rad=Math.PI/180
export const radius=181
const coast=land.map(ring=>{
  const path=[]
  let min=180,max=-180
  for(let n=0;n<ring.length;n+=2){
    const lon=ring[n]/100,lat=ring[n+1]*.01*rad
    min=Math.min(min,lon);max=Math.max(max,lon)
    path.push({lon,x:Math.cos(lat)*radius,y:-Math.sin(lat)*radius})
  }
  return {path,min,max}
})
export const capitals=[
  [174.78,-41.28,79.49],[149.13,-35.28,80.15],[-.13,51.51,82.24],
  [-75.69,45.41,83.06],[-77.04,38.91,83.42]
] as const
export const spin=(t:number)=>179-238*ease(78.42,84.11,t)+28*ease(84.11,91.16,t)
export function project(lon:number,lat:number,turn:number){
  const a=(lon-turn)*rad,b=lat*rad
  return {x:radius*Math.sin(a)*Math.cos(b),y:-radius*Math.sin(b),z:Math.cos(a)*Math.cos(b)}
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
let crosshatch:HTMLCanvasElement
function grain(c:C){
  if(!crosshatch){
    const s=sheet(826,826)
    s.lineWidth=.77
    for(let i=-200;i<419;i++){
      s.beginPath();s.moveTo(0,4*i);s.lineTo(826,4*i+826)
      s.strokeStyle=i%3===0?'#fff1ce35':'#310f1b30';s.stroke()
    }
    for(let k=0;k<22366;k++){
      const x=rand(2*k+3)*825,y=rand(2*k+5.21)*825,size=rand(3.749*k)*2.44
      s.fillStyle=k%2?'#ffe6a451':'#0c183d62';s.fillRect(x,y,size,size)
    }
    crosshatch=s.canvas
  }
  c.drawImage(crosshatch,-182,-182,364,364)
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

function ports(c:C,turn:number,alarm:number){
  // Distribute the etched points over land with an equal-area sequence.
  // Their longitudes rotate with the coastline, including at the limb.
  const dots=[new Path2D(),new Path2D()]
  for(let i=1;i<1840;i++){
    const a=mod(i*137.507764-turn+180,360)-180
    if(a< -90||a>90)continue
    const y=radius*(i/920-1),x=Math.sqrt(radius**2-y*y)*Math.sin(rad*a)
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
    const {x,y,z}=project(lon,lat,turn)
    if(z<.04)continue
    c.globalAlpha=z*(1-.46*alarm)
    oval(c,x,y,1.57,1.57,'#fef9ab')
    spot(c,x,y,6.9,6.9,'#ffd581dd','#ff843a00')
  }
  c.restore()
}

function warnings(c:C,t:number,turn:number){
  c.save();c.globalCompositeOperation='screen'
  for(const [lon,lat,at] of capitals){
    const {x,y,z}=project(lon,lat,turn)
    if(z<=0||t<=at-.3||t>=84.47)continue
    c.save();c.translate(x,y)
    const u=windowed(t,at-.29,at,83.81,84.37)*ease(0,.16,z)
    const intensity=pulse(t,at,.188)
    c.globalAlpha=u
    spot(c,0,0,24+21*intensity,24+21*intensity,'#ffc758','#ff5319b4','#ff380300')
    oval(c,0,0,4,4,'#ffb054');oval(c,0,0,2.5,2.5,'#fff6a5')
    for(const d of [0,.436,.852]){
      const f=(t-at+.106-d)/.87
      if(f<=0||f>=1)continue
      const r=4+47*f
      c.globalAlpha=u*(1-f)**1.43
      oval(c,0,0,r,r,'#ff240909',0,1.47,'#ffac5e')
    }
    c.restore()
  }
  c.restore()
}

export function earth(c:C,t:number,turn=spin(t)){
  const alarm=windowed(t,78.4,79.12,83.58,84.51)
  c.save()
  const mask=oval(c,0,0,radius,radius,tint(c,-52,-189,25,166,'#257080','#14465a','#15394e','#092438','#081d31'),0,2.85,'#241923')
  c.clip(mask)
  spot(c,-77,-86,197,182,'#539fb080','#1b555827','#00162c00')
  const continents=atlas(turn)
  c.save()
  c.fillStyle=tint(c,-121,-168,114,128,'#bdd5ba','#7ab49e','#46817b','#3c796d','#367772','#1b504e')
  c.fill(continents,'evenodd')
  c.clip(continents,'evenodd')
  c.lineJoin='round'
  paint(c,continents,null,4.28,'#061e38b4')
  paint(c,continents,null,1.94,'#b7b37a')
  grain(c)
  ports(c,turn,alarm)
  c.restore()
  grid(c,turn)
  const shade=c.createRadialGradient(-42,-61,55,-14,-19,208)
  for(const [n,v] of [[0,'#fff69e0f'],[.62,'#00143c33'],[.81,'#00102690'],[.935,'#000719b1'],[1,'#81f6ffab']] as const)shade.addColorStop(n,v)
  c.fillStyle=shade;c.fillRect(-182,-182,364,364)
  warnings(c,t,turn)
  c.save();c.globalCompositeOperation='screen'
  const glint=paint(c,'M-167 -63Q-110 -185 8 -173Q-53 -159 -93 -114Q-146 -82 -167 -63Z',tint(c,-136,-155,-95,-81,'#ffefb070','#d0ffff08'))
  c.clip(glint)
  paint(c,'M-142 -103L-12 -211 M-171 -99L-37 -214',null,15,'#fff6c928')
  c.restore()
  c.restore()
  oval(c,0,0,179.1,179.1,'#00000000',0,2.22,tint(c,-172,-45,162,55,'#ffedd98b','#ffdf8ac2','#2f515171','#7cefff90'))
}
