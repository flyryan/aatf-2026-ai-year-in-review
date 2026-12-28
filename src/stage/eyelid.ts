import type {C} from '../overture/paint.ts'

// The lids of a painted figure. Each eye is traced from its drawing, in the
// units the drawing is shown at: the painted eye with its ink, down to the line
// of the cheek, and the lash line open and shut. The lid is fur in the shades
// around the eye, and the lash line rides down on its edge.
// At its sides the lid may run out into the fur there: from x to x, and the shade
// at either end.
// A lash line runs from the end at the nose over the top to the outer corner,
// around the flick there, and back underneath: a start and seven curves.
export type Eye={eye:string,open:number[],shut:number[],fur:[number,number,...string[]],side?:[number,number,string,string],ink?:string}

const holes=new Map<string,Path2D>()
const hole=(d:string)=>{
  let path=holes.get(d)
  if(!path)holes.set(d,path=new Path2D(d))
  return path
}
export function eyelids(c:C,eyes:Eye[],shut:number){
  const u=Math.min(1,shut)
  if(u<.004)return
  for(const e of eyes){
    const p=e.open.map((v,i)=>v+(e.shut[i]-v)*u)
    // Halfway between the two sides of the lash line. As it closes the
    // lid tucks in under the line, over the last of the eye.
    const tuck=11*u**14
    const mid=(i:number,j:number)=>[(p[i]+p[j])/2,(p[i+1]+p[j+1])/2+tuck] as const
    const out=Math.sign(p[16]-p[0]),far=p[16]+out*20
    c.save()
    c.clip(hole(e.eye))
    c.beginPath()
    c.moveTo(p[0]-out*20,p[1]+tuck)
    c.lineTo(p[0],p[1]+tuck)
    c.bezierCurveTo(...mid(2,30),...mid(4,28),...mid(6,26))
    c.bezierCurveTo(...mid(8,24),...mid(10,22),...mid(12,20))
    c.lineTo(far,p[21]+tuck);c.lineTo(far,p[7]-90);c.lineTo(p[0]-out*20,p[7]-90)
    c.closePath()
    const [top,bottom,...shades]=e.fur
    const fur=c.createLinearGradient(0,top,0,bottom)
    shades.forEach((v,i)=>fur.addColorStop(i/(shades.length-1),v))
    c.fillStyle=fur;c.fill()
    if(e.side){
      const [x0,x1,a,b]=e.side,run=c.createLinearGradient(x0,0,x1,0)
      for(const [at,col] of [[0,a],[.06,a],[.36,a+'00'],[.6,b+'00'],[.94,b],[1,b]] as const)run.addColorStop(at,col)
      c.fillStyle=run;c.fill()
    }
    c.restore()
    c.beginPath()
    c.moveTo(p[0],p[1])
    c.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7])
    c.bezierCurveTo(p[8],p[9],p[10],p[11],p[12],p[13])
    c.quadraticCurveTo(p[14],p[15],p[16],p[17])
    c.quadraticCurveTo(p[18],p[19],p[20],p[21])
    c.bezierCurveTo(p[22],p[23],p[24],p[25],p[26],p[27])
    c.bezierCurveTo(p[28],p[29],p[30],p[31],p[0],p[1])
    c.closePath()
    c.fillStyle=e.ink??'#100a0c';c.fill()
  }
}
