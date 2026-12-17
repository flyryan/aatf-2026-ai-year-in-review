import {type C,paint,tint,oval,spot} from '../overture/paint.ts'
import {robotAt} from './ball.ts'

const edge='#121424',shine='#ffe0ab'
function joint(c:C,x:number,y:number,r:number){
  const enamel=tint(c,x-r,y-r,x+r,y+r,'#ffd297','#706761','#434348','#20232b','#646066')
  oval(c,x,y,r*1.14,r,enamel,0,1.7,edge)
  oval(c,x+3,y,r*.83,r*.89,'#1e2027',0,.96,edge)
  oval(c,x+4,y,r*.64,r*.66,enamel,0,1.1,edge)
  oval(c,x+4,y,r*.276,r*.287,'#282831',0,1,edge)
  oval(c,x+4,y-1,r*.151,r*.165,'#706a69')
  oval(c,x-r*.31,y-r*.75,r*.27,1.02,shine,-.31)
  for(let i=0;i<4;i++){
    const a=.7854+Math.PI*.5*i
    oval(c,x+4+r*.54*Math.cos(a),y+r*.56*Math.sin(a),.86,.98,'#1e2027')
  }
}

function spar(c:C,x:number,y:number,u:number,v:number,thickness:number){
  const L=Math.hypot(u-x,v-y)
  c.save();c.translate(x,y)
  c.rotate(Math.atan2(v-y,u-x))
  c.scale(L/120,thickness/20)
  const carbon=tint(c,0,-20,0,19,'#e7bb87','#655e5b','#3e3d41','#807772','#30323b','#191d26')
  const side=new Path2D('M3 -18L119 -13V13L3 18Z M19 -11L40 0L19 11Z M30 -11L68 -10L47 -1Z M57 0L77 -9L96 0L77 9Z M30 11L47 1L68 10Z M84 -9L103 -9V-2Z M84 9L103 9V2Z')
  c.save();c.translate(-1,3.2)
  c.fillStyle='#191b26';c.fill(side,'evenodd')
  paint(c,side,null,1.55,edge);c.restore()
  c.fillStyle=carbon;c.fill(side,'evenodd')
  paint(c,side,null,1.45,edge)
  paint(c,'M15 -16L112 -11 M19 -11V11L38 0 M47 -1L66 -10 M77 -8L94 0 M93 2L77 9',null,1,'#d8be9b9e')
  paint(c,'M27 12L65 11 M97 9L104 10 M18 -12L32 -6',null,.86,'#927c65')
  c.restore()
}

function base(c:C,x:number,y:number){
  c.save()
  c.transform(1,.104,0,1,662,319)
  paint(c,'M0 27V7Q1 0 11 0H305Q312 1 312 6V32H4Z','#232936',1.8,edge)
  paint(c,'M4 26V7H306V27Z',tint(c,0,8,0,28,'#7d7770','#373238','#141522'),1.4,edge)
  for(const y of [6,23]){
    c.fillStyle=tint(c,0,y,0,y+9,'#877463','#ffdfaa','#aaa397','#524c4c','#393139')
    c.fillRect(7,y,296,8)
  }
  for(const x of [0,291]){
    c.save();c.translate(x,0)
    paint(c,'M0 3L5 0H20L23 4V34H0Z',tint(c,0,0,16,9,'#fed798','#595356','#282c35'),1.45,edge)
    for(const v of [8,26])oval(c,14,v,2.7,2.5,'#615a56',0,1,edge)
    c.restore()
  }
  c.restore()
  c.save();c.translate(x,y)
  c.transform(1,.104,0,1,0,0)
  paint(c,'M-42 64V31L-27 23H29L44 31V65Z',tint(c,0,25,0,59,'#a38769','#515258','#37353b','#1d212a'),1.8,edge)
  paint(c,'M-41 32H43 M-39 35H39',null,1.15,'#dcb285')
  for(const v of [-34,34])oval(c,v,41,2.55,2.45,'#666267',0,1.35,edge)
  oval(c,0,27,32,6,'#191b24',0,1.32,edge)
  paint(c,'M-25 26V0Q-21 -24 0 -24Q24 -24 24 -1V25Q0 32 -25 26Z',tint(c,-23,2,25,2,'#b59b7c','#56515a','#34313a','#1e222e'),1.6,edge)
  c.restore()
}

function blade(c:C,x:number,y:number,narrow:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(narrow,1)
  paint(c,'M5 -20Q27 -11 39 -9L85 -6V7L38 10Q18 14 13 22Z',tint(c,46,-11,45,12,'#ffdb97','#ad7147','#805031'),1.8,'#231b20')
  paint(c,'M40 5L82 3 M55 -5H78',null,.93,'#f3c28c')
  paint(c,'M49 -9Q53 -15 64 -12L72 -8L69 13H55Q51 11 49 6Z',tint(c,50,-12,60,9,'#f1c28a','#5c5650','#252332'),1.9,edge)
  for(const j of [55,60,65])paint(c,'M'+j+' -10L'+(j-2)+' 11',null,1.3,edge)
  oval(c,4,1,35.9,38.6,'#9a5d39',-.23,1.68,edge)
  oval(c,2,0,35.9,38.3,'#fbd396',-.23,.96,edge)
  oval(c,0,0,35.8,38.5,tint(c,-12,-37,14,35,'#ff9551','#ef573a','#cd372e','#90232d'),-.23,1.7,edge)
  paint(c,'M-34 4Q-32 -32 -4 -36Q-29 -27 -34 4Z','#ffba75')
  paint(c,'M20 28Q0 43 -20 26Q-3 38 20 28Z','#8d2029')
  c.restore()
}

export function drawAce(c:C,t:number){
  const {sx,sy,ex,ey,wx,wy,x,y,angle,narrow}=robotAt(t)
  // Rail tucked behind the far edge of the table.
  c.save()
  c.clip(new Path2D('M600 97H991V390L951 367L638 334L603 338Z'))
  base(c,sx,sy)
  c.restore()
  const q=(ex+sx)*.5
  paint(c,'M'+(sx+14)+' '+sy+' Q'+(sx+51)+' '+(sy-79)+' '+(ex+12)+' '+(ey-13)+' Q'+(ex-58)+' '+(ey-28)+' '+wx+' '+wy,null,5.4,edge)
  paint(c,'M'+(sx+15)+' '+sy+'Q'+(sx+53)+' '+(sy-79)+' '+(ex+13)+' '+(ey-14)+'Q'+(ex-58)+' '+(ey-29)+' '+wx+' '+wy,null,1.42,'#796d60')
  spar(c,sx,sy,ex,ey,21)
  joint(c,sx,sy,18)
  spar(c,ex,ey,wx,wy,15)
  joint(c,ex,ey,15)
  joint(c,wx,wy,13)
  blade(c,x,y,narrow,angle)
  c.save();c.globalCompositeOperation='screen'
  spot(c,q,ey-6,170,115,'#ffd1892a','#ffc56900')
  c.restore()
}
