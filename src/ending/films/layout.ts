import {Matrix4,Vector3} from 'three'
import {smooth} from '../../stage/math.ts'
import {windows} from './clock.ts'
import {pane,type V3} from './place.ts'
import pages from './pages.json' with {type:'json'}

// The two pages as they were photographed, and where they stand in the hall.
export type Box=readonly [x:number,y:number,w:number,h:number]
type Part={at:Box,cut:Box}
export interface Layout{size:readonly [number,number],sheet:readonly [number,number],parts:Record<string,Part>}
export const layouts=pages as unknown as {'score-wide':Score,'score-phone':Score,'town-wide':Built,'town-phone':Built}
export interface Score extends Layout{picture:Box,staves:Box,clock:Box[],strip:Box,list:Box,bar:Box,starts:number[],duration:number}
export interface Built extends Layout{bar:number,beat:Box,one:Box[],two:Box[],amount:Box,film:Box,words:[string,number,number,number,number][]}

// Astra's page, with the pane in the place of its film.
export const scorePage=(high:boolean)=>{
  const p=layouts[high?'score-phone':'score-wide'],[px,py,pw,ph]=p.picture,scale=pane.w/pw,middle=[px+pw/2,py+ph/2] as const
  // How far the pane has to be lifted for the page's foot to hang just above the floor.
  return {p,scale,middle,up:(p.size[1]-middle[1])*scale+(high?.16:.24)-pane.at[1]}
}
const lifted={wide:scorePage(false).up,tall:scorePage(true).up}
export const raised=(t:number,high:boolean)=>lifted[high?'tall':'wide']*smooth(windows[0]-.25,windows[0]+1,t)
// The middle of the page, its right edge and that of the strip with the notes,
// in metres to the right of the pane's middle, and their heights.
export const measure=(high:boolean)=>{
  const {p,scale,middle:[x,y],up}=scorePage(high),h=pane.at[1]+up,s=p.strip
  return {middle:(p.size[0]/2-x)*scale,right:(p.size[0]-x)*scale,left:-x*scale,height:h-(p.size[1]/2-y)*scale,top:h+y*scale,strip:[(s[0]+s[2]-x)*scale,h-(s[1]+s[3]/2-y)*scale] as const}
}

// Claude's page. The eye that this window hangs in front of, in the town's units, how far away it
// is, and how much of the picture's height it takes. The film's name stands beside it or
// above it, so it hangs a little aside of the middle (in pixels of the page).
export const front={
  wide:{eye:[3.2,13.3,39.2] as V3,at:[4.1,.7,.9] as V3,fov:37,far:12,share:.86,aside:[190,0]},
  tall:{eye:[5.4,18.4,45] as V3,at:[5.7,-7.6,.5] as V3,fov:54,far:14,share:.82,aside:[0,-40]}
} as const
export const townPage=(high:boolean)=>{
  const p=layouts[high?'town-phone':'town-wide'],f=front[high?'tall':'wide'],high1=p.size[1]+p.bar,scale=f.share*2*f.far*Math.tan(f.fov*Math.PI/360)/high1
  const eye=new Vector3(...f.eye),turn=new Matrix4().lookAt(eye,new Vector3(...f.at),new Vector3(0,1,0)).setPosition(eye)
  // The clear part of the page, through which the town is seen.
  const [W,H]=p.size,tools=p.parts['tools-build'].at,clear=high?[0,14,W,p.parts['help-build'].at[1]]:[p.parts.sheet.at[0]+p.parts.sheet.at[2],20,W,tools[1]-36]
  // What we look straight at, on the page, and the middle of its clear part seen from there.
  const centre=[W/2+f.aside[0],(H-p.bar)/2+f.aside[1]] as const
  return {p,scale,turn,far:f.far,clear,centre,middle:[(clear[0]+clear[2])/2-centre[0],centre[1]-(clear[1]+clear[3])/2] as const}
}
// A place in the middle of the window's clear part, `far` units away from the eye,
// and how large that part is there. `under` is what is taken from the top of it.
export function through(high:boolean,far:number,under=0){
  const {scale,turn,far:near,middle:[x,y],clear}=townPage(high),k=far/near*scale
  return {matrix:turn.clone().multiply(new Matrix4().makeTranslation(x*k,(y-under/2)*k,-far)),height:(clear[3]-clear[1]-under)*k,width:(clear[2]-clear[0])*k}
}
