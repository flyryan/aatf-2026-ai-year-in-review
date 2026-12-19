import {Glider} from '../january/glider.ts'
import {rand} from '../stage/math.ts'

const circuit=3.89
// Foreground passes keep their audio marks. The smaller ivory planes
// take alternating upper and lower lanes between them, with a different
// approach angle to the light from each side of the station.
// Each lane records the flyby in seconds, heading and height offset.
const lanes=[
  [15.886, 1, -.25],
  [13.61, -1, -1],
  [13.91, 1, -.5],
  [15.093, 1, .5],
  [13.004, -1, 1.25],
  [13.31, 1, -.25],
  [14.52, -1, -.5],
  [16.46, 1, .75],
  [14.925, 1, -.5],
  [15.29, -1, 1],
  [15.578, -1, 1.25],
  [16.17, -1, 0],
  [14.206, 1, .25],
]
const passTime=circuit*.34
const firstLaunch=lanes[4][0]-passTime
const routes:Glider[]=[]
let guide:Glider|undefined
export function mail(t:number){
  const planes=[]
  for(const [i,[pass,heading,lane]] of lanes.entries()){
    const red=i%4===0
    const launch=pass-passTime
    const lap=(t-launch)/circuit
    const dt=lap-Math.floor(lap)
    const span=(44+rand(i*6)*38)*(red||i===3||i===10?1:.82)
    const x=heading*685
    routes[i]??=new Glider(red?0:i,[
      [0,504-x,537+93*lane,414],
      [.26,490-x*.45,437+78*lane,522],
      [.57,500+x*(.19+.079*lane),356+48*lane,829],
      [.79,500+x*(.29+.083*lane),307+29*lane,1006],
      [1,500+heading*13,245,1131]
    ],span)
    const lead=i===4&&t<=firstLaunch+circuit
    if(lead){
      // Follow one red plane over the whale into its banking turn. The
      // first pass is in camera coordinates until it reaches the beacon.
      guide??=new Glider(0,[
        [0,1450,426,523],[.119,1133,293,354],[.209,931,235,393],[.271,737,191,446],
        [.36,588,163,569],[.446,502,186,658],[.538,445,235,766],[.632,464,322,872],
        [.744,542,355,942],[.897,644,287,1047],[1,664,253,1113]
      ],84)
    }
    const route=lead?guide!:routes[i],pose=route.pose(dt)
    if(pose)planes.push({i,dt,pose,route,lead})
  }
  return planes.sort((a,b)=>+a.lead-+b.lead||a.pose.position.z-b.pose.position.z)
}
