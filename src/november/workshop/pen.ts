import {type C,ease,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {alpha,bone,brass,edge,flare,ink,star} from './stage.ts'
import type {autograph} from './pledge.ts'

type Pose=ReturnType<typeof autograph>
export const shaft=214

// The light comes from the reading lamp on the left. The shadow of the
// tip meets it on the page, while the shaft casts much farther right.
export function penShadow({x,y,lift}:Pose){
  return {x:x+lift*.84,y:y+lift*1.31}
}

function shadow(c:C,p:Pose){
  const {angle,lift}=p
  const {x,y}=penShadow(p)
  c.save();c.translate(x,y)
  c.rotate(angle-1.04)
  spot(c,112,1,109+lift,21+lift,'#31192387','#31192354','#41181700')
  spot(c,66,2,64,13+lift,'#2214218c','#38191d00')
  alpha(c,1-ease(0,16,lift),()=>{
    spot(c,4,1,5.25,2.7,'#22142094','#22142000')
    spot(c,25,1,29,9,'#4e25287a','#4e252800')
    paint(c,'M0 0L18 -3L39 -2L42 9L18 6Z',
      tint(c,0,0,34,0,'#24111ca0','#4a24282b','#5f2e2100'))
  })
  c.restore()
}

function barrel(c:C){
  const metal=brass(c,-7,0,7,0)
  const enamel=tint(c,-8,0,8,0,'#152535','#40636a','#8da8a1','#234951','#112633','#07121e','#21414a')
  box(c,-7.52,-shaft,15.04,shaft-36,6.9,enamel,1.07,ink)
  for(const y of [-45,-41])box(c,-7.75,y,15.5,2.36,.84,metal,.68,ink)
  edge(c,[-4.3,6-shaft],[-4.3,-48],.67,'#eaf8e778')
  paint(c,'M-7 -39H7Q5 -31 6 -20H-6Q-5 -31 -7 -39Z',enamel,1,ink)
  for(let y=-35;y<-25;y+=2.18)edge(c,[-5.6,y],[5.6,y],.88,'#102132b3')
  // Two curved tines meet at the rolled end of the nib.
  paint(c,'M0 0Q-1.33 -6.3 -5.8 -14L-4.1 -20.4H4.1L5.8 -14Q1.2 -6.3 0 0Z',metal,.61,ink)
  paint(c,'M0 -.7L-3.9 -13L0 -10L4 -13Z','#ffebb1')
  paint(c,'M-4 -14L0 -11L4 -14M-4 -17L0 -14L4 -17',null,.54,'#6b3c29')
  edge(c,[0,0],[0,-9.1],.56,ink)
  oval(c,0,-9.13,.93,.93,ink)
  edge(c,[-3.62,-12.4],[-1.3,-5.4],.63,bone)
  box(c,-6.74,-23.2,13.48,3.49,1.1,metal,.74,ink)
  oval(c,0,0,.6,.6,'#142638')
}

export function pen(c:C,t:number,p:Pose){
  shadow(c,p)
  c.save()
  c.translate(p.x,p.y)
  c.rotate(p.angle)
  barrel(c)
  flare(c,0,0,14,'#ffd276',1-ease(30.05,30.42,t))
  star(c,-4.3,-14.2,2.73*pulse(t,32.12,.15))
  c.restore()
}
