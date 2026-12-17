import {type C,type Point,type Ink,paint,tint,oval} from '../overture/paint.ts'
import {playerAt} from './ball.ts'

type Pose=ReturnType<typeof playerAt>
type Project=(x:number,y:number,z:number)=>Point
const rubber='M-134 -2C-132 -61 -66 -129 12 -130C87 -132 139 -74 137 -6C135 68 64 138 -16 135Q-31 134 -42 127Z'
const ink='#16141b'

function blade(c:C,{project}:Pose){
  const [xx,yx]=project(1,0,0),[xy,yy]=project(0,1,0)
  // Each rubber and the ply between them occupy their own depth plane.
  for(const depth of [-9,-4.3,8.2]){
    const [x,y]=project(0,0,depth)
    c.save();c.transform(xx,yx,xy,yy,x,y)
    paint(c,'M-134 -2C-135 29 -132 64 -195 107L-138 161Q-73 103 -42 127Z',
      tint(c,-145,55,-90,124,'#a96d37','#f8cc81','#ac733d'),4.7,ink)
    const color=depth===-9?'#bb3a2a':depth<0?tint(c,-111,-90,63,120,'#fff1bf','#e4aa5e','#ae693a'):
      tint(c,4,-133,-67,144,'#56473c','#383230','#262628','#1e1f23')
    paint(c,rubber,color,depth===-9?6.3:3.77,ink)
    if(depth>0){
      paint(c,'M-130 -13C-114 -104 -4 -153 67 -113C-13 -141 -102 -95 -130 -13Z','#a98c70')
      paint(c,'M-110 9L-61 62 M-91 15L-69 42 M92 71L71 93',null,2.3,'#19182287')
    }
    c.restore()
  }
}

// Cross-sections perpendicular to the forearm. The opening of the
// cuff broadens as the hand turns toward the player at the far end.
function sleeve(c:C,bat:HTMLImageElement,p:Project){
  const [x,y]=p(373,320,39),[u,v]=p(417,320,39)
  const angle=Math.atan2(v-y,u-x)
  c.save()
  c.translate(x,y);c.rotate(angle)
  c.scale(1.59,1)
  c.drawImage(bat,0,0,372,506,-377,-320,378,506)
  c.restore()
  const band=new Path2D(),opening=new Path2D()
  for(let i=0;i<=48;i++){
    const q=Math.PI*i/24
    const start=p(355,320+56*Math.cos(q),39+49*Math.sin(q))
    const end=p(411,320+52*Math.cos(q),39+44*Math.sin(q))
    if(i<=24)band.lineTo(...start)
    if(i>=24)band.lineTo(...end)
    opening.lineTo(...end)
  }
  opening.closePath();band.closePath()
  const fabric=tint(c,x,y-55,x,y+56,'#61564e','#353641','#252532','#14161f')
  paint(c,band,fabric,4.5,ink)
  paint(c,opening,tint(c,x,y-50,x,y+36,'#393840','#15151d','#10121f'),4.2,ink)
  paint(c,'M'+p(345,272,49)+'L'+p(399,275,55),null,3.8,'#8973649c')
}

function handle(c:C,p:Project){
  const [x,y]=p(432,428,0),[u,v]=p(554,321,0)
  c.save()
  c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
  const length=Math.hypot(u-x,v-y)
  const end=Math.sqrt(Math.max(0,1-(length/Math.hypot(122,107))**2))*24
  paint(c,'M0 -26Q'+length*.7+' -20 '+length+' -27V27Q70 20 0 26Z',
    tint(c,0,-26,0,26,'#794220','#e2a458','#a8763f','#5e3623'),4.65,ink)
  paint(c,'M4 -9L65 -9 M7 13Q18 11 63 11 M16 8L81 6',null,2.1,'#6b391f95')
  oval(c,0,0,end,26,tint(c,-6,-26,3,23,'#e7b669','#a8713b','#744327'),0,4.21,ink)
  paint(c,'M0 -18L0 20',null,2.6,'#6a3825ae')
  c.restore()
}

// Landmarks on the back of the hand, following the illustration in
// bat.webp. The knuckles wrap around the handle, the index pad rests
// against the near rubber, and the other fingertips turn out of sight.
function hand(c:C,p:Project){
  const [x,y]=p(462,264,57),[,v]=p(511,401,19)
  const shade=tint(c,x,y,x,v,'#ffda9c','#fac78e','#e9a172','#d88961','#9c573b')
  const line=(d:string,color:Ink|null,width=0,edge=ink)=>paint(c,d,color,width,edge)
  // Side of the folded fingers farther from the lens.
  line('M'+p(484,330,24)+'L'+p(557,308,8)+
    'Q'+p(601,348,-9)+' '+p(580,362,-16)+
    'Q'+p(578,374,-11)+' '+p(554,379,-9)+
    'Q'+p(541,405,-6)+' '+p(505,395,6)+'Z','#944d35',4.6)
  const back='M'+p(405,281,35)+
    'C'+p(440,283,46)+' '+p(479,256,57)+' '+p(509,265,60)+
    'Q'+p(517,266,57)+' '+p(535,268,54)+
    'Q'+p(548,267,49)+' '+p(569,279,43)+
    'C'+p(600,292,36)+' '+p(649,321,25)+' '+p(660,337,22)+
    'C'+p(671,358,22)+' '+p(647,359,23)+' '+p(630,347,25)+
    'Q'+p(596,326,33)+' '+p(571,320,37)+
    'L'+p(587,345,26)+
    'Q'+p(596,367,17)+' '+p(562,376,21)+
    'Q'+p(562,396,19)+' '+p(538,393,26)+
    'Q'+p(525,413,25)+' '+p(499,396,35)+
    'C'+p(462,388,45)+' '+p(445,381,46)+' '+p(421,368,41)+
    'L'+p(405,366,35)+
    'C'+p(410,351,64)+' '+p(415,308,70)+' '+p(405,281,35)+'Z'
  const mask=line(back,shade,4.75)
  c.save();c.clip(mask)
  line('M'+p(409,283,39)+'Q'+p(478,248,45)+' '+p(550,269,49)+
       'L'+p(473,288,64)+'L'+p(421,291,54)+'Z','#ffdb9f')
  line('M'+p(393,342,58)+'Q'+p(496,395,59)+' '+p(502,382,44)+
    'L'+p(517,394,42)+'L'+p(541,388,34)+'L'+p(533,417,27)+'L'+p(427,392,39)+'Z','#8d453099')
  for(const i of [0,1,2]){
    const a=569-19*i,b=320+14*i
    line('M'+p(a-12,b-14,53)+'Q'+p(a-4,b-9,44)+' '+p(a+2,b+4,37)+
      'L'+p(a+15,b+24,30)+'Q'+p(a-6,b+1,42)+' '+p(a-12,b-14,53)+'Z','#703527bc')
    if(i)line('M'+p(a+10,b+12,27)+'Q'+p(a+21,b+33,23)+' '+p(a+13,b+44,18),null,3.6,'#462016')
  }
  line('M'+p(465,311,72)+'L'+p(523,315,70)+'Q'+p(493,316,76)+' '+p(465,311,72)+'Z','#ad6349')
  line('M'+p(545,286,49)+'Q'+p(590,290,38)+' '+p(641,329,25)+
    'Q'+p(600,306,40)+' '+p(545,286,49),'#ffda9b92')
  line('M'+p(649,332,23)+'Q'+p(633,342,27)+' '+p(655,350,24)+
    'Q'+p(663,341,23)+' '+p(649,332,23),'#f9bc88',1.85,'#aa5b3c')
  line('M'+p(544,293,55)+'Q'+p(551,294,57)+' '+p(555,306,56)+
    ' M'+p(611,308,30)+'L'+p(606,314,33)+' M'+p(617,310,29)+'L'+p(613,315,31),null,2.11,'#995436')
  c.restore()
}

export function drives(c:C,t:number,bat:HTMLImageElement){
  const pose=playerAt(t)
  const {x,y,k,project}=pose
  const p:Project=(u,v,d)=>{
    const [a,b]=project(u-661,v-229,d)
    return [a,b]
  }
  c.save();c.translate(x,y);c.scale(k/.9,k/.9)
  sleeve(c,bat,p)
  blade(c,pose)
  handle(c,p)
  hand(c,p)
  c.restore()
}
