import {Build,blue,iron,slate,masonry,snow,light,copper,metal,windowBay} from './build.ts'
import {rand} from '../stage/math.ts'
import type {Pt} from './route.ts'

const stone=masonry(0x70596b), chalk=0x948491
const wood=0x573742,trim=metal(0x567488)
const gold=light(0xfeb461)
export const terrace=(x:number,row=0)=>-363-row*33+11*Math.sin(x/74)
export const piers=[-112,8,128,248]
export const moorings=[24,64]
export const quay={span:8,pitch:4.314,y:1.28,z:4.926}

function lamp(b:Build,[x,y,z]:Pt){
  b.box(x,(y+1.51)*.5,z,.134,y-1.51,.134,iron)
  b.taper(x,1.44,z,.51,.51,2.48,.34,.34,blue)
  b.box(x,y-.418,z,.49,.096,.53,copper)
  b.taper(x,y-.391,z,.379,.379,y+.348,.697,.697,gold)
  b.taper(x,y+.343,z,.82,.82,y+.651,.2,.2,iron,snow)
}
export function* lanterns(span:number):Generator<Pt>{
  const z=terrace(span)
  for(let k=0;k<15;k++){
    const x=span+4+k*8
    // Leave the landing directly behind each launch unobstructed.
    if(moorings.every(v=>Math.abs(x-v)>6)&&Math.abs(x)>12)
      yield [x,4.869,z+1.583]
  }
}

// Snow settles on the parapet, leaving a dark band of wet stone below.
// The break in the ironwork is where the landing steps reach the pontoon.
export function embankment(b:Build,span:number){
  const v=terrace(span)
  b.box(span+60,.168,v+1.34,120,2.62,2.78,stone,snow)
  b.box(span+60,1.36,v+2.68,120,.254,.444,chalk,snow)
  b.box(span+60,.389,v+2.73,120,.35,.219,slate)
  const row=Array.from(lanterns(span))
  for(const [i,p] of row.entries()){
    lamp(b,p)
    if(!i||p[0]-row[i-1][0]!==8)continue
    const wire:Pt[]=[]
    for(let j=0;j<=8;j++){
      const x=p[0]-j,y=p[1]-.17-1.22*(j/4)*(2-j/4)
      wire.push([x,y,p[2]])
      if(j&&j<8){
        b.box(x,y-.084,p[2],.092,.147,.092,iron)
        b.box(x,y-.212,p[2],.129,.172,.129,j%2?gold:light(0x8fd4cb))
      }
    }
    b.wire(wire,.024,slate,4)
  }
  for(let i=0;i<30;i++){
    const x=span+2+4*i
    const berth=moorings.some(v=>Math.abs(x-v)<4)
    const z=v+2.586
    const a=x-2
    if(i%2===0||berth){
      b.box(a,.592,z+.189,.612,1.868,.773,slate,snow)
      b.box(a,1.603,z+.028,.683,.28,.739,trim,snow)
      if(!berth)b.box(a,2.05,z,.317,1.21,.38,blue,snow)
    }
    if(berth)continue
    b.box(x,2.527,z,4.027,.083,.075,copper)
    b.box(x,1.919,z,4.027,.065,.058,iron)
    for(let j=0;j<4;j++)b.box(a+j,2,z,.098,1.05,.118,iron)
  }
  for(const x of moorings){
    if(x<span||x>=span+120)continue
    b.box(x,.734,v+4.31,17.89,.248,2,wood,snow)
    b.box(x,.606,v+4.44,17.86,.176,1.97,copper)
    for(const dir of [-1,1]){
      for(let k=0;k<4;k++){
        const y=1.426-.145*k,z=v+2.804+.279*k
        b.box(x+2*dir,y-.293,z,3.974,.567,.326,stone,snow)
      }
      b.box(x+4.024*dir,1.26,v+3.294,.243,.885,1.46,slate,snow)
      b.box(x+4.024*dir,1.917,v+3.92,.201,2.212,.202,iron)
      b.beam([x+4.024*dir,2.537,v+2.57],[x+4.024*dir,2.05,v+4.131],.151,.129,copper)
    }
    for(let k=-2;k<=2;k++){
      const a=x+quay.pitch*k
      b.box(a,.35,v+quay.z,.335,2.032,.333,wood)
      b.box(a,quay.y,v+quay.z,.382,.218,.385,copper,snow)
    }
  }
}

// The river faces the end walls of these houses. Give them gables and
// little loft windows on that elevation, visible from the waterline.
export function roofs(b:Build,x:number,y:number,z:number,w:number,d:number,h:number,id:number){
  const r=rand(id*53+107)
  const face=z+.473*d
  const cap=windowBay(id%4,1011+id)
  if(r<.39){
    const centre=x+(rand(id*81)-.5)*w*.394
    const size=w*(.23+.12*r)
    const bottom=y+.07,top=y+h*.75+.97
    const H=top-bottom
    const a:Pt=[centre-size,bottom,face],c:Pt=[centre+size,bottom,face]
    const tip:Pt=[centre,top,face],back:Pt=[centre,top,face-.386*d]
    b.tri(a,c,tip,stone)
    b.face(a,tip,back,[a[0],bottom,back[2]],slate)
    b.face(tip,c,[c[0],bottom,back[2]],back,slate)
    for(const p of [a,c]){
      b.beam(p,tip,.354,.217,chalk)
      b.beam([p[0],bottom+.14,face],[centre,top+.14,face],.352,.169,snow)
    }
    b.box(centre,bottom+.33*H,face+.03,1.14*size,H*.58,.078,cap)
    b.box(centre,bottom+.064*H,face+.048,1.28*size,.19,.293,chalk,snow)
    b.box(centre,top+.348,face,.079,1.12,.084,copper)
  }else if(r<.914){
    const alt=y+.253*h
    const count=r>.732?2:3
    for(let j=0;j<count;j++){
      const a=x+w*.71*((j+.5)/count-.5)
      const v=face-.071*d
      b.box(a,alt,v,1.996,2.03,1.873,slate)
      b.box(a,alt,v+.95,1.706,1.972,.061,cap)
      b.box(a,alt-.955,v+.726,2.036,.153,.696,chalk,snow)
      b.taper(a,alt+.917,v+.17,2.337,2.071,alt+1.839,.289,1.613,slate,snow)
      for(const dir of [-1,1])b.beam([a+dir*1.211,alt+.94,v+1.166],[a,alt+1.958,v+.985],.244,.168,snow)
    }
  }
}
