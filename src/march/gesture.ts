import {type C,type Point,paint,tint,mix,spot,oval} from '../overture/paint.ts'
import {type Reach,bones} from './reach.ts'

const ink='#19151b'

// U follows the upper arm, F the forearm. H describes the knuckles,
// starting at the pad of the index finger. The hooked middle fingers
// fold in as the index opens. All three frames meet in one outline.
export function nearArm(c:C,{tip,wrist,elbow,shoulder,curl,reach,touch}:Reach){
  const [x,y]=elbow,[tx,ty]=tip
  const ax=(x-shoulder[0])/bones.upper,ay=(y-shoulder[1])/bones.upper
  const bx=(x-wrist[0])/bones.fore,by=(y-wrist[1])/bones.fore
  const U=(a:number,r:number):Point=>[x+ax*a+ay*r,y+ay*a-ax*r]
  const F=(b:number,r:number):Point=>[x+bx*b-by*r,y+by*b+bx*r]
  const H=(a:number,b:number,u:number,v:number):Point=>[tx+mix(a,u,curl),ty+mix(b,v,curl)]
  const k=24/(1-ax*bx-ay*by)
  const inside:Point=[x-k*(ay-by),y+k*(ax-bx)]
  const [ix,iy]=inside

  const arm=new Path2D(`M${inside}
    Q${U(-51,-29)} ${U(-93,-30)}
    C${U(-136,-33)} ${U(-137,27)} ${U(-102,32)}
    C${U(-78,38)} ${U(-41,33)} ${U(-24,32)}
    Q${U(-3,33)} ${U(10,26)} L${U(4,26)}
    Q${U(18,24)} ${U(23,12)} L${U(15,16)}
    Q${F(8,29)} ${F(-10,28)}
    C${F(-41,30)} ${F(-65,19)} ${F(-85,17)}
    C${H(55,8,78,60)} ${H(50,10,69,62)} ${H(40,9,57,47)}
    C${H(29,18,52,55)} ${H(20,16,34,54)} ${H(18,13,31,38)}
    C${H(9,18,23,34)} ${H(2,14,22,25)} ${H(4,7,31,16)}
    Q${H(0,9,24,11)} ${H(-4,6,5,10)}
    C${H(-11,1,-11,9)} ${H(-8,-8,-12,-7)} ${H(1,-12,0,-9)}
    C${H(19,-22,20,-11)} ${H(32,-26,46,-4)} ${H(44,-27,69,18)}
    C${H(51,-28,78,26)} ${F(-89,-16)} ${F(-79,-18)}
    C${F(-61,-21)} ${F(-49,-24)} ${inside}Z`)

  // The wrist shadow lifts off first. At full extension the fingertip
  // casts a short shadow on the glass, above the shadow on the table.
  c.save()
  c.globalAlpha*=1-.9*reach
  spot(c,842,472,114,16,'#34130bba','#32160976','#2c130800')
  spot(c,795,478,57,7,'#170909ce','#210d0800')
  c.restore()
  if(reach>.53){
    c.save()
    c.globalAlpha*=(reach-.53)*1.67
    spot(c,tx+30,ty+16-3*touch,56,18,'#310f049b','#240b041e','#240b0400')
    c.restore()
  }
  c.save();c.clip(arm)
  // Light runs down the outside of the shoulder and over the knuckles.
  c.fillStyle=tint(c,...U(-111,-4),...U(22,4),'#40383b','#443d39','#393535','#302e32')
  c.fillRect(535,265,438,270)
  spot(c,...U(-77,-8),53,57,'#d3a77267','#c4955a00')
  spot(c,...F(-59,-21),80,52,'#e4b47154','#e7bf8100')
  spot(c,tx+22,ty-10-3*curl,74,50,'#f2c68156','#efc18500')
  spot(c,...F(-32,27),105,35,'#15131b99','#15131b00')
  paint(c,`M${U(-117,21)} Q${U(-90,42)} ${U(-31,24)}
    L${U(-43,30)} Q${U(-17,26)} ${U(-6,15)} L${U(-13,25)}
    Q${F(13,23)} ${F(-35,21)} L${F(-24,19)}
    Q${F(-41,22)} ${F(-92,11)} L${F(-104,10)}
    Q${H(42,6,68,55)} ${H(33,6,52,38)}
    Q${H(12,9,43,43)} ${H(18,4,32,10)}
    L${H(17,-2,19,6)} Q${H(-3,10,-3,9)} ${H(-11,1,-11,-1)}
    L${H(-23,57,-21,76)} L${F(-96,59)} L${F(42,62)} L${U(-115,70)}Z`,'#16151f97')
  paint(c,`M${U(-107,27)} Q${U(-86,36)} ${U(-30,30)}
    Q${U(-91,31)} ${U(-124,15)}Z`,'#bcccdf61')
  paint(c,`M${U(-104,-33)} Q${U(-63,-21)} ${U(-25,-21)}
    Q${U(-42,-27)} ${U(-37,-35)} L${U(-107,-37)}Z`,'#231b1e72')
  paint(c,`M${U(-85,-29)} Q${U(-60,-27)} ${U(-54,-22)}
    Q${U(-69,-25)} ${U(-95,-26)}Z`,'#f7c88b59')

  // Short, tapered brush marks follow the two contours as they turn.
  // These stay registered to the moving arm, including when seeking.
  const brush=new Path2D()
  for(let i=0;i<13;i++){
    const r=(i*7%15)*.74-5
    const d=i*11%17
    brush.moveTo(...U(-98+d,-19+r))
    brush.quadraticCurveTo(...U(-85+d,-23+r),...U(-69+d,-20+r))
    brush.quadraticCurveTo(...U(-86+d,-22+r),...U(-98+d,-19+r))
    brush.moveTo(...F(-94+d,-11+r))
    brush.quadraticCurveTo(...F(-69+d,-17+r),...F(-47+d,-15+r))
    brush.quadraticCurveTo(...F(-69+d,-16+r),...F(-94+d,-11+r))
    brush.moveTo(...H(4+d,-9+r,1+d,-5+r))
    brush.quadraticCurveTo(...H(17+d,-19+r,13+d,-6+r),...H(30+d,-22+r,29+d,-2+r))
    brush.quadraticCurveTo(...H(17+d,-18+r,13+d,-5+r),...H(4+d,-9+r,1+d,-5+r))
  }
  paint(c,brush,'#ffdc981d')

  // Keep the silver inlays on the fur. They stop short of the fold.
  for(let j=0;j<3;j++){
    const r=-7+j*10,a=-40+j*4
    const q=U(a,r-4)
    paint(c,`M${U(-95+j*4,r-2)} L${U(-76,r+1)} L${U(-63+j*3,r-5)} L${q}`,null,1.54,'#e7dac594')
    if(j!==1)oval(c,...q,2.74,2.74,'#504a43',0,1.5,'#ded2c0ca')
    if(j===1)oval(c,...U(-68,r-2),3.73,3.73,'#57524c',0,1.55,'#ded2c09d')
  }

  paint(c,`M${F(-81,17)} Q${F(-42,30)} ${F(-8,25)}
    Q${F(-6,36)} ${F(-90,21)}Z`,'#8792a040')
  paint(c,`M${F(-84,-15)} Q${F(-33,-25)} ${F(-21,-20)} Q${F(-45,-20)} ${F(-84,-15)}Z
    M${F(-75,-12)} Q${F(-51,-17)} ${F(-39,-15)} Q${F(-55,-15)} ${F(-75,-12)}Z`,'#efc48647')
  paint(c,`M${ix-11} ${iy} Q${ix+6} ${iy-3} ${ix+16} ${iy+10}
    Q${ix+7} ${iy+2} ${ix-11} ${iy}Z M${ix} ${iy} Q${ix+8} ${iy-10} ${ix+11} ${iy-10}
    Q${ix+6} ${iy-8} ${ix+2} ${iy}Z`,ink)
  for(let j=0;j<3;j++){
    const a=-71+j*5,r=-8+j*8
    const q=F(a,r)
    paint(c,`M${q} L${F(a+21,r-1)} L${F(a+31,r+3)} L${F(a+51,r+1)}`,null,1.45,'#d8c9ae99')
    if(j!==2)oval(c,...q,2.52,2.52,'#5b5144',0,1.51,'#e1d5bfcd')
  }
  spot(c,...H(6,4,25,16),20,13,'#27191e4d','#26171900')
  spot(c,...H(21,9,34,32),14,13,'#d89b5726','#a7885000')
  paint(c,`M${H(3,9,29,16)}
    Q${H(5,-5,35,10)} ${H(28,-9,49,8)}
    Q${H(11,-2,37,13)} ${H(6,9,31,18)}Z
    M${H(17,14,29,39)}
    Q${H(14,3,27,30)} ${H(36,-3,47,24)}
    Q${H(19,5,33,32)} ${H(20,15,32,41)}Z
    M${H(41,9,59,49)} Q${H(48,4,54,42)} ${H(54,4,52,40)}
    L${H(42,9,55,44)} Q${H(38,12,52,47)} ${H(33,12,45,46)}
    Q${H(39,10,51,50)} ${H(42,10,55,48)}Z`,ink)
  paint(c,`M${H(-4,-6,-6,-2)}
    Q${H(-1,-16,-2,-12)} ${H(27,-19,28,-5)}
    Q${H(9,-13,5,-7)} ${H(-4,-6,-6,-2)}
    M${H(9,5,27,28)} Q${H(13,-3,28,19)} ${H(27,-6,43,15)}
    Q${H(12,-1,32,19)} ${H(9,5,27,28)}
    M${H(22,9,34,39)} Q${H(23,3,35,33)} ${H(33,1,43,31)}
    Q${H(27,4,36,34)} ${H(22,9,34,39)}`,'#ffd59482')
  c.restore()
  paint(c,arm,null,2.22,ink)
}
