import {DynamicDrawUsage,Vector3,type BufferAttribute,type Matrix4,type Mesh} from 'three'
import type {Kit} from '../station.ts'
import {sat} from '../../stage/math.ts'
import {line} from './line.ts'

// The red line on its last way: on from the river's end, over the painted desk and into
// a dot on the page. A stroke that lies in the hall would slide over the desk as one stiff
// piece while the camera turns, so here it is a thread that is pulled through: its way lies
// still in the picture as soon as the hall is gone, and every bit of it runs along that way,
// into the dot and out of sight.
// A place in the picture: from its middle to the right and up, in heights of the
// picture, and how many metres away.
export type Spot=readonly [x:number,y:number,away:number]
export interface Eye{
  // From the picture to the hall, and back.
  out:Matrix4
  back:Matrix4
  spot(p:Vector3):Spot
  place(s:Spot,to:Vector3):Vector3
  // How much of the picture's height a metre takes, one metre away.
  metre:number
}
const bits=220,steps=160
// It goes on as the river's line comes, from `from` by `by`, and runs to the dot in one calm
// S: past the words on the page, and in along the row of the dots, from the side of `comes`,
// as if a pen had come along that line. Where it has to climb to the dot it comes in from
// below right instead, or it would have to bend sharply.
export function way(from:Spot,by:Spot,to:Spot,comes:readonly [x:number,y:number]){
  const dx=to[0]-from[0],dy=to[1]-from[1],size=Math.hypot(dx,dy),climbs=Math.max(0,dy/size),turn=climbs*1.3
  const m=(.3+.15*climbs)*size/Math.hypot(by[0]-from[0],by[1]-from[1]),n=(.5-.15*climbs)*size/Math.hypot(...comes),[x,y]=comes,cos=Math.cos(turn),sin=Math.sin(turn)
  const [a,b]=from,c=a+(by[0]-a)*m,d=b+(by[1]-b)*m,[g,h]=to,e=g+(x*cos+y*sin)*n,f=h+(y*cos-x*sin)*n
  const at=(u:number):Spot=>{
    const v=1-u,A=v*v*v,B=3*v*v*u,C=3*v*u*u,D=u*u*u
    return [A*a+B*c+C*e+D*g,A*b+B*d+C*f+D*h,from[2]+(to[2]-from[2])*u]
  }
  const sums=[0];let last=at(0)
  for(let i=1;i<=steps;i++){const p=at(i/steps);sums.push(sums[i-1]+Math.hypot(p[0]-last[0],p[1]-last[1]));last=p}
  const length=sums[steps]
  return {length,
    // The place from which it is still so far to the dot, in heights of the picture.
    left(rest:number){
      const s=length-Math.min(length,Math.max(0,rest))
      let i=0,j=steps
      while(j-i>1){const m=(i+j)>>1;if(sums[m]<=s)i=m;else j=m}
      return at((i+(s-sums[i])/(sums[j]-sums[i]||1))/steps)
    }}
}
// How far its tip is, in lengths of its way: it sets out from rest and gets quicker all the
// time, so it passes the words only when the line has come down to its place. 1 is there.
export const pulled=(k:number)=>k<0?0:k*k*(3-k)/2
export interface Pull{
  // Where it goes on from the river's line, a place on that line right after it, and its end.
  from:Spot
  by:Spot
  to:Spot
  comes:readonly [x:number,y:number]
  // It sets out at `sets`, and its tip is there at `there`. The river's tail comes to `from`
  // at `frees`, and to `by` so many seconds later. All of it is in the dot at `gone`.
  time:number
  sets:number
  there:number
  frees:number
  takes:number
  gone:number
}
// `leans` is how hard the river's line leans where this one goes on.
export function thread(kit:Kit,{leaves,enters,leans,seed}:{leaves:number,enters:number,leans:number,seed:number}){
  // The ribbon is as wide as the river's: the wax is brighter the more a line exceeds its own
  // width, and the two would not be the same red.
  const width=leaves,l=line(kit,{points:[[0,0,0],[0,0,-1]],width,unrest:0,grain:bits,seed}),{geometry}=l.root.children[0] as Mesh
  const [places,along,info,lit]=['position','along','info','lit'].map(n=>geometry.getAttribute(n) as BufferAttribute),many=places.count/2-1
  for(const a of [places,along,info,lit])a.setUsage(DynamicDrawUsage)
  const own=(s:number)=>.86+.2*Math.sin(s*1.7+seed)+.14*Math.sin(s*6.3+seed*4)
  const p=new Vector3(),q=new Vector3(),tip=new Vector3()
  return {root:l.root,tip,through:l.through,dispose:l.dispose,
    pull(eye:Eye,{from,by,to,comes,time,sets,there,frees,takes,gone}:Pull){
      const w=way(from,by,to,comes),metre=eye.metre/to[2],run=(t:number)=>pulled((t-sets)/(there-sets))
      // Everything is counted from the dot. The tail goes on as quickly as it came along the
      // river, and ends a little quicker. What hung together when it left the river stays
      // together: between the tip and the tail it is drawn in evenly.
      const rest=w.length*(1-run(time)),long=w.length*run(frees),y=sat((time-frees)/(gone-frees))
      const pace=Math.min(.95,Math.hypot(by[0]-from[0],by[1]-from[1])/takes*(gone-frees)/w.length)
      const drawn=time<frees?1:(w.length*(1-y*(pace+(1-pace)*y))-rest)/long
      const near=Math.max(0,rest),back=Math.min(w.length,rest+long*drawn),of=(left:number)=>(long-(left-rest)/drawn)/metre
      l.set(of(near),back>near?of(back):of(near),0,1)
      eye.place(w.left(near),tip)
      if(back<=near)return
      for(let i=0;i<=many;i++){
        const left=back+(near-back)*i/many,s=of(left),e=metre*.05
        eye.place(w.left(left),p)
        eye.place(w.left(left+e),q);const x=q.x,y=q.y,z=q.z;eye.place(w.left(left-e),q);q.set(q.x-x,q.y-y,q.z-z).normalize()
        // It goes on as wide as the river's line is, and gets thinner towards the page.
        const slow=(leaves+(enters-leaves)*(1-left/w.length))/width,free=sat((w.length-left)/(metre*1.5)),press=(leans+(own(s)-leans)*free*free*(3-2*free))*slow
        // The river's line has lost its glow by now. This one gets its own on the way: a glow
        // right from the start would show where the two meet.
        const way1=sat((w.length-left)/(w.length*.55)),glows=way1*way1*(3-2*way1)
        for(const j of [2*i,2*i+1]){lit.setX(j,glows);places.setXYZ(j,p.x,p.y,p.z);along.setXYZ(j,q.x,q.y,q.z);info.setXYZW(j,s,j%2?1:-1,press,slow)}
      }
      places.needsUpdate=along.needsUpdate=info.needsUpdate=lit.needsUpdate=true
    }}
}
export type Thread=ReturnType<typeof thread>
