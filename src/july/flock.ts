import {type C,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {Glider,drawGlider} from '../january/glider.ts'

const flock:Glider[]=[]

// Reuse the folded January planes and their banked 3D flight paths. Form
// the first wave over the railway and let a last red plane lead the turn.
export function launch(){
  if(flock.length)return
  for(let i=0;i<34;i++){
    const e=rand(i*7+4),v=rand(i*23+36)
    const begin=76.55+1.73*e,depth=2400+v*709
    const x=395+174*rand(i+41)
    const y=136+73*v
    const left=i%2===0
    const finish=begin+1.5+1.34*rand(11.15*i)
    const time=(k:number)=>mix(begin,finish,k)
    const s=left?-1:1
    const reach=73+259*rand(i+2)
    const top=8+104*rand(i+93)
    flock.push(new Glider(i+1,[
      [begin,x,y,depth],
      [time(.27),x+s*63,y-23-40*e,depth*.69],
      [time(.52),x+s*reach*.65,top+41,1079],
      [time(.81),x+s*reach,top-11*e,604],
      [finish,x+s*(449+reach),-151-47*e,230]
    ],24+26*rand(8*i+23)))
  }
  flock.push(new Glider(0,[
    [77.62,431,159,1870],[78.19,470,120,1329],[78.83,583,118,960],
    [79.22,661,130,690],[79.79,715,71,512],[80.45,1066,-162,251]
  ],73))
}

// The flight goes on across the seam between the two months. Its clock is
// July's inside the glass, where August begins on 80.
export function flight(c:C,q:number){
  if(q>81.6)return
  launch()
  const planes=flock.flatMap(g=>g.pose(q)??[]).sort((a,b)=>a.position.z-b.position.z)
  for(const p of planes)drawGlider(c,p)
}
