// The tilted globe and the shield have different axes. Sample the
// illustrated contacts so even the inner ring keeps its true handedness.
import {capitals,project,spin} from '../src/june/earth.ts'
import {patches,tileAt} from '../src/june/shell.ts'

export const signals=capitals.map(([lon,lat,at])=>{
  const x=Array.from({length:33},(_,i)=>{
    const p=project(lon,lat,spin(at-.3+i*.05))
    return p.x*Math.cos(.243)-p.y*Math.sin(.243)
  })
  return {at,x}
})
export const glass=patches.map(p=>({at:p.at,...tileAt(p,p.at).center}))
export const shine=[16,23,31,4].map((id,i)=>{
  const at=88.16+.21*i
  return {at,x:tileAt(patches[id],at).center.x}
})
if(process.argv.includes('--export'))console.log(JSON.stringify({signals,glass,shine}))
