import {type C,spot,oval,ease,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {Glider,drawGlider,origin,type Pose,type Knot} from './glider.ts'
import {Delivery} from './delivery.ts'

export const flockSize=100
// The open sash hangs inside the room, and the sky ends at its frame.
export const jamb=773
export function routes(width:number,height:number,small:boolean){
  // Block the flight in the camera's frustum. Each key gives a sightline
  // and distance to the eye. The nose follows the actual spatial velocity.
  const left=(small?564:500+(1000-width)*.21)-width*.5,right=left+width
  const top=562.5-height
  const sky=small?Math.min(151,top+height*.303):top+65
  const launch=small?left+width*.18:Math.max(left+width*.166,170)
  const bend=small?left+width*.23:Math.max(405,left+width*.402)
  const elbow=small?left+width*.43:left+width*.524
  const xout=right+199
  const initial:Knot[]=[
    [.21,505,475,848],[.65,392+(small?48:0),422,668],[1.25,launch+32,339,441],
    [1.71,launch,281,523],[2.27,bend-32,232,669],
    [2.88,elbow,sky+77,730],[3.56,left+.627*width,sky+3,841],
    [4.29,left+.834*width,sky-18,1040],[4.95,xout,sky-47,1320]
  ]
  // In portrait there is open sky over the city. Let the planes climb
  // through it before rolling away, keeping the flight clear of the headline.
  if(small){
    initial[3][2]=mix(337,sky,.23)
    initial[4][2]=mix(337,sky,.54)
    initial[5][2]=mix(337,sky,.83)
  }
  const flock=[new Glider(0,initial,99)]
  const curve=(i:number)=>{
    const rank=(i-1)/(flockSize-5)
    const side=rand(i*13.76)*2-1
    const e=rand(i+3.52),d=rand(i+.91),l=rand(i*7.98)*2-1
    const delay=.42+3.32*rank+.087*rand(i*16.83)
    const duration=(4.26+rand(i)*.53)*(1-rank*.555)
    const near=rand(i+9.44)>.884
    const exitPoint=small?left+width*.36:left+width*.54
    const center=small?left+width*.211:Math.max(381,bend-64)
    const first=small?left+151:386
    const z=near?906+e*135:1420+e*695
    const path:Knot[]=[
      [0,505+side*32,477+8*l,853-38*d],
      [.143,first+31+68*side,418+17*l,972+159*e],
      [.301,center+87*side,mix(397,sky,.27)+19*l,z*.77],
      [.454,center+18+83*side,mix(397,sky,.505)+24*l,z],
      [.596,exitPoint+49*side,mix(397,sky,.783)+28*l,z*(1+.13*d)],
      [.765,left+width*(.714+.038*side),sky+19+48*l,z*(1.18+.35*d)],
      [1,xout,sky-100+112*l,z*1.71]
    ]
    // A wider flight line for each row in the formation. Keep the inside
    // of the turn clear of the copy even on square tablet viewports.
    for(const key of path){
      if(!small){
        const safe=left+width*.445+19+43*e
        const avoid=1-ease(185,273,key[2]-top)
        key[1]=mix(key[1],Math.max(key[1],safe),avoid)
      }
      key[0]=delay+duration*key[0]
    }
    return new Glider(i,path,near?55:38+14*e)
  }
  for(let i=1;i<=96;i++)flock.push(curve(i))
  // Three sheets pass close enough to see the paper's doubled edge and
  // the valley fold below it. They fly out past the lens, never fading in place.
  for(let j=0;j<3;j++){
    const delay=1.33+.731*j
    const path:Knot[]=[
      [delay,511,473,833],[delay+.38,429,430+17*j,659],
      [delay+.95,launch+53,398+49*j,413],[delay+1.41,left-218,263+112*j,197]
    ]
    flock.push(new Glider(97+j,path,76+j*6))
  }
  // The first two scouts circle back from opposite sides. The last part
  // of each approach levels out just above the notebook before touchdown.
  const white:Knot[]=[
    [4.86,left-207,193,1649],[5.25,left-18,289,1135],[5.74,small?351:274,410,802],
    [5.98,407,470,831],[6.10,437,481,852]
  ]
  const red:Knot[]=[
    [4.99,xout,sky-36,2088],[5.31,left+.817*width,sky+19,1705],
    [5.66,small?546:556,sky+99,1392],[5.97,453,284,1089],
    [6.17,454,381,963],[6.34,482,447,895],[6.50,528,485,868]
  ]
  if(small){red[2][2]=mix(267,sky,.53);red[3][2]=mix(321,sky,.19)}
  return {flock,returns:[new Glider(1,white,84,true),new Glider(0,red,98,true)]}
}

function light(c:C,t:number){
  const beam=ease(.22,.7,t)*(1-ease(3.94,4.68,t))
  if(beam<=0)return
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=beam
  spot(c,503,478,116,49,'#fff2ac','#ffbb3821','#ffed9d00')
  for(let i=0;i<43;i++){
    const v=(t*.75+rand(i))%1
    oval(c,503+v*(rand(i+1.24)-.51)*112+13*Math.sin(v*5),473-v*118,1.5*(1-v),2*(1-v),'#ffe88e')
  }
  c.restore()
}
export class Squadron{
  private layout=''
  private path?:ReturnType<typeof routes>
  private paper=new Delivery()
  prepare(width:number,height:number,small:boolean){
    const key=[width.toFixed(1),height.toFixed(1),small].join('/')
    if(key===this.layout)return
    this.path=routes(width,height,small)
    this.layout=key
  }
  // The red plane that he sends off, on the picture of the desk.
  lead(t:number){
    const pose=this.path!.flock[0].pose(t)
    return pose&&origin(pose)
  }
  draw(c:C,t:number,art:HTMLCanvasElement,cx:number,cy:number,vw:number,vh:number,reduced:boolean){
    const time=reduced?3.51:t
    const poses:Pose[]=[]
    const add=(item:Glider)=>{
      const pose=item.pose(time)
      if(pose)poses.push(pose)
    }
    if(!reduced||t<6.12){
      light(c,time)
      this.path!.flock.forEach(add)
      if(!reduced)this.path!.returns.forEach(add)
    }
    poses.sort((a,b)=>a.position.z-b.position.z)
    for(const p of poses){
      const {x,y,len}=origin(p)
      if(y>399){
        const alpha=ease(399,461,y)*p.alpha*.56
        c.save();c.globalAlpha*=alpha*.82
        spot(c,x+6,Math.max(482,y+14),len*.78,12,'#3d1c0eae','#2b160700')
        c.restore()
      }
    }
    // They leave through the window, so they go behind the frame.
    c.save();c.beginPath();c.rect(jamb-3000,-3000,3000,6000);c.clip()
    for(const p of poses)drawGlider(c,p)
    c.restore()
    this.paper.draw(c,t,art,cx,cy,vw,vh,reduced)
  }
}
