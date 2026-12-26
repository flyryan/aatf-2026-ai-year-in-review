import {ease,sheet,windowed} from '../overture/paint.ts'
import type {View} from './light.ts'
import {fileCount,type Stars} from './tracery.ts'
import {finish} from '../overture/steps.ts'

// The six capitals share a 100-unit cap height. Draw the round counters
// a little past the baseline. The centre of the O is the optical axis
// of the window and the way through to the bridge.
const foot='V84 Q29 94 41 95 V100 H0 V95 Q10 94 10 84 V16 Q10 6 0 5Z'
export const capitals=[
  {letter:'P',x:0,d:`M0 0 H39 C62 0 76 10 76 28 C76 48 58 60 29 59`+foot+
    `M29 9 V51 C48 52 56 45 56 29 C56 13 47 6 29 9Z`},
  {letter:'R',x:87,d:`M0 0 H39 C62 0 74 10 74 26 C74 39 67 48 53 53
    L76 84 Q83 95 92 95 V100 H80 C68 100 63 97 55 85 L35 56 H29`+foot+
    `M29 9 V48 Q32 49 37 49 C49 49 55 41 55 28 C55 14 46 6 29 9Z`},
  {letter:'O',x:185,d:`M52 -2 C83 -2 104 19 104 49 C104 80 81 102 51 102
    C21 102 0 81 0 51 C0 21 21 -2 52 -2Z
    M51 6 C33 6 21 22 21 47 C21 75 34 94 53 94
    C71 94 83 78 83 53 C83 25 70 6 51 6Z`},
  {letter:'V',x:292,d:`M0 0 H44 V5 Q30 6 35 17 L57 75 L80 16 Q84 6 72 5 V0
    H105 V5 Q95 6 91 16 L55 102 H46 L10 15 Q6 6 0 5Z`},
  {letter:'E',x:408,d:`M0 0 H70 L72 23 H66 C62 12 60 9 49 9 H29 V44 H45
    Q56 44 57 32 H63 V65 H57 Q56 53 45 53 H29 V82 Q29 91 40 91 H49
    C60 91 66 88 71 76 H77 L71 100 H0 V95 Q10 94 10 84 V16 Q10 6 0 5Z`},
  {letter:'D',x:496,d:`M0 0 H35 C77 0 96 19 96 48 C96 78 75 100 38 100 H0 V95
    Q10 94 10 84 V16 Q10 6 0 5Z M29 9 V82 Q29 92 39 92
    C62 92 75 79 75 51 C75 22 60 8 37 8 Q32 8 29 9Z`}
]
export const span=592,eye=capitals[2].x+52
const proportions={emWidth:span/100,emTop:1.04}
const eyeX=(eye-span/2)/100
export type Impression=ReturnType<typeof impression>

// This stencil is only for sampling destinations. Nothing from the
// canvas is composited into the shot.
function stencil(){
  const n=4,w=span*n,h=106*n
  const c=sheet(w,h)
  for(const g of capitals){
    c.setTransform(n,0,0,n,g.x*n,3*n)
    c.fill(new Path2D(g.d),'evenodd')
  }
  return c.getImageData(0,0,w,h)
}

// The six capitals cover more pixels than the number of lights,
// so every file has a distinct destination.
export const positionInWord=(index:number)=>(index*65371)%fileCount
export const impression=(stars:Stars,mask?:Pick<ImageData,'data'|'width'|'height'>)=>finish(impressing(stars,mask))
export function* impressing(stars:Stars,mask:Pick<ImageData,'data'|'width'|'height'>=stencil()){
  yield
  const {data:pixels,width:w,height:h}=mask,n=w/span
  const filled=new Int32Array(pixels.length/4)
  let count=0
  for(let i=3;i<pixels.length;i+=4){
    if(pixels[i]>96)filled[count++]=i>>>2
    if((i&0x1fffff)===3)yield
  }
  const px=new Float32Array(fileCount),py=new Float32Array(fileCount)
  for(let i=0;i<fileCount;i++){
    if(i%65536===0)yield
    const sample=filled[Math.floor(i*count/fileCount)],j=positionInWord(i)
    px[j]=((sample%w)+.5-w/2)/(100*n)
    py[j]=(Math.floor(sample/w)+.5-h/2)/(100*n)
  }
  return {stars,px,py,...proportions,cloud:new Map<number,number[]>()}
}

export function lockup({w,h,portrait}:View,t:number,m=proportions){
  const s=Math.min(h*.295,w*(portrait?.861:.785)/m.emWidth)*(1+.019*(t-100))
  const x=w*.5,y=h*.5
  const top=y-s*m.emTop*.5
  const bottom=y+s*m.emTop*.5
  return {x,y,s,top,bottom,width:s*m.emWidth}
}

// Drift the rosette into the counter while the light gathers. Follow
// it back to centre on the approach. The letter and stone share this
// track at every aspect ratio, even on a seek into the middle of the move.
export function rosettePan(v:View,t:number){
  if(t<97.86||t>104.22)return 0
  return lockup(v,t).s*eyeX*windowed(t,97.86,99.06,103.18,104.22)
}

export function flyThrough(v:View,t:number,radius:number){
  const {x,y,s}=lockup(v,t)
  const progress=ease(103.14,104.18,t)**1.24
  const k=s/100*(radius/(s*.254))**progress
  const centre=x+(t<99.06?s*eyeX:rosettePan(v,t))
  return {x:centre,y,k,r:k*25.4}
}

export const particleSize=(m:Impression,i:number)=>.655+.775*m.stars.seed[i]

// The whole vault contains many more lights than can be resolved in
// the inscription. Only keep points that have room for dark sky on
// every side. Sample from the same file indices as the cathedral.
export function constellation(m:Impression,rows:number){
  const previous=m.cloud.get(rows)
  if(previous)return previous
  const dots:number[]=[]
  const w=Math.ceil(rows*m.emWidth)+4,h=Math.ceil(rows*m.emTop)+4
  const occupied=new Int32Array(w*h).fill(-1)
  for(let i=0;i<fileCount;i++){
    const x=m.px[i],y=m.py[i]
    const cell=2+Math.floor((x+m.emWidth/2)*rows)+w*(2+Math.floor((y+m.emTop/2)*rows))
    if(occupied[cell]!==-1)continue
    const radius=particleSize(m,i)
    let free=true
    for(let j=cell-2*w;j<=cell+2*w&&free;j+=w)for(let p=j-2;p<=j+2;p++){
      const k=occupied[p]
      if(k<0)continue
      const gap=(radius+particleSize(m,k))/(2*rows)
      if((x-m.px[k])**2+(y-m.py[k])**2<gap*gap){free=false;break}
    }
    if(free){
      occupied[cell]=i
      dots.push(i)
    }
  }
  m.cloud.set(rows,dots)
  return dots
}
