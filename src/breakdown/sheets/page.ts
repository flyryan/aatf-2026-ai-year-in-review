import {type PaperSize} from '../api.ts'
import {type V2} from '../../opus/kit.ts'
import {edge,labels,type Net} from './net.ts'

// Millimetres, lying on its side: buildings unfold wider than they are tall.
export const papers:Record<PaperSize,[number,number]>={letter:[279.4,215.9],a4:[297,210]}
export const margin=9.5
// Where the packer put everything. Pieces are [x, y, quarter turns] of their
// own origin, in millimetres from the inside of the margin, y down. A tag is
// the middle of the disc with the piece's letter.
export type Placed={scale:number,words:[number,number,number],pieces:Record<string,[number,number,number]>,tags:Record<string,[number,number]>}
export type Places=Record<string,Record<PaperSize,Placed>>
export const letters=({pieces}:Net)=>pieces.map((p,i)=>({id:p.id,letter:String.fromCharCode(65+i),text:p.name}))
export const disc=2.4

// Every number as it is printed: its middle, in the units of its piece, and
// its height in millimetres. The packer keeps room for the ones outside.
export type Said={piece:string,n:number,at:V2,big:number,tab?:boolean,outside:boolean}
export function numbers(net:Net,scale:number,turned:(piece:string)=>number):Said[]{
  const beside=(at:V2,out:V2,by:number):V2=>[at[0]+out[0]*by/scale,at[1]+out[1]*by/scale]
  return labels(net).map(({piece,n,at,out,tab})=>{
    if(!tab)return {piece,n,at:beside(at,out,2.6),big:2.9,outside:!!(out[0]||out[1])}
    const middle=(l:V2[]):V2=>[l.reduce((s,q)=>s+q[0]/l.length,0),l.reduce((s,q)=>s+q[1]/l.length,0)]
    const f=net.pieces.find(p=>p.id===piece)!.faces.filter(f=>f.tab?.n===n).find(f=>{const m=middle(f.outline);return Math.hypot(m[0]-at[0],m[1]-at[1])<1e-6})!
    const [a,b]=edge(f),far=f.outline.filter(q=>q!==a&&q!==b),end=middle(far),foot=middle([a,b])
    const long=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(far[0][0]-far[1][0],far[0][1]-far[1][1]))/2,l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const way:V2=[(b[1]-a[1])/l,(a[0]-b[0])/l],deep=Math.abs((end[0]-foot[0])*way[0]+(end[1]-foot[1])*way[1])
    // A number is always upright, so how it fits depends on how its tab lies.
    const [x,y]=turned(piece)%2?[way[1],way[0]]:way,wide=[...String(n)].reduce((s,c)=>s+(c==='1'?.44:.62),0),high=.72
    const fit=(room:number,x:number,y:number)=>(room*scale-.35)/(Math.abs(x)*wide+Math.abs(y)*high)
    const big=Math.min(2.9,fit(deep,x,y),fit(long,y,x)),out1=Math.sign((end[0]-foot[0])*way[0]+(end[1]-foot[1])*way[1])
    // On a tab too small to read, the number stands just past its end.
    return big<1.6?{piece,n,at:beside(end,[way[0]*out1,way[1]*out1],2.1),big:2.4,tab,outside:true}:{piece,n,at,big,tab,outside:false}
  })
}
