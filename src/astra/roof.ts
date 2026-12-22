import {Build,copper,iron,slate,snow,masonry,inlay,windowBay} from './build.ts'
import {rand} from '../stage/math.ts'
import type {Pt} from './route.ts'

const stack=masonry(0x78494b)
const edge=0x978c89

// Keep the luminous glazing in the reveal and the four exposed edges dark.
function windowLight(b:Build,x:number,y:number,z:number,w:number,h:number,style:number,id:number){
  const l=x-w/2,r=x+w/2,t=y+h*.5,s=y-h*.5
  b.face([l,s,z],[r,s,z],[r,t,z],[l,t,z],windowBay(style,id))
}
function chimney(b:Build,x:number,y:number,z:number,h:number,pair:boolean){
  const cap=y+h,w=pair?1.72:1.09
  b.box(x,y+h/2,z,w,h,1.04,stack)
  b.box(x,cap,z,w+.22,.39,1.23,edge,snow)
  for(const pos of pair?[-.404,.404]:[0]){
    b.box(x+pos,cap+.442,z,.466,.64,.491,stack)
    b.box(x+pos,cap+.75,z,.565,.214,.573,iron,snow)
  }
}

// The streets that appear in profile beneath the flight. Mix narrow
// gables facing the harbour with longer, lower ridges running across it.
export function rooftops(b:Build,x:number,base:number,z:number,w:number,d:number,h:number,id:number){
  const style=rand(id*5.71)
  const y=base+.055,rise=Math.max(3.17,h*(.73+.21*rand(id*7)))
  const peak=y+rise
  b.box(x,base-.18,z,w+.17,.45,d+.17,slate)
  b.box(x,base+.04,z,w+.42,.176,d+.41,edge,snow)
  if(style<.339){
    const finish=masonry(id%2?0x81656c:0x565777)
    const front=z+d*.5,back=z-d*.5
    for(const v of [front,back])b.tri([x-w/2,y,v],[x+w/2,y,v],[x,peak,v],finish)
    windowLight(b,x,y+.254*rise,front+.041,w*.272,rise*.484,(id+1)%4,id+377)
    b.box(x,y+.076,front+.047,w*.30,.18,.235,edge,snow)
    const a:Pt=[x,peak+.091,front+.234],c:Pt=[x,peak+.091,back-.234]
    for(const sign of [-1,1]){
      const u=x+sign*(w/2+.169)
      const v:Pt=[u,y,a[2]],k:Pt=[u,y,c[2]]
      b.face(v,k,c,a,inlay(1),3)
      b.beam([u,y-.141,v[2]],a,.269,.313,slate)
      b.beam(v,a,.316,.187,snow)
    }
    b.beam(a,c,.377,.21,snow)
    if(rand(id)>.64)b.rod([x,peak,a[2]],[x,peak+1.747,a[2]],.106,copper,5,.036)
    if(style<.22)chimney(b,x+.26*w,y,z-.27*d,.66*rise,false)
    return
  }
  const mansard=style<.65
  const shoulder=mansard?y+rise*.638:peak
  const depth=mansard?d*.64:.353
  const width=mansard?w*.69:w*(style<.898?.935:.244)
  b.taper(x,y,z,w+.32,d+.32,shoulder,width,depth,inlay(1),slate,3)
  if(mansard){
    b.box(x,shoulder,z,width+.272,.163,depth+.343,copper,snow)
    b.taper(x,shoulder+.073,z,width+.081,depth+.15,peak,width*.8,.318,iron,snow,2)
    // Two recessed roof lights under separate snow caps.
    const a=z+d*.5+.15
    for(const side of [-1,1]){
      const u=x+side*w*.205
      const deep=d*.184
      b.box(u,y+.651,a+.077-deep/2,1.629,1.38,deep,slate)
      windowLight(b,u,y+.699,a+.149,1.329,1.17,id%4,id+318+side)
      b.box(u,y+1.32,a+.103-deep/2,1.986,.293,deep+.346,iron,snow)
      b.box(u,y+.127,a+.158,1.666,.17,.283,edge,snow)
    }
  }
  b.box(x,peak,z,width*(mansard?.8:1)+.18,.187,.449,snow)
  if(style>.925||rand(id*3.1)<.71){
    const side=rand(id*8)>.5?1:-1
    chimney(b,x+side*(.13+rand(id+6)*.131)*w,y,z+.082*d,rise+.313,style>.75)
  }
}
