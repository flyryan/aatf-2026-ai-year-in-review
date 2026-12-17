import {type C,type Paints,paint,tint,spot,oval,type} from '../overture/paint.ts'
import {type Reach,glass} from './reach.ts'

const ink='#19151b'
// Only use the bandanna and cream bib from the stock character cel.
// Both sleeves on this drawing stop halfway down the body.
const bib=new Path2D('M173 151L157 98H345L530 26V153L440 138L406 108Q369 139 331 186L351 237L345 229L356 281L344 271Q337 337 369 404L361 395L367 477H86V346H142L151 320L159 299L154 269L150 267L149 236L161 218L148 223L172 184Z')
export function body(c:C,p:Paints,{x,y}:Reach){
  c.save()
  c.translate(x-843,y-342)
  paint(c,'M795 307 C860 273 909 307 925 361 Q934 390 933 410 L937 403 Q953 448 950 489 H827 L785 370Z',
    tint(c,901,357,913,455,'#413a3d','#2d2a31','#201f28'),2.25,ink)
  paint(c,'M907 323 Q931 349 933 413 L937 405 Q947 435 948 476 Q940 434 927 417 L930 424 Q927 364 898 323Z','#696c7b')
  paint(c,'M904 365 L913 387 L914 409 L923 422 L931 467 M907 403 L910 420 L917 429 L917 460',null,1.43,'#b2b6c173')
  oval(c,908,408,2.7,2.7,'#a5a3aa')
  c.translate(702,249);c.scale(.5,.5)
  c.clip(bib);c.drawImage(p.torso,0,0,620,632)
  c.restore()
}

// Far elbow rests on the back edge of the desk. The heel of the hand
// moves with the case. Continue the palm behind the three curled fingers.
export function support(c:C,{grip:g,x,y,down}:Reach){
  const a=x-843,b=y-342
  const e=705+34*down,j=449+12*down
  spot(c,e+11,479,68,11,'#2d0c0794','#2b100700')
  c.save()
  const arm=new Path2D()
  arm.moveTo(809+a,308+b)
  // Round the inside of the bend. The elbow stays on the table as the
  // thumb rotates with the phone and the forearm follows it down.
  const fold=j-49+9*down
  arm.bezierCurveTo(768+a,304+b,e+35-8*down,j-71,e+11,fold-2)
  arm.quadraticCurveTo(e+5,fold+3,e,fold-3)
  arm.quadraticCurveTo(...g(331,422),...g(321,410))
  arm.lineTo(...g(323,361));arm.lineTo(...g(271,277))
  arm.lineTo(...g(110,239))
  arm.bezierCurveTo(...g(91,267),...g(90,336),...g(103,368))
  arm.quadraticCurveTo(...g(109,405),...g(196,464))
  arm.quadraticCurveTo(...g(211,474),...g(222,476))
  arm.bezierCurveTo(...g(239,480),e-45,j+4,e-21,j+22)
  arm.quadraticCurveTo(e-16,j+24,e-10,j+24)
  arm.lineTo(e-15,j+27)
  arm.quadraticCurveTo(e-7,j+30,e+4,j+26)
  arm.lineTo(e+1,j+31)
  arm.quadraticCurveTo(e+25,j+28,763+a,425+b)
  arm.quadraticCurveTo(836+a,368+b,809+a,308+b)
  arm.closePath()
  paint(c,arm,tint(c,730,363,717,469,'#826b54','#51443d','#433c39','#2f2c32','#1d1d27'))
  c.clip(arm)
  spot(c,e-12,j-32,45,32,'#9f805436','#a7814600')
  paint(c,`M${744+a} ${371+b} Q${744+a} ${365+b} ${772+a} ${341+b}
    Q${760+a} ${348+b} ${739+a} ${378+b}Z`,'#f2ce8857')
  paint(c,`M${g(201,457)} Q${e-35} ${j+18} ${e-12} ${j+13} L${e-20} ${j+16}
    Q${e+22} ${j+21} ${756+a} ${394+b} Q${771+a} ${362+b} 795 342L780 510H590V400Z`,'#14111e69')
  const [wx,wy]=g(265,438)
  const distance=Math.hypot(e-wx,j-wy)
  const vx=(e-wx)/distance,vy=(j-wy)/distance
  const W=(along:number,right:number):[number,number]=>[
    wx+vx*along+vy*right,wy+vy*along-vx*right
  ]
  paint(c,`M${W(-11,-24)} Q${W(20,-18)} ${W(distance-7,-25)}
    Q${W(20,-21)} ${W(-11,-24)}Z`,'#a0a6b455')
  paint(c,`M${W(1,13)} Q${W(22,22)} ${W(32,18)} Q${W(24,23)} ${W(1,13)}Z`,'#f2c6865e')
  paint(c,`M${e-2} ${fold-6} Q${e+10} ${fold+5} ${e+15} ${fold+21}
    Q${e+12} ${fold+4} ${e-2} ${fold-6}Z`,'#211a1cbd')
  spot(c,...g(244,456),46,18,'#1c0c0ea6','#1c0c0e00')
  for(let i=0;i<3;i++){
    const r=-10+i*7
    const bend=distance*.5+i*2
    const start=16+i*3
    paint(c,`M${W(start,r)} L${W(bend,r-2)} L${W(bend+9,r-6)} L${W(distance-6,r-5)}`,null,1.32,'#d7caba96')
    if(i<2)oval(c,...W(start,r),2.3,2.3,'#473d3d',0,1.3,'#dccdb6bd')
  }
  c.save();c.translate(.67*a,b)
  paint(c,'M742 380L757 362L760 350L779 328 M749 385L763 367L766 354L785 331',null,1.33,'#e4cda57d')
  oval(c,749,385,2.32,2.32,'#e0c598')
  c.restore()
  c.restore()
  paint(c,arm,null,2.19,ink)
}

// Trim at the case and thumb, before the wrist in the isolated prop.
// The bend to the elbow underneath is drawn in desk coordinates.
const caseAndThumb=new Path2D('M46 40H370V409H321L314 417Q315 458 278 460H70Z')
export function handset(c:C,cell:HTMLImageElement,{button,angle,touch,sent}:Reach){
  c.save()
  c.translate(...button);c.rotate(angle);c.scale(glass.k,glass.k);c.translate(-glass.x,-glass.y)
  c.clip(caseAndThumb)
  c.drawImage(cell,0,0,420,560)
  const dark='#192f40',red='#bd3023'
  type(c,'Dispatch',210,153,29,red,'700 Gotham','center',146)
  for(const [i,str] of ['Open my','windmill','photo.'].entries()){
    type(c,str,210,214-6*sent+i*39,32.5,dark,'700 Gotham','center',147)
  }
  const s=1-.13*touch
  c.translate(glass.x,glass.y);c.scale(s,s)
  oval(c,0,0,36,36,sent>.49?'#1a6b60':red)
  if(sent<.49)paint(c,'M0 17V-15M-14 -1L0 -16L14 -1',null,6,'#fffae6')
  else paint(c,'M-16 0L-4 12L16 -12',null,6,'#fffae6')
  c.restore()
}
