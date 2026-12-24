import type {Frame,View} from '../station.ts'
// A camera move through given places, smooth in speed as well.
export type Key=readonly [t:number,...values:number[]]
export function track(keys:readonly Key[]){
  const n=keys.length,m=keys[0].length-1
  const slope=keys.map((_,i)=>Array.from({length:m},(_,k)=>{
    const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[Math.min(n-1,i+1)]
    if(a===b)return (c[k+1]-b[k+1])/(c[0]-b[0])
    if(b===c)return (b[k+1]-a[k+1])/(b[0]-a[0])
    const l=(b[k+1]-a[k+1])/(b[0]-a[0]),r=(c[k+1]-b[k+1])/(c[0]-b[0])
    // No swinging past a place where the move turns round.
    return l*r<=0?0:3*(b[0]-a[0]+c[0]-b[0])/((2*(c[0]-b[0])+b[0]-a[0])/l+(c[0]-b[0]+2*(b[0]-a[0]))/r)
  }))
  return (t:number)=>{
    if(t<=keys[0][0])return keys[0].slice(1).map((v,k)=>v+slope[0][k]*(t-keys[0][0]))
    if(t>=keys[n-1][0])return keys[n-1].slice(1).map((v,k)=>v+slope[n-1][k]*(t-keys[n-1][0]))
    let i=0;while(t>=keys[i+1][0])i++
    const a=keys[i],b=keys[i+1],d=b[0]-a[0],u=(t-a[0])/d,u2=u*u,u3=u2*u
    return Array.from({length:m},(_,k)=>a[k+1]*(2*u3-3*u2+1)+slope[i][k]*d*(u3-2*u2+u)+b[k+1]*(3*u2-2*u3)+slope[i+1][k]*d*(u3-u2))
  }
}
export const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const ease=(a:number,b:number,t:number)=>{const s=sat((t-a)/(b-a));return s*s*(3-2*s)}
export const mix=(a:number,b:number,u:number)=>a+(b-a)*u
// 0 on a wide screen, 1 on an upright phone
export const upright=(f:Pick<Frame,'w'|'h'>)=>1-ease(.62,1.30,f.w/f.h)
export type {View}
