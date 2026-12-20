// Use the start, lift, pan and arrival of every visible signal.
import {links} from '../src/august/inquiry.ts'

export const flights=links.map(({start,travel,path})=>{
  const [x,y]=path(0),[endX,endY]=path(1)
  const lift=(y+endY)*.5-path(.5)[1]
  return {start,travel,x,endX,lift}
})
if(process.argv.includes('--export'))console.log(JSON.stringify(flights))
