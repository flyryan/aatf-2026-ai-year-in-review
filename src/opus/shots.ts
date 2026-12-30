import {Vector3} from 'three'
import {mix} from '../stage/math.ts'
import type {View} from './stage.ts'
import type {Look} from './lens.ts'
import type {Frame,Cel} from './room.ts'
import {bump,ramp,track} from './clock.ts'
import {road} from './land.ts'
import {ground} from './land.ts'
import {berth} from './berth.ts'

// The cut. Every shot is a camera on the paper town, and where in the
// painted studio that camera is pointing. Beats throughout.
type Cam=[beat:number,ex:number,ey:number,ez:number,ax:number,ay:number,az:number,fov:number,roll?:number]
// Where the studio is behind it, and how far he has ducked behind the page.
type Plate=[beat:number,x:number,y:number,width:number,duck?:number]
export type Shot={
  id:string,from:number,cam:Cam[],tall:Cam[],plate:Plate[],tallPlate:Plate[],
  far?:number|((b:number)=>number),wood?:boolean,aperture?:number|((b:number)=>number),widest?:number|((b:number)=>number),near?:number,bloom?:number,focus?:(b:number)=>V,who?:'none'|Cel,pencil?:boolean,lot?:number,desk?:boolean
}
type V=[number,number,number]
// Through every mark without stopping, still at both ends.
function flow(b:number,marks:number[][]){
  const keys=marks.map(m=>m.length<9?[...m,...Array(9-m.length).fill(0)]:m)
  const n=keys.length
  if(b<=keys[0][0]||n===1)return keys[0]
  if(b>=keys[n-1][0])return keys[n-1]
  let i=1;while(b>=keys[i][0])i++
  const p=keys[i-1],q=keys[i],h=q[0]-p[0],k=(b-p[0])/h
  const slope=(j:number,v:number)=>{
    if(j===0||j===n-1)return 0
    const a=keys[j-1],m=keys[j],c=keys[j+1],u=(m[v]-a[v])/(m[0]-a[0]),w=(c[v]-m[v])/(c[0]-m[0])
    return u*w<=0?0:2*u*w/(u+w)
  }
  return p.map((_,v)=>{
    const a=p[v]??0,c=q[v]??0
    const s=k*k*(3-2*k)
    return a+(c-a)*s+h*slope(i-1,v)*k*(1-k)**2-h*slope(i,v)*k*k*(1-k)
  })
}

const roadAt=(b:number)=>road.at(road.length*ramp(32.6,40.4,b))
export const shots:Shot[]=[
  {id:'land',from:0,far:62,aperture:.022,widest:.006,
    cam:[[0,15,17.5,39,3.2,4.6,-2,31,-.055],[8,13.6,16.4,36,2.6,3.4,-2,30,-.055]],
    tall:[[0,12,19,40,4,6,-2,44,-.05],[8,11,18,37,4,5,-2,43,-.05]],
    plate:[[0,500,300,960],[8,492,308,925]],tallPlate:[[0,640,250,560],[8,636,262,540]]},
  {id:'hill',from:8,far:46,aperture:.05,widest:.013,
    cam:[[8,-13.4,8.2,1.6,-13.6,0,-9.2,34,.03],[9.5,-10.6,7.6,1.4,-10.6,0,-9,35,.02],[11.5,3.2,4.6,15,6.2,2.2,-3,33,-.02],[14,3.6,3.9,13.6,5.75,3.9,-3,32,-.025],[16,3.9,4,12.8,5.95,4.2,-3,31,-.03]],
    tall:[[8,-14.2,11.2,5,-14.2,-.6,-9,50,.03],[9.5,-12.4,10.8,5,-12.4,-.6,-9,50,.02],[11.5,4.6,5.4,18,6.8,3.2,-3,42,-.02],[16,5,4.8,16,7,4.6,-3,40,-.03]],
    plate:[[8,620,330,820],[11.5,628,318,760],[16,620,322,700]],tallPlate:[[8,700,322,460],[16,730,352,420]],
    focus:b=>{const k=ramp(9.7,11.2,b);return [mix(-11.6,6.8,k),mix(0,3.6,k),mix(-9.6,-2,k)]}},
  {id:'window',from:15.4,far:30,aperture:.05,widest:.018,pencil:false,
    cam:[[15.4,11.4,5.9,8.6,7.7,5.35,-2.6,30,-.03],[20,10.4,5.6,6.4,7.4,5.4,-2.6,30,-.03],[24,10,5.5,5.6,7.4,5.42,-2.6,29.5,-.035]],
    tall:[[15.4,10.2,6.6,9.8,7.2,6.5,-2.6,40,-.03],[24,9,6.3,7,7.3,6.4,-2.6,39,-.035]],
    plate:[[15.4,690,322,600],[24,650,316,500]],tallPlate:[[15.4,752,360,372],[24,754,350,340]]},
  {id:'rain',from:23.6,far:58,aperture:.03,widest:.01,pencil:false,
    cam:[[23.6,1.5,6.4,27,5.6,6.2,-2,33,-.045],[30,3.4,6.8,24.6,5.9,6.3,-2,33,-.05],[33,7.2,7.1,23,6.4,6.2,-2,32.5,-.055]],
    tall:[[23.6,4,7.6,30,6.4,7.6,-2,44,-.045],[33,8.4,8,26.5,6.8,7.6,-2,43,-.05]],
    plate:[[23.6,585,280,820],[30,588,280,780],[32.4,604,280,760]],tallPlate:[[23.6,716,262,450],[32.4,730,262,430]]},
  {id:'road',from:33,far:60,aperture:.03,widest:.012,pencil:false,
    cam:[[32.4,11.6,7.4,13.4,7,2.6,-1,36,-.02],[35,11.4,8.4,16.4,7.2,1.4,1,37,-.02],[37.6,7,9.2,18.4,4,.8,2.4,38,0],[40.4,4.2,9.6,19.6,2.2,.6,3.6,38,.01]],
    tall:[[32.4,10.6,9.4,17,7,2.6,-1,46],[35,10.4,10.4,20,7,1.6,1,47],[40.4,4.2,12,23.4,2.6,1,3.6,48]],
    plate:[[32.4,630,322,700],[40.4,560,330,820]],tallPlate:[[32.4,720,310,420],[40.4,690,312,460]],
    focus:b=>{const p=roadAt(b);return [p.x,ground(p.x,p.z),p.z]}},
  {id:'bridge',from:39.4,far:44,aperture:.07,widest:.02,pencil:false,
    cam:[[39.4,-1.9,2.3,7.4,2.2,.75,1.6,33,-.02],[42,-.9,2.15,6.6,2.35,.9,1.5,32,-.02]],
    tall:[[39.4,-1.6,3.4,9.6,2.2,1.2,1.6,42],[42,-.6,3.2,8.8,2.3,1.3,1.5,41]],
    plate:[[39.4,640,316,640],[42,652,316,620]],tallPlate:[[39.4,730,300,380],[42,736,300,370]]},
  {id:'school',from:41.5,far:44,aperture:.03,widest:.012,pencil:false,
    cam:[[41.5,.8,2.1,4.7,-1.9,1.75,-3.4,34,.02],[43.6,.5,2.2,4,-1.9,1.95,-3.4,33,.02]],
    tall:[[41.5,.6,2.6,7,-1.4,2.2,-3.4,42],[43.6,.4,2.7,6.2,-1.4,2.3,-3.4,41]],
    plate:[[41.5,470,250,620],[43.6,478,250,600]],tallPlate:[[41.5,560,240,360],[43.6,566,240,350]]},
  {id:'bakery',from:43.5,far:40,aperture:.07,widest:.02,pencil:false,lot:3,
    cam:[[43.5,10,2.2,9.4,12.1,1.62,1.9,32,-.02],[46,10.3,1.95,8.1,12.05,1.72,1.9,30.5,-.025],[47.7,10.5,1.9,7.7,12.05,1.78,1.9,30,-.025]],
    tall:[[43.5,10.4,3,11.6,12.7,1.9,1.9,40],[47.7,10.9,2.4,9.4,12.8,1.8,1.9,38]],
    plate:[[43.5,300,300,520],[47.7,308,298,490]],tallPlate:[[43.5,330,300,320],[47.7,336,300,300]]},
  {id:'tree',from:47.5,far:44,aperture:.022,widest:.009,pencil:false,
    cam:[[47.5,-1.6,3.1,-.6,4.9,2.3,-8.8,38,.02],[50,-1.9,3,-.2,4.9,3.9,-8.8,40,.02]],
    tall:[[47.5,-1.4,3.6,1.4,5,2.8,-8.8,46],[50,-1.8,3.4,2,5,4.8,-8.8,48]],
    plate:[[47.5,560,330,640],[50,556,316,660]],tallPlate:[[47.5,700,300,380],[50,700,280,390]]},
  {id:'awe',from:49.7,far:60,aperture:.02,widest:.007,who:'awe',pencil:false,
    cam:[[49.7,9.6,2.6,16.6,7.5,6.6,-7,42,-.02],[55.5,9,3.1,18.4,6.5,8.9,-7,43,-.02]],
    tall:[[49.7,9,3.4,20,7.4,7,-7,52],[55.5,8.6,3.8,22,7.2,10,-7,54]],
    plate:[[49.7,622,300,800],[55.5,606,262,820]],tallPlate:[[49.7,682,270,460],[55.5,676,226,480]]},
  {id:'moon',from:55.5,far:36,aperture:.012,widest:.0028,who:'string',pencil:false,
    cam:[[55.5,-15.4,6.3,4.4,1.4,9.4,-3.4,35,.015],[60,-14.8,6.4,4.2,1.4,8.9,-4.6,34,.01],[64,-14.2,6.6,4,1.4,8.7,-4.8,33.6,0]],
    tall:[[55.5,-17,6.6,5.4,1.2,9.6,-2.3,48],[64,-16,6.8,5,1.2,8.8,-2.3,47]],
    plate:[[55.5,530,290,735],[64,514,288,715]],tallPlate:[[55.5,606,262,500],[64,604,262,486]]},
  {id:'snow',from:63.6,far:62,aperture:.022,widest:.008,
    cam:[[63.6,12.4,9.4,35,3.2,6.4,-2,31,-.055],[70,10.6,8.6,31.6,2.9,6,-2,30,-.05],[76.6,9.2,6,23.4,4.9,4.4,-2.4,28.4,-.04]],
    tall:[[63.6,11,10.4,38,6,8,-2,44,-.05],[76.6,8.8,7.4,27,6.8,5.6,-2.4,40,-.04]],
    plate:[[63.6,514,272,900],[70,506,276,850],[76.6,548,286,760]],tallPlate:[[63.6,650,250,500],[76.6,664,262,450]]},
  {id:'under',from:76.6,far:90,aperture:b=>mix(.022,.011,ramp(76.6,79.4,b)),widest:b=>mix(.008,.005,ramp(76.6,79.4,b)),who:'none',pencil:false,
    cam:[[76.6,9.2,6,23.4,4.9,4.4,-2.4,28.4,-.04],[79.5,9,4.4,15,5.8,3.35,-2,32,-.02],[84,8.4,3.2,8.6,6.42,3.62,-1.2,38,.02],[90,7.9,3.6,7.2,7.9,4.75,-1.6,38,.015],[96.2,7.6,4.2,6.8,8.1,5.2,-2.2,38,.01]],
    tall:[[76.6,8.8,7.4,27,6.8,5.6,-2.4,40,-.04],[84,8,4.2,11.4,6.9,4.2,-1.2,50],[90,7.2,4.6,9.6,7.0,5.6,-1.8,50],[96.2,6.8,5,9.2,7,6.0,-2.2,50]],
    plate:[[76,548,286,760]],tallPlate:[[76,664,262,450]]},
  // One long move: up the hill behind whoever is running, in to the window, a
  // while in the rain, then back out as the colour spreads and the doors open.
  {id:'someone',from:95.6,far:b=>mix(90,60,ramp(103,108,b)),aperture:b=>mix(.013,.016,ramp(101,104,b)),widest:.0055,who:'none',pencil:false,
    cam:[[95.6,9.2,2.2,8.6,9.4,.9,2.4,34,-.02],[98,8.5,2.6,7.4,7.9,1.5,.9,34,-.02],[100.4,7.4,3.8,5.4,5.65,3.4,-.8,33,-.01],[102.4,7.3,4.55,4.3,5.5,4.3,-1.75,31,0],[105.4,6.7,4.9,3.6,6.15,4.73,-2.1,25.8,.012],[108.4,6.42,4.88,3.25,5.98,4.72,-2.1,25.4,.015],[112.4,6.5,4.86,3.0,6.02,4.7,-2.1,25.5,.01],[115.4,6.8,4.95,3.8,6.3,4.75,-2.2,28,0],[119.6,8.6,5.4,14.5,5.5,3.4,-1.6,35,-.03],[123.6,9.8,7.2,25,4.5,3.6,-1.6,34,-.045]],
    tall:[[95.6,9.2,2.8,10.6,9.2,1.2,2.4,46],[98,8.5,3.2,9.4,7.9,1.8,.9,46],[102.4,7.8,4.9,6.7,6.95,4.55,-1.8,44.5],[106,7,5.2,5.4,6.85,4.9,-2.1,44.5],[112.4,6.8,5.1,4.9,6.8,4.85,-2.1,44],[115.4,7.2,5.2,5.4,6.9,4.8,-2.1,44],[119.6,8.6,6,18.5,6.7,3.9,-1.5,45],[123.6,9,8.4,29,6.2,4.8,-1.6,44]],
    plate:[[96,620,286,760],[103.2,700,320,560],[115.4,690,312,560],[119.6,570,296,700],[123.6,560,288,800]],tallPlate:[[96,712,262,450],[103.2,700,300,340],[119.6,680,290,400],[123.6,664,262,450]]},
  {id:'page',from:123.6,far:66,aperture:.012,widest:.005,who:'offer',pencil:false,desk:true,
    cam:[[123.6,7,10.4,37,4,7.4,-1,34,-.02],[127.4,3.0,13.8,44.4,1.1,8.8,0,34.4,-.01],[131.35,2.4,13.6,43.4,.6,8.7,0,34.2,-.01],[133.65,-9.3,9.2,28,-9.1,3.3,7.6,31,0],[136.4,-8.7,7.9,27.6,-8.0,3.1,7.8,31.4,0],[139.7,-2.2,2.1,25.1,-2.2,2.1,9.4,34.6,0]],
    tall:[[123.6,3,24,46,1,17,-1,49],[127.4,-1.9,32,55,-3.6,21.4,0,50],[131.35,-2.1,31.7,54.6,-3.7,21.2,0,50],[133.65,-11.3,14,30,-11.5,6.4,9,48],[136,-10.9,12.6,29.4,-10.9,6.2,9.1,48.4],[139.7,1,4,25.1,1,4,10,53.6]],
    plate:[[123.6,490,338,1290],[127.4,456,340.5,1376],[131.35,454,340.5,1358],[133.65,850,470,1000,140],[136.4,836,466,1010,136],[139.7,640,352,1120]],tallPlate:[[123.6,835,215,500],[127.4,835,222,524],[131.35,835,222,522],[133.65,760,368,440,100],[136,756,362,432,98],[139.7,744,300,420]]}
]
export const shotAt=(b:number)=>{let s=shots[0];for(const n of shots)if(b>=n.from)s=n;return s}
export function view(b:number,aspect:number):{view:View,frame:Frame,shot:Shot}{
  const s=shotAt(b),tall=aspect<1.2
  const [,ex,ey,ez,ax,ay,az,fov,roll=0]=flow(b,(tall?s.tall:s.cam) as number[][])
  const [,x,y,width,duck]=flow(b,(tall?s.tallPlate:s.plate) as number[][])
  const eye=new Vector3(ex,ey,ez),at=new Vector3(ax,ay,az)
  // It ends square to the track, where the next picture is painted from.
  const settle=ramp(137.6,139.6,b),last=settle>0?berth(aspect):undefined
  // The house lands with a thump that reaches the camera.
  const knock=.09*Math.exp(-Math.max(0,b-14)*2.2)*Math.sin(Math.max(0,b-14)*17)*(b>14&&b<17?1:0)
  eye.y+=knock;at.y+=knock*1.3
  const f=s.focus?new Vector3(...s.focus(b)):at
  const ink=ramp(75.7,78.3,b)*(1-ramp(116,118.5,b))
  const of=(v:number|((b:number)=>number))=>typeof v==='number'?v:v(b)
  const look:Look={focus:eye.distanceTo(f),aperture:of(s.aperture??.03),widest:of(s.widest??.012),near:s.near??1.1,
    bloom:mix(s.bloom??.55,1.15,ink),colour:1.04,edge:.30+.25*ink,open:1,tint:new Vector3(1,1,1),reach:.42}
  // Wider frames than 16:9 keep the height, narrower ones keep the width.
  // An upright tablet sees more on every side of what a phone sees.
  const lens=tall?fov*(aspect<.5625?Math.min(1.25,.5625/aspect):Math.min(1.2,1+1.2*(aspect-.5625))):aspect<1.7?fov*Math.min(1.3,1.7778/aspect):fov
  if(last){
    const e=new Vector3(...last.eye)
    at.lerp(new Vector3(e.x,e.y,e.z-15),settle);eye.lerp(e,settle)
  }
  return {shot:s,frame:{x,y,width:width*Math.max(1,aspect/(tall?.5625:1.7778)),desk:s.desk,duck},view:{eye,at,fov:last?mix(lens,last.fov,settle):lens,roll,look,plate:of(s.far??50),wood:s.wood,pencil:s.pencil!==false,lot:s.lot}}
}
export {bump,track}
