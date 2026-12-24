import {rand,mix,smooth} from '../../stage/math.ts'
import {at} from './times.ts'

// The snow in the hall, without anything that draws: where each flake sets out,
// how it drifts and when it touches the floor. The shader in flakes.ts goes the
// same way, and so do the rings on the floor.
export const drag=1.15,ground=.004
// A phone shows the first of them, a wide picture all.
export const few=7000,all=11500
export interface Flake{p:[number,number,number],v:[number,number,number],fall:number,born:number,air:number,a:number,b:number}
export const reach=(age:number)=>(1-Math.exp(-drag*age))/drag
export function lands(y:number,up:number,fall:number){
  let a=0,b=60
  for(let k=0;k<26;k++){const m=(a+b)/2,e=reach(m);if(y+up*e-fall*(m-e)>ground)a=m;else b=m}
  return a
}
export function hallFlake(i:number):Flake{
  // A few come down between the camera and him just as it turns towards him.
  if(i%70===33){
    const y=3.1,fall=.46+.2*rand(i*6.7+.3),z=mix(-12.9,-15.4,rand(i*2.9+.6))
    return {p:[.45+(rand(i*1.3+.2)-.62)*2.6,y,z],v:[(rand(i*3.3)-.6)*.5,0,0],fall,born:30.5+(rand(i*8.3+.4)-.5)*2.2-1.5/fall,air:lands(y,0,fall),a:.62+.38*rand(i*3.1+.7),b:.9*rand(i*5.3+.2)}
  }
  // Every fifth one falls where the camera stands, close enough to be seen.
  const close=i%5===0,x=close?(rand(i*1.3+.2)-.5)*5+.6:(rand(i*1.3+.2)-.5)*15,z=close?mix(-11,-16.5,rand(i*2.9+.6)):mix(-7.5,-31,rand(i*2.9+.6)),y=3.3+1.9*rand(i*4.7)
  const v:[number,number,number]=[(rand(i*3.3)-.5)*.3,0,(rand(i*5.9)-.5)*.3],fall=.44+.40*rand(i*6.7+.3)
  // It begins near his picture and spreads through the hall, down to the strings.
  const near=Math.hypot(x+1.9,z+18.4),born=at.out-3.7+(close?.4:near*.16)+11.5*rand(i*8.3+.4)
  return {p:[x,y,close?z:z-9*smooth(27.5,31,born)],v,fall,born,air:lands(y,0,fall),a:rand(i*3.1+.7),b:rand(i*5.3+.2)}
}
export function sway(f:Flake,age:number){
  const g=1-Math.exp(-age*1.2)
  return [(.13*Math.sin(age*1.5+f.a*40)+.05*Math.sin(age*3.7+f.b*30))*g,(.11*Math.cos(age*1.25+f.b*50)+.04*Math.sin(age*3.1+f.a*20))*g] as const
}
// Where and when it touches the floor, in the space and time of this station.
export function touch(f:Flake){
  const e=reach(f.air),[x,z]=sway(f,f.air)
  return {x:f.p[0]+f.v[0]*e+x,z:f.p[2]+f.v[2]*e+z,t:f.born+f.air}
}
