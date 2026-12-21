import {type C,type Point,ease,mix,oval,paint,spot,tint} from '../../overture/paint.ts'
import {sat} from '../../stage/math.ts'
import {alpha,brass,edge,ink,label,screw,steel,wire} from './stage.ts'

// The switch is never touched. The same poised finger returns when the
// November training date moves, at the far end of the chapter.
export const capRadius=60
export const capTop=-24
export function fingertip(approach:number,t:number):Point{
  const a=sat(approach)
  return [mix(283,-7,a)+1.72*Math.sin(3.5*t),mix(-146,-53,a)+1.57*Math.cos(4.13*t)]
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

const edgeTone='#4d2520'
function sleeve(c:C){
  paint(c,'M180 -134L340 -216L414 -77L227 -39Z',
    tint(c,186,-142,247,-43,'#eff3ea','#fff5d9','#cfbc9d','#635759'),2.4,ink)
  paint(c,'M209 -161L371 -256L673 -345L695 -127L267 -34Q252 -33 243 -55Z',
    tint(c,214,-157,270,-47,'#3d5265','#2c3c53','#1a2639','#111e31','#192430'),2.7,ink)
  paint(c,'M219 -162L259 -48M256 -79Q365 -160 426 -142M275 -103Q401 -182 493 -192',
    null,1.72,'#6573838c')
  for(const [x,y] of [[280,-69],[304,-78]]){
    oval(c,x,y,8,8,brass(c,x-7,y-6,x+7,y+7),0,1.66,ink)
    edge(c,[x-2,y-1],[x+3,y+2],2,ink)
  }
}

// Local (0,0) is the pad. The folded fingers are painted back to front.
// Rotate around the first knuckle to let the index settle by itself.
export function hand(c:C,t:number,a:number){
  sleeve(c)
  const flesh=tint(c,102,-101,139,-13,'#f4be86','#e69d6b','#b46243','#763b33')
  paint(c,'M182 -123Q222 -124 233 -79Q239 -52 221 -37L179 -20Q156 -8 122 -7L63 -8Q35 -17 45 -42L84 -81L126 -113Z',
    flesh,2.35,edgeTone)
  const arcs=[
    'M181 -56C186 -39 181 -7 161 3L141 7Q122 4 134 -9L152 -20L148 -43Z',
    'M144 -62Q156 -38 148 -13Q141 5 119 11Q103 15 98 7Q94 -2 103 -9L119 -24L106 -47Z',
    'M105 -72C121 -60 118 -32 109 -18L83 5Q72 11 63 4Q55 -3 65 -14L82 -37L73 -60Z'
  ]
  for(const [i,path] of arcs.entries()){
    c.save();c.translate(0,(1-a)*(7-i)+Math.sin(t*2+i))
    paint(c,path,tint(c,152-i*40,-52,154-i*40,11,'#b46140','#d4875d','#9c503a'),1.84,edgeTone)
    c.restore()
  }
  paint(c,'M153 -13Q141 -6 125 -2Q117 -4 118 -11Q121 -23 135 -31L167 -51Q192 -51 202 -72',
    tint(c,142,-12,124,-51,'#e3a071','#eba779','#c47958'),1.98,edgeTone)
  paint(c,'M205 -120L172 -114C150 -110 133 -102 110 -96Q100 -95 88 -86L60 -68Q45 -62 32 -47L-7 -12Q-16 0 -8 8Q0 16 18 5L56 -25Q65 -32 73 -33L108 -48Q121 -49 144 -49Q175 -46 196 -60L216 -76',
    tint(c,67,-79,96,-23,'#ffe1ac','#f5bb85','#e3976c','#bb6c4c'),2.25,edgeTone)
  paint(c,'M-8 -9L34 -46Q48 -61 61 -64L103 -91Q92 -77 58 -54Q43 -45 36 -38Z','#fff3c59d')
  paint(c,'M1 10Q14 9 39 -15L57 -31L76 -34Q106 -51 134 -52Q114 -58 81 -44L51 -37Q42 -22 2 4Z','#a5554099')
  paint(c,'M-9 2Q-6 -9 5 -14Q15 -14 17 -5L5 5Q-1 9 -9 2Z',
    tint(c,-6,-5,9,3,'#ffdfc3','#efab93','#f8cba8'),1.24,'#9e5744')
  edge(c,[-5,-2],[1,-8],1.08,'#fff7d8')
  paint(c,'M39 -43Q37 -37 44 -33M48 -53L56 -48M80 -74Q85 -70 87 -65M120 -86Q134 -94 154 -93M133 -33Q142 -42 151 -41',
    null,1.29,'#91432f9e')
}

export function drawStop(c:C,x:number,y:number,scale:number,approach:number,t:number,light=1){
  const a=sat(approach)
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.lineJoin='round';c.lineCap='round'
  box(c,light)
  const [u,v]=fingertip(a,t)
  alpha(c,ease(0,.9,a),()=>{
    spot(c,u+9,3,33,13,'#66111e85','#61132300')
    spot(c,65,56,71,21,'#1f101b75','#3a151800')
  })
  c.translate(u,v)
  c.rotate(-.06*(1-a)+.009*Math.cos(2.88*t))
  hand(c,t,a)
  c.restore()
}
