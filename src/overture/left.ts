// Where somebody left the film. The cover needs this much (again.ts), and so do the controls.
export const clock=(t:number)=>Math.floor(t/60+1e-9)+':'+String(Math.floor(t+1e-6)%60).padStart(2,'0')

// The place somebody left, from what the device kept. Another release can be longer or shorter,
// and anything can stand in a browser's storage: only a second between the two counts.
export const place=(kept:string|null,from:number,until:number)=>{
  const t=kept===null||!/^\d+(\.\d+)?$/.test(kept)?NaN:Number(kept)
  return t>=from&&t<until?t:undefined
}

// It is kept for the next visit on the same device. A browser may keep nothing.
const kept='aatf-2026-place'
export const recall=()=>{try{return localStorage.getItem(kept)}catch{return null}}
export const remember=(t:number)=>{try{if(t)localStorage.setItem(kept,t.toFixed(2));else localStorage.removeItem(kept)}catch{/* Then it begins at the beginning. */}}
