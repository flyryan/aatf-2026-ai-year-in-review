// Each lit pane has a permanent address on one of the buildings. Its original
// facade, takeoff instant, speed and orbit can all be recovered after a seek.
export const lights = 10_000
const {sin,cos,atan,hypot,abs,floor,min,max}=Math
export const clamp=(x:number)=>min(1,max(0,x))
export function smooth(a:number,b:number,t:number) {
  const s=clamp((t-a)/(b-a))
  return s*s*(3-2*s)
}
export type Block=ReturnType<typeof district>
export function district(){
  let state=0x7159091
  const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
  const vert:number[]=[],wall:number[]=[],trim:number[]=[],index:number[]=[]
  const home:number[]=[],flight:number[]=[],variety:number[]=[]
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
    const top=center?2.5:(rand()-.54)*15-3+max(-7,j*1.4)
    const shade=.66+.47*rand()
    // Front, return walls, roof, and a stepped cornice.
    face(x-n/2,top,z,n,-85,0,n,85,shade,0)
    for(const side of [-1,1])face(x+side*n/2,top,z,0,-85,d,d,85,shade*(side<0?.74:.53),0)
    face(x-n/2,top,z,n,0,d,n,d,shade,1)
    const roof=center?1.23:.25+1.3*rand()
    face(x-n/2+.6,top+roof,z+.5,n-1.2,-roof,0,n-1.2,roof,shade,2)
    for(const side of [-1,1])face(x+side*(n/2-.6),top+roof,z+.5,0,-roof,d-1,d-1,roof,shade*(side<0?.84:.53),2)
    face(x-n/2+.6,top+roof,z+.5,n-1.2,0,d-1,n-1.2,d-1,shade*.93,1)
    if(rand()<.6){
      const antenna=rand()*2.15+1
      face(x-.02,top+roof+antenna,z+1,.055,-antenna,0,.055,antenna,.55,2)
    }
    const side=x>=0?-1:1
    for(let col=0;col<n+d;col++)for(let row=0;row<h && home.length<lights*4;row++){
      const px=col<n?x+(col+.5-n*.5):x+side*(n*.5+.014)
      const py=top-row-.5
      const pz=col<n?z-.014:z+col-n+.5
      const lead=center && row===2 && abs(px)<=2
      const distance=hypot(px,py,pz)
      // A wave of requests starts from the desk at the center and propagates
      // through the district. The flight is staggered independently later.
      const lit=lead?18:22.02+3.6*Math.log1p(distance*.32)/3.87+.39*rand()
      const lift=26.47+8.6*rand()**1.09
      home.push(px,py,pz,col<n?0:side)
      flight.push(lit,lift,rand(),rand())
      variety.push(rand(),rand(),rand(),rand())
    }
  }
  if(home.length!==4*lights)throw new Error('Incomplete district')
  return {vert,wall,trim,index,home,flight,variety}
}

// A level camera arcs past the first tower and climbs to rooftop height. The
// optical center is the same on tall screens but more floors are visible.
export function camera(t:number,aspect:number) {
  const tall=1-smooth(.6,1.28,aspect)
  const pull=smooth(21.8,27.6,t)
  const d=7.514*Math.exp(3.27*pull+.14*smooth(27.6,34,t))
  const yaw=.34*smooth(22,25.5,t)-.226*smooth(25.3,30,t)
  const height=.27*smooth(22.3,26.2,t)
  const lens=.9*(1-.12*tall*smooth(23.3,25.7,t))
  const target=.51+(.207+tall*.01)*smooth(23.2,26.5,t)+.037*smooth(26.9,30.1,t)
  const pitch=atan(height)-atan((target-.5)/(lens*aspect))
  return {x:-sin(yaw)*d,y:height*d,z:-cos(yaw)*d,
    sy:sin(yaw),cy:cos(yaw),st:sin(pitch),ct:cos(pitch),lens}
}

export function framing(t:number,aspect:number) {
  const mobile=1-smooth(.68,1.36,aspect)
  const settle=smooth(23.5,29.2,t),parallax=smooth(29.2,36,t)
  const scale=.88+.12*settle-.036*parallax
  const sx=1+.651*mobile
  return {
    center:.454+.044*settle-.012*parallax,horizon:.358+.196*settle+.084*mobile,
    cropX:Math.min(1,Math.max(.46,aspect*.5625))*scale,
    cropY:Math.min(1.27,1.778/aspect)*scale,
    x:.649-.112*mobile,y:.356+.162*mobile,
    sx,sy:Math.min(1.9,Math.max(1.216,aspect*sx))
  }
}
