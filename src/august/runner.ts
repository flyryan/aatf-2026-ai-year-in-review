import {type C,type Point,paint,oval,tint,spot,TAU} from '../overture/paint.ts'
import {stride} from './stride.ts'
import {box,edge,flare} from './stage.ts'

type Step=ReturnType<typeof stride>
const rim='#211e29',shadow='#273043',steel='#667185',pearl='#fffbeb',gold='#c08452'
function joint(c:C,p:Point,r:number,near:boolean){
  c.save();c.translate(...p);c.scale(r/16,r/16)
  oval(c,0,0,15.7,15.7,tint(c,-12,-12,12,10,'#c2c0ac','#434654','#1b2231','#706768'),0,1.8,rim)
  oval(c,.9,.38,12,12,tint(c,2,-12,2,11,'#0d1523','#1e2835','#333648'),0,1.15,rim)
  oval(c,2,0,9,9,tint(c,-1,-9,1,9,near?'#fbdfa2':'#b3b09d','#6b6e77','#262e42'),0,1.1,rim)
  oval(c,2,0,6.71,6.71,tint(c,-5,-4,10,0,'#556077','#2b364b',steel),0,1,shadow)
  oval(c,2,0,4.95,4.95,tint(c,-2,-4,6,4,'#1b2230','#364759'),0,.56,'#99836b')
  for(let i=0;i<7;i++){
    oval(c,12.68,0,1.04,1.04,rim,0,.2,steel);c.rotate(TAU/7)
  }
  c.restore()
}

// Draw in bone coordinates. Both plates and the bearing at the joint
// use the same points as the inverse kinematics and the contact shadow.
function beam(c:C,p:Point,q:Point,size:number,back:boolean,lower:boolean){
  const d=Math.hypot(q[0]-p[0],q[1]-p[1])
  c.save()
  c.translate(...p);c.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]))
  c.scale(d/90,size/18)
  const porcelain=back?['#eee1c9','#d6d6d3','#989ca9','#696e81','#30384a']:
    ['#fff9d1','#fffef1','#e3e0d8','#bdc0cb','#727c94']
  const shell=tint(c,24,-17,26,16,...porcelain)
  box(c,-1,-9,91,18,8,tint(c,0,-9,0,9,'#424863','#1c212d','#242939'),1.35,rim)
  box(c,42,-7.4,41,9,3,tint(c,0,-7,0,5,'#fff7d5','#6b7486','#afadab','#4f535c'),1.25,rim)
  if(lower){
    paint(c,'M9 -9L20 -14Q26 -17 39 -13L80 -6L74 4L51 8Q24 14 13 7Z',shell,1.75,rim)
    paint(c,'M11 6L26 3L57 5L47 9Q20 14 11 6Z','#636f86')
    paint(c,'M18 9L19 0L35 1L67 4L46 12L24 13Z',tint(c,0,0,0,13,'#b0b5bf','#637084','#485060'),1.12,rim)
    paint(c,'M21 1L22 6L44 8M26 -7L30 -9L52 -7',null,.7,shadow)
    paint(c,'M23 -14Q34 -16 66 -8L36 -11Z',pearl)
    edge(c,[54,-10],[58,-3],.79,shadow)
    edge(c,[17,10],[33,14],1.84,rim)
    edge(c,[33,14],[65,8],1.26,rim)
  }else{
    paint(c,'M-1 -12Q8 -25 35 -22Q52 -20 72 -13L82 -7L75 9Q27 22 6 11Z',shell,1.7,rim)
    paint(c,'M5 -7Q18 -20 28 -19Q51 -20 72 -11Q38 -18 5 -7Z',back?'#d5d4cf':'#fffde2')
    paint(c,'M10 8L25 8L61 4L70 -4L80 -2L75 8Q33 19 11 11Z',back?'#515769':'#9da3b2')
    paint(c,'M13 4Q26 11 58 4L65 -10L58 -14L28 -17',null,.72,'#555864')
    paint(c,'M18 11Q40 14 60 9L66 11Q30 19 19 14Z','#485063',.68,shadow)
    edge(c,[27,-5],[45,-5],1.12,back?steel:gold)
    for(let i=0;i<3;i++)edge(c,[23+4*i,4],[25+4*i,1],.8,rim)
  }
  for(const [x,y] of [[24,-9],[48,-6],[58,1]])oval(c,x,y,.86,.86,'#313a4b')
  c.restore()
}

function leg(c:C,s:Step,near:boolean){
  const {angle,hip,knee,foot}=s
  beam(c,knee,foot,16,!near,true)
  c.save();c.translate(...foot);c.rotate(angle)
  paint(c,'M-14 11L-16 -3L-9 -11L7 -8L12 -3L29 2Q36 5 35 12L27 14H-11Z',
    tint(c,0,-10,1,11,near?pearl:'#bec0c4','#d0cfcf','#8994a5','#344258'),1.71,rim)
  paint(c,'M-14 11L-3 9L18 9L33 7L35 11L27 14H-11Z','#283649',1.56,rim)
  // The outer tip curves up. Only the tread touches the ground.
  paint(c,'M-10 6L-1 8L10 3L26 2M12 1L10 6M14 2L13 7M17 2L16 6',null,.9,shadow)
  edge(c,[-8,12],[23,12],.85,gold)
  joint(c,[0,0],7.21,near)
  c.restore()
  beam(c,hip,knee,18,!near,false)
  joint(c,knee,12.77,near)
  joint(c,hip,17.5,near)
}

function arm(c:C,s:Step,near:boolean){
  const {shoulder,elbow,hand,fore}=s
  beam(c,shoulder,elbow,11.5,!near,false)
  beam(c,elbow,hand,12.3,!near,true)
  joint(c,elbow,9.48,near)
  joint(c,hand,6.24,near)
  c.save();c.translate(...hand);c.rotate(-fore)
  paint(c,'M-7 1Q-10 7 -7 18L-5 22L6 20L9 11L6 2Z',
    tint(c,-9,0,8,0,'#484c5a','#b4b9bd',near?pearl:'#bab5af'),1.52,rim)
  for(let i=0;i<4;i++){
    box(c,-6.5+i*3.1,14,3.2,7+(i%3),1.3,steel,.89,rim)
    edge(c,[-6+i*3.1,16],[-4.9+i*3.1,16.3],.67,'#f6dfb5')
  }
  paint(c,'M-7 7L-11 13L-9 18L-5 17L-3 12L1 10L1 7Z',near?'#cfcbbe':'#868992',1.38,rim)
  c.restore()
  joint(c,shoulder,18.7,near)
  c.save();c.translate(...shoulder)
  paint(c,'M-20 2C-26 -24 14 -32 20 -7L18 4L11 9L7 1Q-5 -4 -15 8Z',
    tint(c,-10,-17,12,5,near?pearl:'#c9c7c6','#e8e5d9','#aaafbc','#636f80'),1.6,rim)
  paint(c,'M-14 -13Q-1 -26 14 -14Q-1 -21 -14 -10Z','#ffeebf')
  edge(c,[6,-15],[11,-6],.94,'#50596c')
  c.restore()
}

function trunk(c:C,s:Step){
  c.save();c.translate(0,-s.high)
  c.rotate(.026*Math.sin(Math.PI*s.ph))
  paint(c,'M-11 -4L-9 -68L16 -102L40 -102L51 -67L30 -30L18 7Z',
    tint(c,-10,-74,49,-61,'#161b24','#546070','#222b3c','#0e141f'),1.84,rim)
  for(let i=0;i<4;i++){
    const x=3*i,y=-17-i*8
    edge(c,[x-5,y-8],[x+19,y],4.82,shadow)
    edge(c,[x-5,y-9],[x+19,y-2],1.22,steel)
  }
  edge(c,[23,-70],[4,-19],6.1,'#1e2530')
  edge(c,[23,-70],[4,-19],1.5,'#938975')
  paint(c,'M-22 1L-17 -20L-9 -29L25 -15L23 1L12 11H-11Z',tint(c,-10,-24,3,8,pearl,'#9199ac','#525d74'),1.78,rim)
  paint(c,'M-14 -26L6 -18L17 -12L11 -8L-16 -17Z','#656875',.96,rim)
  paint(c,'M-6 -58L-3 -89L17 -101L43 -99Q57 -92 54 -66L48 -59L46 -44L32 -34L17 -42L19 -50Z',
    tint(c,9,-89,35,-35,pearl,'#f6f2e7','#b4bac6','#59647a'),1.78,rim)
  paint(c,'M29 -87Q44 -83 53 -73L53 -65L43 -50L30 -50L23 -65Z',
    tint(c,36,-84,45,-49,'#fff4d0','#f9f7ec','#cac6bd'),1.38,rim)
  paint(c,'M46 -85L52 -75L51 -69L47 -72Z','#396e88',.94,'#485361')
  edge(c,[19,-44],[34,-40],1,shadow)
  for(let i=0;i<3;i++)edge(c,[30+i*3,-63],[32+i*3,-66],1.23,'#404858')
  // Independent neck damper. The visor stays trained on the lane.
  edge(c,[31,-97],[40,-118],15,rim)
  edge(c,[31,-97],[40,-118],8.5,steel)
  c.translate(41,-124+3*Math.cos(s.ph*TAU));c.rotate(.187-.023*Math.sin(Math.PI*s.ph))
  paint(c,'M-21 1C-26 -27 10 -32 20 -9Q24 2 16 24Q9 29 -10 19L-20 8Z',
    tint(c,-19,11,15,-19,'#505566','#9ba7bb','#e5e2db','#fffde8','#ffde90'),1.99,rim)
  paint(c,'M-20 2L-17 -7L-8 -4L-5 11L5 21L-2 22L-16 14Z','#747e93',1.23,shadow)
  paint(c,'M0 -3C6 -1 17 -3 22 0L18 19L14 23Q3 20 1 15L-2 3Z',
    tint(c,0,1,19,15,'#364964','#152336','#092138','#2c5069'),1.4,rim)
  paint(c,'M1 -2L21 1L19 5L4 2Z','#4e7181')
  paint(c,'M-13 -19Q6 -32 19 -6L13 -10Q4 -22 -13 -19Z','#fff2c0')
  edge(c,[7,6],[19,6.4],1.27,'#aefbff')
  flare(c,14,6,10,'#72dcff',.57)
  joint(c,[-10,6],7.3,true)
  edge(c,[-17,-4],[-12,-10],.85,shadow)
  edge(c,[-12,-10],[-1,-11],.85,shadow)
  c.restore()
}

export function drawRunner(c:C,t:number){
  const near=stride(t,0),far=stride(t,1)
  spot(c,-11,2.7,150,13,'#2311239c','#250f1e66','#180e1c00')
  for(const {foot,pivot} of [far,near]){
    const d=Math.abs(pivot[1])
    if(d<32){
      c.save();c.globalAlpha*=1-d/32
      spot(c,foot[0]+8,0,39+d,3+d*.21,'#160e11e5','#190d15a3','#15061200')
      c.restore()
    }
  }
  c.save();c.translate(3,-3)
  arm(c,far,false)
  leg(c,far,false)
  c.restore()
  trunk(c,near)
  leg(c,near,true)
  arm(c,near,true)
}
