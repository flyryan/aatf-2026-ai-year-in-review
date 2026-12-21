import {type C,type Point,oval,paint,tint} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {bone,brass,edge,flare,ink} from './stage.ts'

// From the printed airport plan into the night chart, both cameras
// follow this heading and the same airframe through the cut.
export const heading=-.51,runwayWidth=134,runwayHeight=102

export function plane(c:C,[x,y]:Point,angle:number,size:number,t:number,bank=0){
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(size/30,size/30)
  const metal=tint(c,8,-4,7,4,'#68a0b0','#fff9dd','#ffd485','#a36b3c')
  for(const sign of [-1,1]){
    c.save()
    c.scale(1,sign*Math.cos(bank))
    for(const [dx,dy] of [[0,12],[-6,19]]){
      box(c,dx-3,dy-1.95,9,3.9,1.68,brass(c,0,dy-2,0,dy+2),.9,ink)
      edge(c,[dx+5,dy-1.2],[dx+5,dy+1.2],1,'#ffe5ad')
    }
    paint(c,'M-11 3L-18 26L-14 26L13 3ZM-25 1L-29 12H-25L-15 2Z',
      tint(c,-18,27,-5,4,bank*sign>0?'#9ba8b4':'#ddbb79',bone,'#8eafba'),1.22,ink)
    paint(c,'M-8 4L-13 20L5 4Z','#90a7af')
    edge(c,[-17.5,24],[-13.8,24],1.96,'#c76837')
    c.restore()
  }
  paint(c,'M-32 0C-21 -4 1 -4.5 16 -4Q27 -3 31 0Q26 4 16 4C1 4.5 -21 4 -32 0Z',metal,1.32,ink)
  paint(c,'M22 -2.4Q28 0 22 2.4L20 2Q23 0 20 -2Z','#26374c')
  edge(c,[-30,0],[-20,0],2.36,'#b54a33')
  for(let i=0;i<9;i++)oval(c,i*3-10,-1.3,.74,.59,'#243a46')
  if(t>0){
    for(const sign of [-1,1]){
      const y=sign*25.4*Math.cos(bank),light=sign<0?'#ff6d54':'#96ffcf'
      oval(c,-16,y,1.46,1.46,light)
      flare(c,-16,y,8.7,light,.19+.79*Math.sin(6.7*t)**8)
    }
  }
  c.restore()
}
