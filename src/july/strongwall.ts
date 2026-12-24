import type {C,Point} from '../overture/paint.ts'

// The archive's right wall as a plane in space. The five numbers come from the
// painting: the rivets and the inner edge of the ring around the strongroom are
// a circle on this wall, seen from a camera level with the middle of the picture.
// Lengths are in radii of the opening. `along` runs down the hall towards us,
// `up` from the center of the ring and `out` from the wall into the hall.
const eye=500,vanish=325,horizon=261.374
const center=745.252,size=103.799,nearer=.243,above=.253
const a=(eye-vanish)*nearer/size,b=Math.sqrt(1-a*a)
const depth=b/nearer,focal=size*depth,side=(center-eye)/size
export const floor=-1.115
export const camera={along:depth*b-side*a,out:side*b+depth*a}

// A mirror image in the floor has its own eye level. It is drawn upside down.
export type Seen={level:number,rise:number}
export const upright:Seen={level:horizon,rise:above}
export const mirrored:Seen={level:-horizon,rise:-2*floor-above}
export function project(s:Seen,along:number,up:number,out:number):Point{
  const k=focal/(depth-along*b-out*a)
  return [eye+k*(side+along*a-out*b),s.level-k*(up+s.rise)]
}
export const scaleAt=(along:number,out:number)=>focal/(depth-along*b-out*a)

// Lay a square picture on any upright plane. Uprights stay upright, so every
// column of the screen shows one column of the picture at its own scale.
// Columns begin on whole pixels, which leaves no seams, not even when it fades.
export type Plane={along:number,out:number,du:number,dn:number}
export function lay(c:C,im:HTMLCanvasElement,s:Seen,plane:Plane,middle:number,half:number,back=false,pace=1){
  const {along,out,du,dn}=plane
  const x1=side+along*a-out*b,dx=du*a-dn*b,z1=depth-along*b-out*a,dz=-du*b-dn*a
  const seen=(p:number)=>eye+focal*(x1+p*dx)/(z1+p*dz)
  if(Math.min(z1+(middle-half)*dz,z1+(middle+half)*dz)<.2)return
  const ends=[seen(middle-half),seen(middle+half)].sort((m,n)=>m-n)
  const m=c.getTransform(),first=Math.floor(ends[0]*m.a+m.e),last=Math.ceil(ends[1]*m.a+m.e)
  const where=(d:number)=>{const k=((d-m.e)/m.a-eye)/focal;return (x1-k*z1)/(k*dz-dx)}
  const column=(p:number)=>{
    const u=(p-middle+half)/(2*half)*im.width
    return Math.max(0,Math.min(im.width,back?im.width-u:u))
  }
  let p=where(first)
  for(let d=first;d<last;d+=pace){
    const q=where(d+pace),from=column(p),to=column(q),k=focal/(z1+(p+q)*.5*dz)
    if(Math.abs(to-from)>.01){
      c.drawImage(im,Math.min(from,to),0,Math.abs(to-from),im.height,
        (d-m.e)/m.a,s.level-k*(half+s.rise),pace/m.a,2*half*k)
    }
    p=q
  }
}

// Something small on such a plane is drawn directly: near one point the view of
// a plane is a plain stretch and shear. Lengths are 1/unit of a radius.
export function tangent(c:C,s:Seen,{along,out,du,dn}:Plane,p:number,up:number,unit:number){
  const z=depth-(along+p*du)*b-(out+p*dn)*a,x=side+(along+p*du)*a-(out+p*dn)*b
  const dx=du*a-dn*b,dz=-du*b-dn*a,k=focal/z
  c.transform(k*(dx-x*dz/z)/unit,k*dz/z*(up+s.rise)/unit,0,k/unit,eye+k*x,s.level-k*(up+s.rise))
}
