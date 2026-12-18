import {type C,ease,oval,paint,spot,tint} from '../overture/paint.ts'
import {arm,project,type Arm,type Vec} from './folding.ts'
import {towel} from './towel.ts'
import {fold} from './timing.ts'

const ink='#231916',cream='#fff5c5',coal='#202128'
export function base(c:C,{foot,side}:Pick<Arm,'foot'|'side'>,view=project){
  const {x,y,k}=view(foot)
  c.save();c.translate(x,y);c.scale(-side*k,k)
  spot(c,-7,3,78,25,'#1f0906fd','#270e099c','#2f110600')
  // Run each power lead through a brass grommet in the tabletop.
  oval(c,-87,-6,12.6,4.83,'#be955d',0,1.25,ink)
  oval(c,-87,-6,9.5,3.6,'#291812')
  const cable='M-35 -13 C-64 -12 -83 -24 -87 -7'
  c.save();c.translate(0,3.5);paint(c,cable,null,6,'#35190859');c.restore()
  paint(c,cable,null,5.7,'#191721')
  c.save();c.translate(0,-1.2);paint(c,cable,null,1.19,'#a0947b');c.restore()
  paint(c,'M-47 -19h16v11h-16z',coal,1.3)
  oval(c,0,-1,48,17,coal,0,1.7)
  oval(c,0,-5,47,17,tint(c,-49,0,46,0,'#252429','#554c43','#a99475','#343737'),0,1.4)
  const body=tint(c,-44,0,44,0,'#493e36','#96856a','#e7cd94','#fff0b7','#c29a66')
  paint(c,'M-44 -8Q-44 3 0 6Q43 4 44 -8L38 -26H-38Z',body,1.45,ink)
  oval(c,0,-26,38.5,12.5,'#c3ad86',0,1.45,ink)
  oval(c,0,-27,33,10.25,'#204247',0,1.35,ink)
  oval(c,0,-31,32,10,'#598781',0,1.1,ink)
  paint(c,'M-27 -29V-54H27V-29Q23 -22 2 -21Q-18 -21 -27 -29Z',
    tint(c,-27,0,27,0,'#37393a','#55544c','#93846a','#565449'),1.31,ink)
  paint(c,'M1 -13 Q27 -14 36 -20 M3 2 Q29 0 40 -6',null,.9,'#ffe3ac9c')
  for(let i=0;i<4;i++)paint(c,'M'+(-31+4*i)+' -16l-1 8',null,1.7,'#312b28')
  c.restore()
}

export function hub(c:C,p:Vec,r:number,side:number,joint=false,view=project){
  const {x,y,k}=view(p)
  c.save();c.translate(x,y);c.scale(-side*k*r/20,k*r/20)
  oval(c,0,0,19.75,20,tint(c,0,-18,0,20,'#60635a','#262428','#15171c'),0,1.87,ink)
  oval(c,-4,-.82,16,18,tint(c,-10,-16,9,15,'#b2a487','#776653','#3a3536'),0,1.4,ink)
  oval(c,-6,-1.3,13.1,15.2,tint(c,-10,-14,6,16,'#464340','#1e2022'),0,1.4,ink)
  oval(c,-6,-1.4,8.4,10.3,joint?tint(c,-13,-11,0,8,'#e2cea4','#6a6355'):tint(c,-15,-12,-2,7,'#a5c6af','#456d6b','#30413e'),0,1.22,ink)
  paint(c,'M-12 -4Q-11 -10 -6 -10 M-7 -17Q-3 -18 0 -16',null,.88,'#fff5b775')
  c.restore()
}

// Sections are drawn along the projected link axes. The enamel flares
// around the shafts, with the same warm light on both sides of the shot.
export function link(c:C,from:Vec,to:Vec,r:number,side:number,fore=false,view=project){
  const a=view(from),b=view(to)
  const d=Math.hypot(b.x-a.x,b.y-a.y)
  c.save()
  c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  const l=Math.max(.1,d),scale=(a.k+b.k)*r*.5
  c.scale(l/120,scale*(side>0?-1:1))
  const casing='M0 -1 C24 -.98 30 -.65 49 -.66 H73 C96 -.66 96 -.97 120 -1 Q135 -.93 136 0 Q135 .93 120 1 C96 .95 95 .69 74 .68H48C30 .68 20 .95 0 1Q-15 .82 -16 0Q-15 -.86 0 -1Z'
  const path=new Path2D(casing)
  const color=tint(c,0,-1,0,1,...(fore?['#91765c','#d3ae79','#f9dda0','#fcf2c9','#e6cc99','#9a7c60','#775a45']:['#524132','#8e7658','#bea37c','#e5c590','#fbe5b2','#fff7cf','#d2ab73']))
  c.save();c.clip(path)
  c.fillStyle=color;c.fillRect(-18,-1,159,2)
  paint(c,'M14 -.84Q53 -.49 86 -.62L115 -.9Q63 -.98 14 -.84','#fff2be8f')
  paint(c,'M20 .73Q61 .61 109 .71L109 1H20Z','#56362138')
  paint(c,'M28 .48Q53 .53 77 .51L105 .68L68 .36Z','#fff6cb94')
  for(const x of [3,105]){
    c.fillStyle=tint(c,0,-1,0,1,'#253836','#3c5754','#72a59a','#477771','#162928')
    c.fillRect(x,-1,11,2)
    c.fillStyle='#1f2829';c.fillRect(x+11,-1,1.6,2)
  }
  c.restore();c.restore()
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  const outline=new Path2D()
  outline.addPath(path,new DOMMatrix().scale(l/120,scale*(side>0?-1:1)))
  paint(c,outline,null,1.65,ink)
  if(l>66){
    for(const x of [23,l-23]){
      oval(c,x,.26*r,1.85,1.85,'#76614f',0,.9,ink)
      oval(c,x-.47,.26*r-.51,.75,.86,cream)
    }
    paint(c,'M30 '+(-.36*r)+' Q46 '+(-.53*r)+' '+(l-25)+' '+(-.4*r),null,.71,'#4b2e223d')
  }
  c.restore()
}

function grip(c:C,a:Arm,front:boolean,t:number){
  const root=project(a.wrist),tip=project(a.contact)
  const yaw=Math.atan2(root.x-tip.x,tip.y-root.y)
  const length=Math.hypot(root.x-tip.x,root.y-tip.y)
  c.save();c.translate(tip.x,tip.y);c.rotate(yaw)
  c.scale(tip.k,length/67)
  // The rear fingertip is behind the hem. Its mate comes over the edge
  // and meets it at the corner the two links were solved for.
  const sign=front?-a.side:a.side
  c.save();c.scale(sign,1)
  const gap=a.open*10
  const jaw=new Path2D()
  jaw.moveTo(7,-33);jaw.lineTo(15,-32)
  jaw.lineTo(14+gap*.57,-15);jaw.lineTo(5+gap,2)
  jaw.quadraticCurveTo(1+gap,4,.25+gap,-1)
  jaw.lineTo(7+gap*.61,-17);jaw.closePath()
  paint(c,jaw,tint(c,2,-33,13,0,'#988362','#554c44','#363439','#5d574d'),1.65,ink)
  paint(c,'M'+(gap+1)+' -1L'+(7+gap*.61)+' -14',null,2.32,'#191822')
  paint(c,'M'+(gap+4)+' -1L'+(10+gap*.61)+' -14',null,1.17,'#d5b687')
  oval(c,10+gap*.57,-16,2.69,2.67,'#4f4b43',0,1,ink)
  oval(c,10+gap*.57,-16,1,1,'#c3ad86')
  c.restore()
  if(front){
    paint(c,'M-14 -67H14L11 -39H-11Z',tint(c,-14,0,14,0,'#735943','#ccaf81',cream,'#b49a76'),1.4,ink)
    paint(c,'M-14 -54H14V-46H-14Z',tint(c,-14,0,14,0,'#1f3634','#466960','#7db2a4','#27504c'),1.55,ink)
    paint(c,'M-13 -46H13L18 -36L16 -26Q0 -22 -16 -26L-18 -36Z',tint(c,-17,0,16,0,'#272931','#525147','#8b7a65','#3f3b36'),1.66,ink)
    paint(c,'M-14 -41Q-1 -38 14 -41',null,1,'#d4caad68')
    for(const x of [-11,11])oval(c,x,-32,2.3,2.45,'#aa9b7b',0,1,ink)
    const engaged=1-a.open
    oval(c,0,-33,2.4,2.4,engaged>.5?'#c7ffd1':'#c7995d',0,1,ink)
    c.globalAlpha*=engaged*ease(fold.pinch-.26,fold.pinch,t)
    spot(c,0,-33,10,10,'#84ffc26b','#7ad0d100')
  }
  c.restore()
}

export function demonstration(c:C,t:number){
  const pair=[arm(t,-1),arm(t,1)]
  for(const a of pair){
    const point=project(a.contact)
    const shadow=project([a.contact[0],a.contact[1],0])
    const z=a.contact[2]
    c.save()
    c.globalAlpha*=.91-.54*ease(4,110,z)
    spot(c,shadow.x+(point.x-27)*.0009*z,shadow.y+5,28+z*.35,11+z*.15,'#2a0b04ae','#40120200')
    c.restore()
    base(c,a)
    link(c,a.shoulder,a.elbow,21,a.side)
    hub(c,a.shoulder,21,a.side)
    link(c,a.elbow,a.wrist,16,a.side,true)
    hub(c,a.elbow,18,a.side)
    grip(c,a,false,t)
  }
  towel(c,t)
  for(const a of pair){
    grip(c,a,true,t)
    hub(c,a.wrist,14.4,a.side,true)
  }
}
