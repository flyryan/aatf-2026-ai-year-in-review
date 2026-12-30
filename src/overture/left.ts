// Where somebody left the film. The cover needs this much (again.ts), and so do the controls.
export const clock=(t:number)=>Math.floor(t/60+1e-9)+':'+String(Math.floor(t+1e-6)%60).padStart(2,'0')

// The place somebody left, from what the device kept. Another release can be longer or shorter,
// and anything can stand in a browser's storage: only a second between the two counts.
export const place=(kept:string|null,from:number,until:number)=>{
  const t=kept===null||!/^\d+(\.\d+)?$/.test(kept)?NaN:Number(kept)
  return t>=from&&t<until?t:undefined
}

// AI News Daily says in its banner where somebody left the film. All that it can see is a cookie of
// the domain both are in: the second, how long the film is and the month, or `done`. Nobody else
// gets it, nor does it say who it is. Any other address that has the film leaves none.
const cookie='yir2026',days=30
const ours=()=>/(^|\.)aatf\.ai$/.test(location.hostname)
export const shared=()=>!ours()||document.cookie.split('; ').some(c=>c.startsWith(cookie+'='))
export const share=(t:number,length:number,month:number)=>{
  if(ours())document.cookie=cookie+'='+(t?[t+1e-6,length,month].map(Math.floor).join('.'):'done')+`; Domain=aatf.ai; Path=/; Max-Age=${days*86400}; Secure; SameSite=Lax`
}

// It is kept for the next visit on the same device. A browser may keep nothing.
const kept='aatf-2026-place'
export const recall=()=>{try{return localStorage.getItem(kept)}catch{return null}}
// The end of the film is no place to go on from: 0.
export const remember=(t:number,length:number,month:number)=>{try{
  // Both from the same number: 1230.996 is kept as 1231.00, and the banner has to say that second too.
  const at=t.toFixed(2)
  if(t)localStorage.setItem(kept,at);else localStorage.removeItem(kept)
  share(Number(at),length,month)
}catch{/* Then it begins at the beginning. */}}
