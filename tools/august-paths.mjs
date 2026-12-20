// Take five long crossing paths from the same reconstruction as the
// player. A sustained sound can follow these without playing 95 attacks.
import {links} from '../src/august/inquiry.ts'

export const flights=[1,12,32,51,94].map(id=>{
  const {start,travel,path}=links[id]
  const [x,y]=path(0),[endX,endY]=path(1)
  const lift=(y+endY)*.5-path(.5)[1]
  return {start,travel,x,endX,lift}
})
if(process.argv.includes('--export'))console.log(JSON.stringify(flights))
