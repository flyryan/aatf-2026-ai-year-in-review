import {mix,smooth,TAU} from '../stage/math.ts'
import {Build,metal,champagne,light,copper,gold,black,iron,type Surface} from './build.ts'
import {speed,type Pt} from './route.ts'
import {step} from './cues.ts'

// The June express in three dimensions. The local origin sits 2.25 m
// ahead of the lamp on the rail head. All the brass striping runs across
// the same changing section as the bodywork, including around the nose.
const enamel:Surface=[0x227965,12],teal:Surface=[0x185f51,12],jade:Surface=[0x306f58,12]
const inky=metal(0x172638),smoke=metal(0x434453),burnish=metal(0x97623a)
const windowGold:Surface=[0xffcd77,13]
const radius=1.382
export const front=2.25
const end=11.29
const quarter=Math.PI/2
const profile=[
  // height, nose, half-width, length of fairing
  [1.10,1.911,1.357,2.06],[1.29,1.966,1.382,2.09],
  [1.68,2.072,1.382,2.028],[2.1,2.195,1.382,1.981],
  [2.35,2.285,1.373,1.947],[2.55,2.367,1.343,1.917],
  [2.72,2.455,1.317,1.896],[2.91,2.551,1.291,1.857],
  [3.14,2.712,1.252,1.823],[3.35,2.923,1.178,1.743],
  [3.51,3.132,1.131,1.662],[3.68,3.378,1.049,1.581],
  [3.808,3.621,.969,1.545],[3.916,3.88,.857,1.498],
  [3.989,4.163,.728,1.46],[4.042,4.485,.54,1.31],
  [4.078,4.898,.304,1.19],[4.098,5.211,.003,1.1]
]
function section(y:number){
  let i=1
  while(y>profile[i][0]&&i<profile.length-1)i++
  const a=profile[i-1],b=profile[i]
  const u=(y-a[0])/(b[0]-a[0])
  return [mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3],b[3],u)]
}
function nose(y:number,a:number,offset=0):Pt{
  const [z,r,d]=section(y)
  return [(r+offset)*Math.sin(a),y,z+d-(d+offset)*Math.cos(a)]
}
function side(y:number,z:number,dir:number,offset=0):Pt{
  return [dir*(section(y)[1]+offset),y,z]
}

// Wrap continuously from one flat flank to the other with normals
// interpolated from the neighbouring stations in the loft.
function shell(b:Build){
  const width=46
  const at=(y:number,i:number):Pt=>nose(y,quarter*(2*i/width-1))
  const first=b.xyz.length/3
  for(let j=0;j<profile.length;j++)for(let i=0;i<=width;i++){
    const h=profile[j][0]
    const p=at(h,i),l=at(h,Math.max(0,i-1)),r=at(h,Math.min(width,i+1))
    const a=at(h-.014,i),e=at(h+.014,i)
    const x=r[0]-l[0],z=r[2]-l[2]
    const normal:Pt=[.028*z,(e[2]-a[2])*x-(e[0]-a[0])*z,-.028*x]
    const k=Math.hypot(...normal)
    b.vertex(p,normal.map(q=>q/k) as Pt,enamel,i/width,h)
    if(j>0&&i>0){
      const p=first+j*(width+1)+i,a=p-width-1
      b.indices.push(a-1,p-1,p,p,a,a-1)
    }
  }
  for(let j=1;j<profile.length;j++){
    const y0=profile[j-1][0],y1=profile[j][0]
    for(const dir of [-1,1]){
      const flank=(h:number,k:number):Pt=>{
        if(!k)return nose(h,quarter*dir)
        const z=[0,6.006,6.277,6.61,end][k]+(k<4?smooth(3.55,4.098,h):0)
        const rise=[0,.182,.394,.507,.507][k]
        const y=h+rise*(1-smooth(1.1,1.981,h))
        return side(y,z,dir)
      }
      const lf=(h:number,k:number)=>flank(h,dir>0?k:4-k)
      const base=b.xyz.length/3
      for(const k of [0,1,2,3,4]){
        for(const y of [y0,y1]){
          const p=lf(y,k)
          const dy=(section(y+.009)[1]-section(y-.009)[1])/.018
          const len=Math.hypot(1,dy)
          b.vertex(p,[dir/len,-dy/len,0],enamel,k/4,y)
        }
        const p=base+2*k
        if(k)b.indices.push(p,p-2,p-1,p,p-1,p+1)
      }
    }
    b.face(side(y0,end,-1),side(y0,end,1),side(y1,end,1),side(y1,end,-1),teal)
  }
}

function line(b:Build,y:number,lift:number,h:number,last:number,s:Surface,offset=.036){
  const at=(a:number):Pt=>nose(y+lift*smooth(.01,quarter,a),a,offset)
  for(const dir of [-1,1]){
    const scale=(p:Pt):Pt=>[dir*p[0],p[1],p[2]]
    const line:Pt[]=[]
    for(let i=0;i<=19;i++)line.push(scale(at(quarter*i/19)))
    let level=y+lift
    for(let v=line[19][2]+.161;v<last;v+=.258){
      level=y+lift+.131*smooth(4.12,5.97,v)*Number(lift>0)
      line.push(side(level,v,dir,offset))
    }
    line.push(side(level,last,dir,offset))
    b.wire(line,h,s,7)
    b.bead(...line.at(-1)!,h,h,h,s,6,4)
  }
}

function glass(b:Build,a:number,c:number,dir:number,curve=true){
  // Follow the fairing exactly. The corners, brass, and rubber gasket
  // belong to a single pane, so the far edge never slides over the glass.
  const low=3.356,high=3.804
  const patch=(u:number,y:number):Pt=>{
    const v=mix(a,c,u)
    return curve?nose(y,v*dir,.022):side(y,v,dir,.022)
  }
  const heights=[low,3.51,3.68,high],n=12
  const pane:Surface=[0xffc565,16,(c-a)*(curve?1.398:1.)]
  const start=b.xyz.length/3
  for(const [j,y] of heights.entries()){
    for(let i=0;i<=n;i++){
      const u=i/n,here=patch(u,y),p=patch(u-.004,y),q=patch(u+.004,y)
      const to=patch(u,y+.021),from=patch(u,y-.021)
      const dx=q[0]-p[0],dz=q[2]-p[2],dy=(to[1]-from[1])
      const normal:Pt=[dy*dz,(to[2]-from[2])*dx-(to[0]-from[0])*dz,-dy*dx]
      const k=dir/Math.hypot(...normal)
      b.vertex(here,normal.map(v=>v*k) as Pt,pane,u,1-(y-low)/(high-low))
      if(i&&j){
        const end=start+j*(n+1)+i,prev=end-n-1
        if(dir>0)b.indices.push(prev-1,end-1,end,end,prev,prev-1)
        else b.indices.push(prev-1,prev,end,end,end-1,prev-1)
      }
    }
  }
}

function lamps(b:Build){
  const y=2.72
  // Front of the glass, flare, room light and mallet all share z=2.25.
  const lamp:Surface=light(0xffd67d,15.8)
  b.rod([0,y,2.376],[0,y,2.788],.335,inky,36,.415)
  b.rod([0,y,2.331],[0,y,2.496],.323,burnish,36,.389)
  b.rod([0,y,2.305],[0,y,2.369],.307,champagne,36,.342)
  b.rod([0,y,2.296],[0,y,2.336],.26,inky,36,.263)
  b.bead(0,y,front+.084,.239,.239,.084,lamp,28,18)
  for(const dir of [-1,1]){
    const a=dir*.955
    const at=(r:number)=>nose(1.72,a,r)
    b.rod(at(.146),at(-.086),.184,gold,18,.201)
    b.bead(...runningLight(dir),.123,.115,.132,lamp,14,10)
  }
}

function rearCab(b:Build){
  b.taper(0,.854,12.108,2.815,2.573,3.705,2.816,2.573,teal,inky)
  b.box(0,1.039,12.126,2.867,.115,2.613,copper)
  b.box(0,2.26,12.126,2.884,.053,2.645,champagne)
  for(const dir of [-1,1]){
    const x=1.427*dir
    b.box(x,2.349,12.626,.041,2.261,1.107,inky)
    b.box(x+dir*.017,2.349,12.626,.053,2.171,.986,jade)
    for(const z of [12.63,11.637]){
      const p=(side:number,top:number):Pt=>[x+dir*.066,2.96+top*.457,z+side*dir*.409]
      b.face(p(1,-1),p(-1,-1),p(-1,1),p(1,1),[0xffc565,16,-.818])
    }
    for(const y of [2.03,2.521]){
      b.bead(x+dir*.061,y,12.993,.074,.072,.071,burnish,8,6)
      b.rod([x+dir*.063,y,12.993],[x+dir*.137,y,12.993],.033,gold)
    }
    b.rod([x+dir*.137,2.03,12.993],[x+dir*.137,2.521,12.993],.034,champagne)
    b.box(x,1.142,12.63,.318,.123,1.162,inky,copper)
    for(const z of [11.3,13.336]){
      b.rod([x,1.359,z],[x,3.544,z],.033,gold)
      for(const y of [1.308,2.271,3.613])b.bead(x,y,z,.053,.067,.061,champagne,8,4)
    }
  }
  for(let i=0;i<16;i++){
    const at=(i:number,z:number):Pt=>[1.552*Math.sin(Math.PI*(i/16-.5)),3.565+.622*Math.sin(Math.PI*i/16),z]
    const a=at(i,10.584),c=at(i+1,10.584),d=at(i,13.652),e=at(i+1,13.652)
    b.face(a,d,e,c,metal(0x364451))
    b.rod(d,e,.057,copper,8,.057,false)
    b.rod(a,c,.049,iron,8,.049,false)
    b.tri([0,3.535,10.587],a,c,teal)
    b.tri([0,3.535,13.65],e,d,teal)
  }
  b.box(0,3.64,13.4,2.914,.121,.43,inky)
  b.box(0,2.819,13.43,1.728,.81,.11,black)
  b.box(0,2.809,13.48,1.634,.737,.057,windowGold)
}

// Wheelbase and boiler. The driving wheels, pin and connecting rod are
// separate moving assemblies and ride on the two 1.784 m gauge rails.
function plough(b:Build){
  const n=42
  const at=(u:number,v:number,r=0):Pt=>{
    const a=u*1.38
    return [(1.295+.088*v+r)*Math.sin(a),.213+v*.938,
      1.406+v*.448+1.997-(1.997+r)*Math.cos(a)]
  }
  const rim=(v:number,offset:number)=>Array.from({length:n+1},(_,i)=>at(i/n*2-1,v,offset))
  for(let i=0;i<n;i++){
    const a=i/n*2-1,c=(i+1)/n*2-1
    b.face(at(a,0),at(a,1),at(c,1),at(c,0),teal)
    b.face(at(a,1),at(a,1,.067),at(c,1,.067),at(c,1),burnish)
  }
  b.wire(rim(.92,.027),.121,inky,10)
  b.wire(rim(.94,.086),.089,copper,10)
  b.wire(rim(1.007,.092),.058,champagne,10)
  b.wire(rim(.032,.021),.064,iron,8)
  for(const dir of [-1,1]){
    const top=at(dir,1),base=at(dir,0)
    b.face(base,[1.266*dir,.271,3.391],[1.312*dir,1.182,3.667],top,teal)
    for(let j=0;j<5;j++){
      const v=dir*(.102+.173*j)
      b.rod(at(v,.224),at(v,.701),.064,inky,9)
      b.bead(...at(v,.691),.06,.074,.069,inky,8,4)
      b.bead(...at(v,.227),.062,.074,.061,inky,8,4)
    }
  }
  b.box(0,1.091,1.711,.553,.285,.168,inky)
  b.box(0,1.094,1.627,.472,.223,.068,gold)
  b.box(0,1.094,1.57,.344,.17,.061,burnish)
}

export function runningLight(side:number):Pt{
  return nose(1.72,side*.955,.153)
}

export function locomotive(){
  const b=new Build()
  shell(b)
  b.box(0,1.065,8.107,1.484,1.076,10.471,inky)
  b.box(0,1.387,8.527,2.604,.809,6.913,black)
  line(b,1.284,.869,.101,11.21,inky,.049)
  line(b,1.295,.89,.064,11.21,champagne,.092)
  line(b,1.456,.83,.03,11.18,copper,.043)
  line(b,1.566,.92,.049,6.67,gold)
  line(b,1.85,.92,.044,6.996,gold)
  line(b,2.141,.891,.043,7.38,champagne)
  for(const dir of [-1,1]){
    glass(b,.064,.596,dir)
    glass(b,.703,1.143,dir)
    glass(b,1.245,1.527,dir)
    glass(b,5.235,5.757,dir,false)
    glass(b,5.855,6.37,dir,false)
    const x=dir*radius
    // Service rail, stanchions, fairing around the piston and vents.
    b.rod([x,3.072,5.754],[x,3.072,10.79],.044,gold)
    for(const z of [5.76,7.533,9.556,10.79]){
      b.rod([x,3.072,z],[dir*1.235,3.062,z],.078,copper)
      b.bead(x,3.073,z,.058,.069,.089,champagne,8,5)
    }
    b.rod([dir*1.012,.961,4.974],[dir*1.012,.961,5.948],.467,teal,24)
    for(const z of [5.016,5.878]){
      b.rod([dir*1.012,.961,z-.043],[dir*1.012,.961,z+.04],.496,copper,24)
    }
    b.rod([dir*1.012,.961,4.871],[dir*1.012,.961,4.975],.303,iron,18)
    b.rod([dir*1.481,.961,5.348],[dir*1.481,.961,6.01],.169,iron,18)
    b.rod([dir*1.481,.961,5.431],[dir*1.481,.961,5.859],.187,copper,18)
    b.box(dir*1.33,.961,5.471,.568,.342,.528,teal)
    b.box(dir*.88,1.341,4.562,.772,.352,2.689,teal)
    const skirt:Pt[]=[
      [x,1.12,5.36],[x,1.241,5.893],[x,1.474,6.183],[x,1.6,6.514],
      [x,1.6,10.42],[x,1.558,10.739],[x,1.391,10.86]
    ]
    b.wire(skirt,.077,inky,8)
    b.wire(skirt.map(([a,y,z])=>[a+dir*.052,y+.026,z] as Pt),.04,gold,8)
    for(let j=0;j<11;j++){
      const v=9.935+.088*j
      b.box(x,1.89,v,.035,.261,.043,black)
    }
    for(const z of [6.516,10.175]){
      for(let j=0;j<8;j++){
        const y=1.801+.247*j
        const p=side(y,z,dir,.009)
        b.bead(...p,.029,.038,.038,burnish,6,4)
      }
    }
  }
  plough(b)
  b.bead(0,4.056,7.642,.628,.162,.566,copper,24,9)
  b.bead(0,4.074,5.186,.677,.218,.922,iron,24,9)
  for(let j=0;j<4;j++)b.box(0,4.276,4.932+j*.182,.784,.072,.07,inky)
  lamps(b);rearCab(b)
  return b
}

export const wheelBase=[3.982,4.861,6.866,8.487,10.108,11.693,12.758]
// Four exhaust strokes to three quarter notes. Pick the wheel diameter
// from the speed, so it plays that rhythm without slipping on the rail.
const driver=3*step*speed/TAU
export const wheelRadius=(i:number)=>i>=2&&i<=4?driver:i<2?.392:.42

export function wheel(r:number,dir:number){
  const b=new Build()
  const at=(x:number):Pt=>[dir*x,0,0]
  const side=(x:number,w:number,k:number,s:Surface,n=28)=>{
    b.rod(at(x-w/2),at(x+w/2),k*r,s,n,k*r)
  }
  side(-.083,.042,1.034,iron)
  side(.086,.248,1,metal(0x5c6070))
  side(.208,.044,.971,champagne)
  side(.249,.064,.912,burnish)
  side(.292,.037,.839,champagne)
  side(.32,.047,.783,smoke)
  const n=r>.5?13:9
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    b.beam(at(.362),[dir*.361,r*.842*Math.cos(a),r*.842*Math.sin(a)],r*.144,.082,burnish,[1,0,0])
  }
  side(.37,.09,.314,champagne)
  side(.397,.082,.267,iron)
  side(.448,.084,.162,gold)
  if(r>.5){
    b.rod([dir*.344,0,-.33],[dir*.554,0,-.33],.105,copper,14)
  }
  return b
}
