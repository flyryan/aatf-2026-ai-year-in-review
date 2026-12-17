export const TAU=Math.PI*2
export const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const mix=(x:number,y:number,t:number)=>x+(y-x)*t
export function smooth(a:number,b:number,x:number){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const out=(x:number)=>1-(1-sat(x))**3
export const pop=(x:number)=>1-(1-sat(x))**3*Math.cos(x*4.5)
export const rand=(i:number)=>{const s=Math.sin(31.753*i+19.413)*45627.455;return s-Math.floor(s)}
export const mod=(x:number,m:number)=>((x%m)+m)%m
export const fract=(x:number)=>x-Math.floor(x)
export function sprint(x:number){const t=sat(x);return t<.5?4*t*t*t:1-(-2*t+2)**3/2}
