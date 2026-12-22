// Read the times and positions of the enzyme scene from the drawing itself.
// The sound effects follow these, so a new camera move cannot leave them behind.
import {across,found,lightAt,pairAt,rung,seeker,slide,nucleus} from '../src/september/glass.ts'
import {bar} from '../src/september/timing.ts'

const [w,h]=[1920,1080],side=x=>+Math.max(-.8,Math.min(.8,2*x-1)).toFixed(3)
const bases=[]
for(let t=bar(87)-1;t<found;t+=.001){
  // One base passes the middle of the picture.
  const a=Math.floor(slide(t)/rung),b=Math.floor(slide(t+.001)/rung)
  if(b>a)bases.push({at:+t.toFixed(3),kind:pairAt(b)})
}
const repeats=[]
for(let i=-4;i<=5;i++){
  const at=lightAt(i),x=across(w,h,at,(6*i)*rung-slide(at))
  if(x>.2&&x<1)repeats.push({at:+at.toFixed(4),side:side(x),step:Math.abs(i)})
}
const light=[145.2,146.5,147.15,147.85].map(at=>({at,side:side(across(w,h,at,seeker(at)))}))
console.log(JSON.stringify({found,bases,repeats:repeats.sort((a,b)=>a.at-b.at),light,
  enzyme:side(nucleus(w,h,150.7)[0]/w)}))
