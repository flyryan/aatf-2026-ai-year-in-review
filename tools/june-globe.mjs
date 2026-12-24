// The tilted globe turns under its lights. Follow each capital and every
// attack across it, so the sound comes from where the picture shows them.
import {capitals,lift,project,spin} from '../src/june/earth.ts'
import {attacks as strikes,flight} from '../src/june/warning.ts'

const across=({x,y})=>x*Math.cos(.243)-y*Math.sin(.243)
export const signals=capitals.map(([lon,lat,at])=>{
  const x=Array.from({length:33},(_,i)=>across(project(lon,lat,spin(at-.3+i*.05),lift(at-.3+i*.05))))
  return {at,x}
})
// Only the attacks on the beat sound. The ones between them are silent.
export const attacks=strikes.filter(p=>p.beat).map(p=>({at:p.at,from:p.at-p.span,
  x0:across(flight(p,0,spin(p.at-p.span),lift(p.at-p.span))),x:across(flight(p,1,spin(p.at),lift(p.at)))}))
if(process.argv.includes('--export'))console.log(JSON.stringify({signals,attacks}))
