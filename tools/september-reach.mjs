// Follow the arm in the kitchen. The elbow, wrist and enamel lid
// each have their own rate. The carton has no motor after release.
import {retrieve,contact,release,impact,bin} from '../src/september/reach.ts'

const hz=120, start=168.5, stop=174.5
const move=Array.from({length:(stop-start)*hz+1},(_,i)=>{
  const t=start+i/hz,a=retrieve(t),b=retrieve(t+1/hz)
  const speed=k=>Math.hypot(a[k][0]-b[k][0],a[k][1]-b[k][1])*hz
  return {t,x:a.wrist[0],wrist:speed('wrist'),elbow:speed('elbow')}
})
// The lid strikes are shorter than a frame. Bisect the first change
// in the actual ease curve rather than quantising the hits to 120 Hz.
function first(test){
  let hi=move.find(({t})=>test(retrieve(t),t)).t
  let lo=hi-1/hz
  for(let i=0;i<18;i++){
    const t=(lo+hi)/2
    if(test(retrieve(t),t))hi=t
    else lo=t
  }
  return Math.round(hi*1e6)/1e6
}

export const kitchen={contact,release,impact,
  lift:first(s=>s.lid>0), clear:first(s=>s.lid>=1),
  // The red stripe on the lower face disappears behind the front lip.
  enter:first(p=>p.carton[1]+4*Math.sin(p.angle)+14*Math.cos(p.angle)>=bin[1]+8.3),
  close:first((s,t)=>t>release&&s.lid<1),
  shut:first((s,t)=>t>release&&s.lid<=0),move}
if(process.argv.includes('--export'))console.log(JSON.stringify(kitchen))
