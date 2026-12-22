import {Vector3,PerspectiveCamera} from 'three'
import {smooth as ease,sat,mix} from '../stage/math.ts'
import {hits,pitches} from './cues.ts'

export type Pt=[number,number,number]
type Key=[number,...Pt]
type Track=readonly Key[]
export const point=(v:Pt)=>new Vector3(...v)

// In metres. The train runs south along the -Z axis. The edge of the
// viaduct becomes the soundboard. The bridge ends over an open harbour.
export const rail=8.36,speed=16
export const trackZ=(t:number)=>(16-t)*speed
export const headlamp=(t:number):Pt=>[0,rail+2.72,trackZ(t)+2.25]
export const bells=hits.bells.map((t,i)=>{
  const z=60-2.325*i-5.328125*(t-10.4),level=13.61+z*.101
  const radius=1.43-(pitches.bells[i]-62)*.038
  const x=-.64
  return {t,x,z,level,radius,contact:[x+radius,level+.15*radius,z] as Pt}
})
export const keys=hits.train.map((t,i)=>{
  const z=trackZ(t),size=3.29-(pitches.train[i]-54)*.068
  const contact:Pt=[3.57,rail+1.03,z]
  return {t,z,size,contact}
})
export const strings=hits.harp.map((t,i)=>{
  const z=trackZ(t),step=(t-24)/6.4
  const height=7.5+18*(2*step-1)**2
  const y=rail+3.8+Math.sin(i*.7)*.73+Math.cos(step*5.4)*1.2+8*ease(.74,1,step)
  return {t,z,height,contact:[4.1,y,z] as Pt}
})
export const landing:Pt=[33,.08,-256]
export const notes:Key[]=[
  [7.6,5,29.78,72.4],[9.2,2.2,25.75,66],
  ...bells.map(({t,contact}):Key=>[t,...contact]),
  [15.8,...headlamp(15.8)],
  ...keys.map(({t,contact}):Key=>[t,...contact]),
  ...strings.map(({t,contact}):Key=>[t,...contact]),
  [hits.plunge[0],...landing]
]

function interval(track:Track,t:number){
  let i=0
  while(i<track.length-2&&track[i+1][0]<=t)i++
  return i
}
export function drop(t:number):Pt{
  const i=interval(notes,t),a=notes[i],b=notes[i+1]
  const dt=b[0]-a[0],u=sat((t-a[0])/dt)
  // Short ricochets off the bronze, lower returns off the train bars.
  // The last stroke of the harp casts the light out into the harbour.
  const launch=a[0]===hits.harp.at(-1)
  const height=launch?6.4:a[0]<10?.25:a[0]<15.8?3.8*dt:
    a[0]<24?2.4*dt:.84*dt
  const rise=4*u*(1-u)
  return [mix(a[1],b[1],u)+rise*(a[0]<15.8?.79:a[0]>=24?.3:0),
    mix(a[2],b[2],u)+height*rise,mix(a[3],b[3],u)]
}

// Hermite with time-aware tangents. Continuous camera velocity through
// the keys, even where the gold drop itself changes direction on contact.
export function path(track:Track,t:number):Pt{
  const i=interval(track,t)
  const a=track[i],b=track[i+1],p=track[Math.max(0,i-1)],q=track[Math.min(track.length-1,i+2)]
  const dt=b[0]-a[0],u=sat((t-a[0])/dt),u2=u*u,u3=u*u2
  const s=3*u2-2*u3,h0=(u3-2*u2+u)*dt/(b[0]-p[0]),h1=(u3-u2)*dt/(q[0]-a[0])
  const get=(j:number)=>a[j]+s*(b[j]-a[j])+h0*(b[j]-p[j])+h1*(q[j]-a[j])
  return [get(1),get(2),get(3)]
}

const flight:Track=[
  [7.6,19.46,34,85],[8.78,15.81,29.9,78],[9.64,10.4,26,70],
  [10.4,7.25,22.46,63],[11.12,7.34,19.73,53.6],[12.36,8.96,17.13,41.6],
  [13.56,7.15,15.35,24.7],[14.42,7.67,16.52,14.4],[15.2,8.8,17.68,5.8],
  [16,10.35,15.28,-3.8],[17.6,13.52,12.91,-24.33],[18.52,13.65,12.96,-39.49],
  [19.5,10.46,13.19,-59.32],[20.43,7.8,13.86,-76.5],[21.18,6.83,13.12,-87.2],
  [22.4,8.43,12.37,-102],[23.66,15.85,14.5,-119.15],[24.92,32.76,17.42,-135.72],
  [25.72,39.87,16.56,-144.41],[26.58,31.8,12.39,-155.4],[27.64,13.64,10.91,-175.18],[28.1,9.25,12.05,-184.8],[29.61,11.51,14.86,-207.6],
  [30.56,13.24,21.62,-222.8],[31.17,21.8,20.1,-229.3],[31.95,31.18,5.38,-244.28],
  [32.34,33.82,2.18,-248.2],[33.62,38.6,2.66,-253.5],
  [35.2,46.55,4.7,-257.6],[36.8,49.36,7.51,-263.74],[38.4,55.8,9.52,-270.6],
  [40.8,67.85,9.42,-281.96],[43.2,78.8,13.2,-286.2],
  [46.4,99.65,19.6,-282.2],[48.8,114.68,23.1,-280.2],[51.72,127.51,27.62,-282.94]
]
const gaze:Track=[
  [7.6,.4,22,60],[8.78,.97,22,63.4],[9.64,1.28,22.86,63.4],
  [10.45,.51,20.26,59.3],[11.03,.45,19.75,52.1],[12.4,.66,18.77,40],
  [13.42,.64,17.56,28.62],[14.4,.98,16.17,18.24],[15.13,.96,15.1,10.22],
  [15.82,1.41,10.88,5.88],[16.37,1.64,10.57,-2.41],[17.6,1.77,10.62,-22.77],
  [18.52,1.97,10.65,-37.36],[19.6,2,10.66,-54.44],[20.43,2.25,10.56,-68.73],
  [21.18,2.52,10.48,-81.38],[22.4,2.21,10.45,-101.68],[23.52,2.05,10.95,-121.29],
  [24.32,3.52,14.38,-136.53],[25.68,3.22,15.49,-159.56],[26.58,3.33,13.45,-174],
  [28.08,3.8,11.6,-195.53],[29.04,3.95,13.43,-210.5],[30.01,4.33,18.65,-224.46],
  [30.62,8.38,21.54,-231.73],[31.22,20.32,16.25,-242.28],[31.94,31.67,1.56,-256.47],
  [32.32,33.26,.78,-257.1],[33.45,36.31,1.48,-262.81],
  [35.2,41.27,6.15,-278.32],[36.8,46.76,13.42,-286.32],[38.4,54.9,19.76,-293.5],
  [40.8,71.11,27.04,-299.28],[43.2,88.84,27.2,-314.32],
  [46.4,109.3,25.6,-334.33],[48.8,125.43,24.8,-344.25],[51.72,147.77,26.5,-357.51]
]
// Horizontal angle at 16:9, bank in degrees, minimum screen width ratio
// for a portrait insert. Allow more space on the long notes in the sky.
const lens:Track=[
  [7.6,65,1.98,.64],[9.75,63,-4,.61],[11.4,66,-2,.7],[12.8,58,3,.68],
  [14.6,69,5,.6],[16.1,67,-3,.64],[18.65,63,-2.6,.63],[20.6,71,2.8,.68],
  [22,80,3.3,.63],[23.92,69,-4.3,.68],[26.8,71,-6.45,.6],[28.74,74,1,.57],
  [30.68,83,11,.59],[32.12,76,-1.47,.628],[33.38,72.7,-.85,.775],[34.4,71,0,.694],[36.8,79,3,.7],
  [40.2,83,-8,.67],[43.2,66,-2.36,.8],[46,60,1.01,.87],[51.72,62,-1.2,.91]
]
// Integrate a short section of the dolly on either side of the shutter.
// The weight and its first derivative go to zero at both ends. This gives
// a smooth change of acceleration around the dip and recovery above water
// without introducing a delay or a dependency on the previous frame.
const samples=Array.from({length:17},(_,j)=>{
  const u=(j-8)/9
  return {u,weight:(1+Math.cos(Math.PI*u))/18}
})
function ride(track:Track,t:number,radius:number):Pt{
  const v:Pt=[0,0,0]
  for(const {u,weight} of samples){
    const p=path(track,t+u*radius)
    for(let j=0;j<3;j++)v[j]+=weight*p[j]
  }
  return v
}
export function place(camera:PerspectiveCamera,t:number,aspect:number){
  const radius=.458+.271*ease(28.52,30.36,t)*(1-ease(32.8,34.2,t))
  const pos=ride(flight,t,radius),target=ride(gaze,t,radius)
  const [field,roll,minimum]=ride(lens,t,radius)
  const width=Math.max(minimum,aspect*9/16)
  const focus=Math.tan(field*Math.PI/360)*width/aspect
  camera.aspect=aspect;camera.fov=360/Math.PI*Math.atan(focus)
  camera.position.set(...pos)
  camera.up.set(0,1,0);camera.lookAt(...target);camera.rotateZ(roll*Math.PI/180)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
