import {sat} from '../stage/math.ts'
import {beat} from './cues.ts'

// Everything on the stage is timed in beats, like the score.
export {sat}
export const beats=(t:number)=>t/beat
export const ramp=(a:number,b:number,x:number)=>{const k=sat((x-a)/(b-a));return k*k*k*(k*(k*6-15)+10)}
export const away=(a:number,b:number,x:number)=>1-(1-sat((x-a)/(b-a)))**3
// A sheet that snaps upright, passes its mark and settles.
export function snap(a:number,b:number,x:number,give=.11){
  const k=(x-a)/(b-a)
  if(k<=0)return 0
  const settle=Math.exp(-4.4*k)
  return 1-settle*(Math.cos(k*7.6)+.1*Math.sin(k*7.6))*(k<.21?1:1+give)
}
export const bump=(a:number,width:number,x:number)=>Math.exp(-(((x-a)/width)**2))
export const after=(a:number,x:number,fall:number)=>x<a?0:Math.exp(-(x-a)/fall)
// Eased keys: [beat, value, ...]. Holds before the first and after the last.
export function track(b:number,keys:readonly (readonly [number,number])[]){
  if(b<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++)if(b<keys[i][0]){
    const [a,u]=keys[i-1],[c,v]=keys[i]
    return u+(v-u)*ramp(a,c,b)
  }
  return keys[keys.length-1][1]
}
