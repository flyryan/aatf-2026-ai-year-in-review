import {type C,type Point,ease,mix,oval,paint,spot,tint} from '../../overture/paint.ts'
import {sat} from '../../stage/math.ts'
import {alpha,edge,ink,label,screw,steel,wire} from './stage.ts'
import {hand} from './reach.ts'

// The switch is never touched. The same poised finger returns when the
// November training date moves, at the far end of the chapter.
export const capRadius=60
export const capTop=-24
export function fingertip(approach:number,t:number):Point{
  const a=sat(approach)
  return [mix(283,1,a)+1.4*Math.sin(3.5*t),
    mix(-146,-48,a)-30*Math.sin(Math.PI*a)+1.37*Math.cos(4.13*t)]
}

function box(c:C,light:number){
  spot(c,26,108,147,46,'#331412e0','#210e1600')
  spot(c,6,100,134,29,'#110f17f4','#1d141800')
  wire(c,'M73 82Q146 84 147 56C149 18 169 19 270 9Q365 0 481 -53',9.13,'#29313a','#8b8d8b')
  const casing=tint(c,-96,16,85,104,'#314050','#1f333c','#111b24','#27363f')
  paint(c,'M-98 63L-78 4L85 17L99 77V112L80 120L-92 107L-98 103Z',casing,2.44,ink)
  paint(c,'M-93 66L-77 11L79 22L93 78V92L-93 78Z','#ca832d',1.7,ink)
  paint(c,'M-74 4L80 14Q85 14 86 20L99 77Q100 83 93 82L-95 69Q-99 68 -98 62L-82 9Q-80 4 -74 4Z',
    tint(c,-60,-3,87,94,'#ffd06d','#ffe791','#e8a342','#9b501e'),2.1,ink)
  paint(c,'M-89 63L-72 10L78 20L92 77Z',null,1.3,'#ffefab')
  for(const [x,y] of [[-85,58],[85,69],[-70,14],[73,23]])screw(c,x,y,3.2,x+.6)
  paint(c,'M-94 77L95 90L90 115L-93 102Z',casing,1.66,ink)
  edge(c,[-79,104],[73,116],1.12,'#72838c')
  c.save();c.transform(1,.067,0,1,0,0)
  alpha(c,light,()=>label(c,'STOP',0,95,22,'#fff7d8','900 Gotham',104))
  c.restore()
  oval(c,5,44,66,24,'#9c4d28')
  oval(c,0,40,60,24,tint(c,-60,16,46,52,'#4b4245','#1d2330','#363542'),0,2.1,ink)
  oval(c,0,35,53,21,steel(c,-34,17,53,55),0,1.6,ink)
  paint(c,'M-36 10H36V35C36 54 -36 54 -36 35Z',steel(c,-36,35,36,35),1.8,ink)
  oval(c,0,27,38,14,'#521919',0,1.45,ink)
  paint(c,'M-60 0H60L58 21C56 47 -57 47 -59 20Z',
    tint(c,-61,12,60,26,'#881e22','#d23623','#c52c2b','#8b1826','#571823','#95201e'),2.2,ink)
  oval(c,0,0,capRadius,-capTop,tint(c,-40,-15,21,25,'#ff8653','#ff4d2f','#db2626','#ae1820'),0,2.1,ink)
  oval(c,0,0,53,19,'#d5342d',0,1.16,'#ff8954')
  paint(c,'M-53 -5Q-42 -20 -3 -20Q-30 -17 -41 -7Z','#ffe0ac94')
  paint(c,'M-47 7Q-25 20 20 17Q-30 24 -47 7Z','#f7935d')
  edge(c,[-50,13],[-50,25],2.9,'#fc8048')
}

export function drawStop(c:C,x:number,y:number,scale:number,approach:number,t:number,light=1){
  const a=sat(approach)
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.lineJoin='round';c.lineCap='round'
  box(c,light)
  const [u,v]=fingertip(a,t)
  alpha(c,ease(0,.9,a),()=>{
    // The fingertip shadow tightens on the raised cap. Keep the broader
    // hand shadow on the desk and let it follow the approaching wrist.
    spot(c,u+134,49+.11*v,116,39,'#391b1b92','#34171655','#3a151800')
    c.save();c.beginPath();c.ellipse(0,0,capRadius-1,-capTop-1,0,0,Math.PI*2);c.clip()
    c.translate(u+12,v*.07);c.rotate(-.16)
    spot(c,35,0,52,16,'#6011218c','#70111e58','#73101b00')
    spot(c,4,0,29-9*a,14-4*a,'#610f1d75','#65101b3f','#71111d00')
    c.restore()
  })
  c.translate(u,v)
  c.rotate(-.06*(1-a)+.009*Math.cos(2.88*t))
  hand(c,t,a)
  c.restore()
}
