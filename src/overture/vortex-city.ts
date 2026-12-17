// Each lit pane has a permanent address on one of the buildings. Its original
// facade, takeoff instant, speed and orbit can all be recovered after a seek.
export const lights = 10_000
const {sin,cos,atan,hypot,abs,floor,min,max}=Math
export const clamp=(x:number)=>min(1,max(0,x))
export function smooth(a:number,b:number,t:number) {
  const s=clamp((t-a)/(b-a))
  return s*s*(3-2*s)
}
// Per-pane speed, initial draw toward the axis, and the brief burst of speed
// on entry. The falloff's maximum slope is 1.5 / (5.61 - 1.86) = 0.4.
// Cap the pulse below 2.5 * speed so even the slowest panes keep moving in.
function stream(variation:number,speedSeed:number,depth:number,pole:number){
  const speed=.019+.159*speedSeed+(variation>=.835?.18:0)
  const draw=.302*smooth(.41,1,depth)
  const pulse=min(.21,2.3*speed)*smooth(.54,.89,abs(pole*2-1))
  return [speed,draw,pulse]
}

// The GPU uses the same parameters and easing in vortex-current.ts.
export function progress(paths:number[],i:number,age:number){
  const j=i*3
  let u=max(0,age-.52)*paths[j]+paths[j+1]*smooth(.38,1.45,age)
  u+=paths[j+2]*smooth(.25,1.52,age)*(1-smooth(1.86,5.61,age))
  return u*(1+.53*(1-smooth(.05,.95,u)))
}

export type Block=ReturnType<typeof district>
export function district(){
  let state=0x7159091
  const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
  const vert:number[]=[],wall:number[]=[],trim:number[]=[],index:number[]=[]
  const home:number[]=[],flight:number[]=[],variety:number[]=[],paths:number[]=[]
  const addresses=new Map<number,[number,number]>()
  function face(x:number,y:number,z:number,dx:number,dy:number,dz:number,w:number,h:number,c:number,kind:number) {
    const base=vert.length/3
    for(const [s,t] of [[0,0],[1,0],[0,1],[1,1]]){
      vert.push(x+dx*s,y+dy*t,z+(dy?dz*s:dz*t))
      wall.push(s*w,t*h,w,h)
      trim.push(c,kind)
    }
    index.push(base,base+2,base+1,base+1,base+2,base+3)
  }
  const homeLots:[number,number][]=[]
  for(let i=-9;i<=9;i++) for(let j=-7;j<=8;j++){
    if(j<0 && abs(i-j*.29)<1.32) continue
    homeLots.push([i,j])
  }
  // Favor the breadth of the skyline over a long, narrow avenue.
  homeLots.sort(([i,j],[p,q])=>hypot(i*.72,j)-hypot(p*.72,q))
  for(const [i,j] of homeLots){
    if(home.length===lights*4)break
    const center=i===0&&j===0
    const x=center?0:16*i+(rand()-.5)*4
    const z=center?0:15*j+(rand()-.5)*3
    const n=center?9:floor(5+5*rand()),d=center?6:floor(4+4*rand())
    const h=center?16:floor(8+8*rand())
    const top=center?2.5:(rand()-.54)*19-2+max(-7,j*1.4)
    const shade=.66+.47*rand()
    const entrance=vert.length,first=home.length
    // Front, return walls, roof, and a stepped cornice.
    face(x-n/2,top,z,n,-85,0,n,85,shade,0)
    for(const side of [-1,1])face(x+side*n/2,top,z,0,-85,d,d,85,shade*(side<0?.74:.53),0)
    face(x-n/2,top,z,n,0,d,n,d,shade,1)
    const roof=center?.85:.25+1.58*rand()
    face(x-n/2+.6,top+roof,z+.5,n-1.2,-roof,0,n-1.2,roof,shade,2)
    for(const side of [-1,1])face(x+side*(n/2-.6),top+roof,z+.5,0,-roof,d-1,d-1,roof,shade*(side<0?.84:.53),2)
    face(x-n/2+.6,top+roof,z+.5,n-1.2,0,d-1,n-1.2,d-1,shade*.93,1)
    // A few older towers have a stepped crown under their aerial.
    if(center||shade>.88){
      const roof2=center?.63:roof*.78
      const top2=top+roof+roof2
      face(x-n/2+1.36,top2,z+1,n-2.72,-roof2,0,n-2.72,roof2,shade,2)
      for(const side of [-1,1])face(x+side*(n/2-1.36),top2,z+1,0,-roof2,d-2,d-2,roof2,shade*.67,2)
      face(x-n/2+1.36,top2,z+1,n-2.72,0,d-2,n-2.72,d-2,shade,1)
    }
    if(rand()<.6){
      const antenna=rand()*2.15+1
      face(x-.0375,top+roof+antenna,z+1.45,.075,-antenna,0,.075,antenna,.55,2)
    }
    const side=x>=0?-1:1
    for(let col=0;col<n+d;col++)for(let row=0;row<h && home.length<lights*4;row++){
      const px=col<n?x+(col+.5-n*.5):x+side*(n*.5+.014)
      const floorOffset=center?row:floor((row+.72*abs(sin(col*37+i*11+j)))*(1+row*(1.28-shade)*.22))
      const py=top-floorOffset-.5
      const pz=col<n?z-.014:z+col-n+.5
      const lead=center && row===2 && abs(px)<=2
      const distance=hypot(px,py,pz)
      // A wave of requests starts from the desk at the center and propagates
      // through the district. The flight is staggered independently later.
      const lit=lead?18:22.02+3.6*Math.log1p(distance*.32)/3.87+.39*rand()
      const lift=lead?25.92+(px+2)*.072:26.35+.0095*distance+3.82*rand()**2.1
      home.push(px,py,pz,col<n?0:side)
      flight.push(lit,lift,rand(),rand())
      const bright=rand(),variation=rand(),depth=rand(),speedSeed=rand()
      variety.push(bright,variation,depth,speedSeed)
      paths.push(...stream(variation,speedSeed,depth,flight[flight.length-2]))
    }
    const corner=min(first+4*n*h,home.length)
    addresses.set(entrance,[first,corner])
    addresses.set(entrance+(side<0?12:24),[corner,home.length])
  }
  // Extend the same city grid to the horizon. Background blocks have
  // ordinary office lighting. Only the 10,000 registered panes take flight.
  const mainFaces=vert.length/12
  const filled=new Set(homeLots.slice(0,addresses.size/2).map(([i,j])=>i+','+j))
  for(let j=-11;j<23;j++)for(let i=-21;i<=21;i++) {
    if(filled.has(i+','+j)||abs(i)>12+j*.6)continue
    const lane=abs(i-.31*j)
    const lowRise=j<0&&lane<1.43
    const reach=j<0?max(-10,j*2.2):0
    const x=16*i+3*(rand()-.5),z=15*j+3*(rand()-.5)
    const n=floor(5+rand()*8),d=floor(6+rand()*6)
    // Keep the camera path above the lower blocks of the avenue.
    const top=lowRise?-19+rand()*11:-11+(rand()**2)*26+reach+(j>6?4:0)
    const shade=.5+rand()*.56
    const wall=(x0:number,y0:number,z0:number,n0:number,d0:number,k:number)=>{
      face(x0-n0/2,y0,z0,n0,-80,0,n0,80,shade,k)
      for(const side of [-1,1])face(x0+side*n0/2,y0,z0,0,-80,d0,d0,80,shade*(side<0?.73:.52),k)
      face(x0-n0/2,y0,z0,n0,0,d0,n0,d0,shade,1)
    }
    wall(x,top,z,n,d,3)
    if(j<11||top>6)wall(x,top+.46+rand()*2.76,z+.89,n-2,d-2,4)
    if(top>5&&shade>.66){
      const spike=top+3.5+rand()*4.5
      face(x-.064,spike,z+1.25,.128,top-spike,0,.128,spike-top,shade,2)
    }
  }
  face(-950,-35,-520,1900,0,1200,1900,1200,1,5)
  if(home.length!==4*lights)throw new Error('Incomplete district')
  return {vert,wall,trim,index,home,flight,variety,paths,addresses,mainFaces}
}

// The first camera pose is calibrated to the five panes on the water.
// One C1-continuous dolly clears the lower rooftops, then tilts into the sky.
export function camera(t:number,aspect:number) {
  const tall=1-smooth(.56,1.21,aspect)
  const pull=smooth(21.48,28.76,t)
  const d=7.514*Math.exp(3.39*pull+.154*smooth(26.75,37.2,t))
  const yaw=.32*smooth(22.08,25.49,t)-.194*smooth(25.05,33.3,t)
  const elevation=(.162+.118*tall)*smooth(22.61,27.86,t)
  const lens=.9*(1-.15*tall*smooth(23.3,26.7,t))
  const target=.51+(.153+.03*tall)*smooth(23.5,26.55,t)+(.203-.064*tall)*smooth(26.31,31.3,t)
  const pitch=atan(elevation)-atan((target-.5)/(lens*aspect))
  return {x:-sin(yaw)*d,y:elevation*d,z:-cos(yaw)*d,
    sy:sin(yaw),cy:cos(yaw),st:sin(pitch),ct:cos(pitch),lens}
}

// Orthogonal screen units keep orbits round as the viewport changes. The
// center holds steady while the captions are visible, then takes the stage.
export function framing(t:number,aspect:number) {
  const phone=1-smooth(1.10,1.21,aspect)
  const center=smooth(33.38,35.39,t)
  const lift=smooth(26.36,29.91,t)
  const fit=min(1,aspect*(1-.23*(1-phone)*(1-center)))
  const scale=fit*(.74+.155*lift+.049*center)
  const cam=camera(t,aspect)
  return {
    center:.51+.33*cam.sy,horizon:.5-cam.lens*aspect*cam.st/cam.ct,
    cropX:min(.9,max(.27,aspect*.5)),cropY:min(1.08,.89/aspect),
    x:.5+(.18-.18*phone)*(1-center)*(.77+.23*lift),
    y:.661+(.09*phone-.171)*lift+(.043-.108*phone)*center,
    sx:scale/aspect,sy:scale
  }
}
