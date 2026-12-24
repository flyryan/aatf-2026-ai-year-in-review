import {CatmullRomCurve3,Euler,Matrix4,Quaternion,Vector3} from 'three'

// Where the two films stand, in the station's own metres.
export type V3=[number,number,number]
export const pane={at:[-3.4,1.55,-6.2] as V3,turn:.42,w:3.2,h:1.8}
export const facing=new Vector3(Math.sin(pane.turn),0,Math.cos(pane.turn))
// Skunky's glass: where it stands in the first seconds of the picture, measured
// there, and the spot of floor below it.
const rimAt=(.459-.5)*pane.w
export const glass=new Vector3(pane.at[0]+Math.cos(pane.turn)*rimAt,0,pane.at[2]-Math.sin(pane.turn)*rimAt)

// The water in it, a hand's breadth before the picture. The spark that comes over
// from the pool settles here, and from here the picture lights up.
export const water:V3=[glass.x+facing.x*.05,pane.at[1]+(.5-.676)*pane.h,glass.z+facing.z*.05]
export const arrives={wide:-.8,tall:.4} as const

// One unit of the paper town, in metres.
export const unit=.2
export const sheet={at:[4.7,.017,-7.6] as V3,turn:-.12}
export const desk=new Matrix4().compose(new Vector3(...sheet.at),new Quaternion().setFromEuler(new Euler(0,sheet.turn,0)),new Vector3(unit,unit,unit))
export const inTown=(p:V3)=>new Vector3(...p).applyMatrix4(desk)

// The score's way out. On a wide screen it leaves over the right end of the strip
// on Astra's page where its notes are printed, and passes to the right of us.
// Upright it comes off the page's foot and runs under us like a road. Either way
// it ends as one line at the near edge of the sheet.
const side=Math.cos(pane.turn),back=Math.sin(pane.turn)
const beside:V3[]=[[pane.at[0]+side*3.02,.78,pane.at[2]-back*3.02+.04],[.35,.86,-7.05],[1.2,1.0,-6.1],[1.8,1.12,-4.9],[2.1,1.15,-3.6],[2.45,1.05,-2.5],[2.95,.85,-2.15],[3.55,.5,-2.9],[4.05,.18,-4.1],[4.45,.03,-5.25]]
const below:V3[]=[[pane.at[0]+facing.x*.20,.07,pane.at[2]+facing.z*.20],[-2.72,.07,-4.68],[-1.9,.07,-2.84],[-1.1,.07,-1.05],[-.1,.07,.25],[1.35,.07,-.05],[2.9,.06,-1.9],[4.0,.05,-4.0],[4.45,.03,-5.25]]
export const steps=48
function lay(marks:V3[],flat:boolean){
  const curve=new CatmullRomCurve3(marks.map(p=>new Vector3(...p)),false,'centripetal');curve.arcLengthDivisions=600
  const way=Array.from({length:steps},(_,i)=>curve.getPointAt(i/(steps-1)))
  // Which way pitch goes up, at each step, and how far for a semitone.
  const lift=way.map((_,i)=>{
    const d=curve.getTangentAt(i/(steps-1))
    return flat?new Vector3(d.z,0,-d.x).normalize().multiplyScalar(.070):new Vector3(0,.0335,0)
  })
  return {way,lift,whole:curve.getLength()}
}
export const ways={wide:lay(beside,false),tall:lay(below,true)}

// A place by the pane: to its right, how high, and how far in front of the glass.
const off=(right:number,y:number,out:number):V3=>[pane.at[0]+side*right+facing.x*out,y,pane.at[2]-back*right+facing.z*out]
// The whale's nose: seconds, then the place. It comes through the glass where the
// film's own whale holds its nose, and the way that one is swimming.
export const course:[number,...V3][]=[
  [12.75,...off(1.0,1.42,-.06)],[13.4,...off(1.50,1.52,.42)],[14.2,...off(1.97,1.84,1.78)],[14.9,.15,2.15,-3.85],[15.5,1.30,2.12,-3.05],[16.1,2.10,1.55,-2.75],[16.8,2.85,0,-3.25],[17.8,3.6,-2.2,-4.0],[19,4.2,-4.4,-4.9]
]
export const dive:V3=[2.85,0,-3.25]
