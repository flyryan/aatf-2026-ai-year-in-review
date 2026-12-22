import {Build,blue,metal,snow,masonry,slate,copper,gold,light,type Surface} from './build.ts'
import {hits,step} from './cues.ts'
import {rail,trackZ,type Pt} from './route.ts'
import {terminal} from './station.ts'

// From the last pylon to the station. The express covers one bay every
// two beats. The plunge and the breach coincide with piers two and six.
const begin=hits.harp[hits.harp.length-1]+step
export const piers=Array.from({length:9},(_,i)=>{
  const at=begin+i*8*step
  return {at,z:trackZ(at)}
})

export const lantern={x:4.23,y:4.37,pitch:piers[1].z-piers[2].z}
const granite=masonry(0x695970)
const cream=0x908398,bronze=metal(0x665037),soffit=0x151d39
const half=3.27,top=rail-1,heel=.94

function span(b:Build,i:number){
  const start=piers[i].z,end=piers[i+1].z
  const z=(start+end)*.5,r=(start-end)*.5-.94
  const at=(f:number,x:number,w=0):Pt=>[x,heel+(4.68+w)*Math.sin(f*Math.PI),z+(r+w)*Math.cos(f*Math.PI)]
  for(let k=0;k<17;k++){
    const f=k/17,g=(k+1)/17
    b.face(at(f,-half),at(g,-half),at(g,half),at(f,half),soffit)
    // Chamfered stones around the opening, a projecting keystone and
    // a fine vein of brass running just inside the moulding.
    for(const side of [-1,1]){
      const x=half*side
      const a=at(f,x),u=at(g,x)
      b.face(a,u,[x,top,u[2]],[x,top,a[2]],granite)
      const high=k===8?.94:.52
      const wall=x+side*(k===8?.18:.08)
      const f1=f+.0014,g1=g-.0014
      b.face(at(f1,wall),at(g1,wall),at(g1,wall,high-.084),at(f1,wall,high-.084),k%2?cream:0xa69a90)
      b.face(a,u,at(g,wall),at(f,wall),slate)
      b.face(at(f1,wall,high-.084),at(g1,wall,high-.084),
        at(g1,wall,high),at(f1,wall,high),bronze)
      const inner=wall+side*.021,trace:Surface=[0xffb95e,17]
      b.face(at(f,inner,.048),at(g,inner,.048),at(g,inner,.19),at(f,inner,.19),trace)
    }
  }
  b.box(0,rail-1.18,z,7.1,.17,start-end,copper,snow)
  b.box(0,rail-1.31,z,6.86,.12,start-end,blue)
}

function pier(b:Build,i:number){
  const {z,at}=piers[i]
  b.box(0,3.57,z,2*half+.048,7.61,1.94,granite)
  b.taper(0,-.6,z,8.44,3.31,1.16,7.87,2.8,slate,snow)
  b.box(0,1.28,z,8.08,.27,2.92,cream,snow)
  b.taper(0,1.36,z,7.57,2.46,top,6.83,2.02,granite)
  b.box(0,5.76,z,7.63,.31,2.66,cream,snow)
  for(const s of [-1,1]){
    // Put the glazed lanterns on the outer face. Leave the two at the
    // far suspension tower to the existing pylon.
    if(i===0)continue
    b.box(s*3.608,3.54,z,.516,4.32,1.23,blue)
    b.box(s*3.861,3.59,z,.101,3.85,.791,slate)
    b.beam([s*3.904,2.11,z],[s*4.3,3.65,z],.184,.209,bronze)
    b.rod([s*3.78,3.62,z],[s*4.43,3.62,z],.232,copper,8)
    const x=s*lantern.x
    b.rod([x,3.65,z],[x,3.9,z],.196,bronze,8,.451)
    b.rod([x,lantern.y-.51,z],[x,lantern.y+.51,z],.346,light(0xffca78,at),8,.489)
    b.rod([x,4.86,z],[x,4.963,z],.559,gold,8)
    b.rod([x,4.963,z],[x,5.47,z],.569,blue,8,.14)
    b.rod([x,5.33,z],[x,5.578,z],.21,snow,8,.067)
    for(const sign of [-1,1])b.beam([x,3.8,z+sign*.36],[x,4.92,z+sign*.48],.049,.074,copper)
  }
}

export function arcade(){
  const b=new Build()
  for(let i=0;i<piers.length;i++){
    if(i>0)span(b,i-1)
    pier(b,i)
  }
  const end=piers[piers.length-1].z
  b.box(0,3.43,(terminal+end)/2,6.52,8,end-terminal,granite)
  return b
}
