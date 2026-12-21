import {type C,type Point,tint,paint} from '../overture/paint.ts'
import {dissolve,halo,pen} from './light.ts'

// Right-handed camera space. Positive z goes into the screen. Wing bends,
// bank and lighting all happen before the perspective divide.
export type Vec=[number,number,number]
export const delta=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const plus=(a:Vec,b:Vec):Vec=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const mul=(a:Vec,f:number):Vec=>[a[0]*f,a[1]*f,a[2]*f]
export const unit=(a:Vec):Vec=>mul(a,1/Math.max(1e-11,Math.hypot(...a)))
export const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const project=([x,y,z]:Vec):Point=>[x*4/z,y*4/z]
export type Pose={at:Vec,heading:Vec,roll:number,size:number,side?:Vec}
export type Paper=0|1

// A forked tail, the head folded back over the neck, a central ridge,
// and two creases per wing. Both birds keep the same topology at all times.
export function bird(p:Pose,phase:number,beat:number){
  const {at,roll,size}=p
  const forward=unit(p.heading)
  const base=p.side??unit(cross(forward,[0,1,0]))
  const vertical=unit(cross(forward,base))
  const lateral=plus(mul(base,Math.cos(roll)),mul(vertical,Math.sin(roll)))
  const up=cross(forward,lateral)
  const coord=(x:number,y:number,z:number):Vec=>plus(at,mul(
    plus(mul(forward,x),plus(mul(lateral,y),mul(up,z))),size/144))
  const keel=coord(-1,0,-19),peak=coord(1,0,5),stern=coord(-42,0,-3),neck=coord(31,0,5)
  const beak=coord(65,0,16),crown=coord(46,0,26)
  const facets:{a:Vec,b:Vec,d:Vec,index:number,depth:number}[]=[]
  function face(a:Vec,b:Vec,d:Vec,index:number){
    facets.push({a,b,d,index,depth:(a[2]+b[2]+d[2])/3})
  }
  const wingtips:Vec[]=[]
  for(const sign of [-1,1]){
    const n=coord(46,sign*6,13),r=coord(29,sign*7,0)
    const s=coord(-27,sign*10,1),a=coord(9,sign*10,6)
    face(crown,n,beak,4);face(n,r,crown,1);face(crown,neck,r,4)
    face(neck,r,keel,2);face(keel,r,s,1)
    face(r,a,neck,3);face(peak,neck,a,5);face(a,peak,s,3)
    face(s,peak,stern,3);face(s,stern,keel,1)
    // Two distinct streamers, much narrower and shorter than the wings.
    const tip=coord(-85,sign*24,7+Math.sin(phase-.78)*4*beat)
    const tail=coord(-38,sign*12,0)
    face(keel,tip,tail,2);face(tail,tip,stern,4);face(keel,s,tail,3)
    const kick=.246+beat*(.71*Math.sin(phase)-.05*Math.sin(phase*2))
    const outer=kick+.162+.474*beat*Math.sin(phase-1.38)
    const elbow=coord(22,sign*(11+40*Math.cos(kick)),6+40*Math.sin(kick))
    const mid=coord(-8,sign*(11+45*Math.cos(kick)),8+45*Math.sin(kick))
    const wrist=coord(-36,sign*(11+27*Math.cos(kick)),3+27*Math.sin(kick))
    const tipWing=coord(-29+8*Math.sin(phase)*beat,
      sign*(11+41*Math.cos(kick)+54*Math.cos(outer)),6+41*Math.sin(kick)+54*Math.sin(outer))
    face(a,s,wrist,3);face(a,wrist,elbow,5)
    face(wrist,mid,elbow,2);face(mid,elbow,tipWing,4);face(wrist,mid,tipWing,3)
    wingtips.push(tipWing)
  }
  return {facets:facets.sort((i,j)=>j.depth-i.depth),wingtips,beak,stern,keel,up,forward,lateral}
}

const ivory=['#7d3922','#a65e2a','#cd853c','#e8ae59','#ffd888','#ffe8aa','#ffefc1','#fff6db','#fffdea']
const vermilion=['#5e131c','#82231d','#b9321a','#e24619','#ff642d','#ff8839','#ffac52','#ffe291','#fff7ce']
const sun=unit([-.36,-.81,-.46] as Vec)
export function fold(c:C,p:Pose,phase:number,beat:number,color:Paper,scale:number,backlight=1){
  const body=bird(p,phase,beat),xs=color?vermilion:ivory
  const xy=(a:Vec):Point=>[4*scale*a[0]/a[2],4*scale*a[1]/a[2]]
  const span=p.size*scale*4/p.at[2]
  const weight=Math.max(.37,span*.0057)
  const [sx,sy]=xy(p.at)
  dissolve(c,backlight*.81,()=>{
    c.globalCompositeOperation='screen'
    halo(c,sx,sy,span*1.17,span*1.1,color?'rose':'gold')
  })
  c.save()
  for(const {a,b,d,index} of body.facets){
    const pa=xy(a),pb=xy(b),pd=xy(d)
    const normal=unit(cross(delta(b,a),delta(d,a)))
    const light=dot(sun,normal)*(dot(normal,a)<0?1:-1)
    const shade=Math.max(0,Math.min(xs.length-3,Math.round(index+light*1.42-1)))
    const g=tint(c,pa[0],pa[1],pd[0],pd[1],xs[shade],xs[shade+2])
    const h=pen(c,[pa,pb,pd],g,weight,color?'#5f1e12':'#774025')
    c.save();c.clip(h)
    c.translate(0,weight*.91)
    paint(c,h,null,weight*1.02,color?'#ffcd88ab':'#fff1becc')
    c.restore()
  }
  c.restore()
  return body
}
