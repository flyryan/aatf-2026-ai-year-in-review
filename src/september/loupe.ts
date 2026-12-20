import {type C,TAU,oval,paint,tint,spot,pulse,ease,mix} from '../overture/paint.ts'
import {box} from '../august/stage.ts'
import {alpha,edge,source,arc} from './stage.ts'
import {focus,pane} from './aperture.ts'

type Optics=ReturnType<typeof focus>

// A chart, kept in its original position throughout the inspection.
// Shapes stand in for the fields. No name or identifying data is printed.
function chart(c:C){
  spot(c,-2,18,50,27,'#010b1ee6','#11233000')
  box(c,-39,-28,76,59,5.2,'#071321',2.1)
  box(c,-39,-31,76,59,5.2,tint(c,-32,-31,23,28,'#ffefc1','#fff9e6','#d6c9ad'),1.6)
  c.save()
  c.clip(new Path2D('M-39 -18V-26Q-39 -31 -34 -31H32Q37 -31 37 -26V-18Z'))
  c.fillStyle=tint(c,-39,0,37,0,'#166775','#329891','#115361')
  c.fillRect(-40,-32,78,16)
  c.restore()
  paint(c,'M-30 -29H-27V-26H-24V-23H-27V-20H-30V-23H-33V-26H-30Z','#fff7d8')
  edge(c,[-19,-24.5],[8,-24.5],2,'#dbffffb8')
  for(let x=22;x<=30;x+=4)oval(c,x,-24.5,1.04,1.04,'#d7fcf0')
  oval(c,-20,-2,12.5,12.5,'#b6d9ce',0,.89,'#48777a')
  oval(c,-20,-5,4.53,5.12,'#294353')
  paint(c,'M-28 5Q-27 0 -20 0Q-13 0 -12 5Q-20 13 -28 5Z','#294353')
  for(const [y,x] of [[-11,23],[-3,29],[5,17]]){
    box(c,-1.5,y,x,3.16,1.58,y===-11?'#243853':'#677f82')
  }
  paint(c,'M-31 18H-16L-13 15L-9 20L-5 12L-1 23L3 16L6 18H28',null,1.68,'#b94130')
}

// This outline already has an opening. The scan identifies which fields
// are exposed without opening a door, sending a record or fixing it.
function protection(c:C,t:number,q:Optics){
  const rim='M57 -13V-42Q23 -48 -2 -67Q-24 -50 -61 -42V-12C-61 30 -39 50 -2 67Q42 49 54 15'
  const glass=new Path2D(rim+'L57 -13Z')
  paint(c,glass,tint(c,5,-58,-27,57,'#5ec9d4a1','#18567293','#0d2e4a8a','#4dadbfac'))
  c.save();c.lineCap='round';c.lineJoin='round'
  paint(c,rim,null,14.6,'#52f9e31a')
  paint(c,rim,null,8.4,'#092637')
  paint(c,rim,null,6.8,tint(c,-46,-53,44,57,'#a6ffff','#39c1d0','#cefff2','#25a4c1'))
  paint(c,rim,null,2.54,'#ecfff8')
  paint(c,'M-54 -8C-54 26 -36 43 -2 59Q24 47 37 30',null,.92,'#b6faff88')
  c.restore()
  chart(c)
  // Follow the right edge of the record out to the broken boundary.
  alpha(c,q.found,()=>{
    const lit=pulse(t,197.59,.26)
    spot(c,54,0,39+10*lit,42+8*lit,'#ffa22ee5','#ed3e2982','#dd202000')
    for(const [x,y,sign] of [[57,-13,-1],[54,15,1]]){
      const tip=new Path2D()
      tip.moveTo(x-5,y+sign*9);tip.lineTo(x-5,y)
      tip.lineTo(x-1,y+sign*2);tip.lineTo(x+1,y-sign*3)
      tip.lineTo(x+4,y);tip.lineTo(x+4,y+sign*8)
      paint(c,tip,tint(c,x,y-sign*2,x,y+sign*10,'#fff9a5','#ff8252','#e8421b00'))
    }
    const heat=.62+.38*Math.sin(5.2*(t-197.25))**2
    for(let i=0;i<2;i++){
      const u=ease(197.38+i*.25,198.08+i*.28,t)
      alpha(c,(1-u)**1.7,()=>oval(c,55,0,14+21*u,14+21*u,'#ff571803',0,1.45,'#ffb875'))
    }
    // Four corners of the instrument's reticle acquire the fault.
    const r=mix(29,21.1,ease(197.33,197.83,t))
    c.save();c.translate(55,0)
    for(let i=0;i<4;i++){
      c.rotate(TAU/4)
      const bracket=new Path2D()
      bracket.moveTo(r-7,r);bracket.lineTo(r,r);bracket.lineTo(r,r-7)
      paint(c,bracket,null,3.62,'#842821')
      paint(c,bracket,null,1.72,'#ffd791')
    }
    spot(c,0,0,13,17,'#ff7533f2','#e4391100')
    alpha(c,heat,()=>paint(c,'M-3 -9H3L1.8 2H-1.8ZM-2 5H2V9H-2Z','#fffed4',1,'#9d2810'))
    c.restore()
  })
}

function barrel(c:C,t:number){
  const turn=ease(195.72,196.91,t)*.57
  const metal=tint(c,-76,-78,45,96,'#835134','#ffe99e','#b3855a','#4d3030','#ad633f','#f3b965')
  const glass=tint(c,66,81,-61,-87,'#83745c','#182233','#202233','#92a9b2','#243240')
  const shell=tint(c,-67,76,68,-87,'#433135','#fdd588','#825037','#edaf57','#fff4c8','#7c462d')
  for(const [radius,width,line] of [[100,4.9,'#211827'],[98.6,5.4,shell],[95.92,1.13,'#241d29'],
      [92.3,6.7,glass],[88.4,2.13,metal],[86.53,1.73,'#101423'],[85,1,'#cfb481']] as const)
    paint(c,arc(0,0,radius,radius,0,TAU),null,width,line)
  c.save();c.rotate(turn)
  for(let i=0;i<80;i++){
    c.rotate(TAU/80)
    if(i%10){
      edge(c,[90.4,0],[i%5?92.81:94.89,0],i%5?.71:1.27,'#e6d6ab9e')
    }else{
      oval(c,92.63,0,2.7,2.7,'#d7a76a',0,1,'#251a26')
      edge(c,[91.26,1.02],[94.1,-1.07],1.23,'#63392d')
    }
  }
  c.restore()
}

function finding(c:C,q:Optics,t:number){
  alpha(c,q.reveal,()=>{
    oval(c,0,0,87,87,tint(c,-35,-80,42,84,'#062638ef','#0e3149f2','#152633f5','#080e1df7'))
    spot(c,1,-10,81,75,'#0f8195ac','#1a455000')
    for(let i=-8;i<=8;i++){
      edge(c,[i*10,-90],[i*10,90],.59,'#a9eeff1e')
      edge(c,[-90,i*10],[90,i*10],.59,'#a9eeff1e')
    }
    protection(c,t,q)
  })
  alpha(c,ease(196.37,196.63,t)*(1-ease(197.92,198.37,t)),()=>{
    c.globalCompositeOperation='screen'
    c.fillStyle=tint(c,0,q.beam-26,0,q.beam,'#08293e00','#35e8fb48')
    c.fillRect(-90,q.beam-26,180,26)
    edge(c,[-90,q.beam],[90,q.beam],1.48,'#aaffffdd')
    spot(c,56,q.beam,17,3,'#cfffffff','#59fffb00')
  })
}

export function inspect(c:C,t:number,room:HTMLImageElement,phone:boolean,space:number){
  const q=focus(t,phone,space)
  if(q.radius<.4)return
  c.save()
  c.scale(q.radius/100,q.radius/100)
  spot(c,3.7,12.4,126,126,'#071323ee','#121321bf','#15152388','#0b101d00')
  oval(c,0,7,101,100,tint(c,-100,5,100,5,'#172230','#9b5936','#382935','#674737','#1a171b'),0,2.6,'#171526')
  c.save()
  c.clip(oval(c,0,0,89,89,'#0d2334'))
  // Zoom through the exact window picked out on the curved facade.
  const mag=q.magnification*100/q.radius
  c.drawImage(source(room),-pane[0]*mag,-pane[1]*mag,600*mag,450*mag)
  finding(c,q,t)
  const x=mix(-114,100,ease(196,198.32,t))
  c.globalCompositeOperation='screen'
  c.fillStyle=tint(c,x-22,-14,x+15,2,'#80cdff00','#9dcfff2b','#d3faff06','#d8fbff0a','#fafcff00')
  c.fillRect(-89,-89,178,178)
  paint(c,arc(0,0,81,81,-2.77,-1.41),null,1.46,'#fffbcb83')
  paint(c,arc(0,0,79,79,-2.43,-2.07),null,2.12,'#fffcca81')
  paint(c,arc(0,0,83,82,.31,1.64),null,1.6,'#c3ddf283')
  c.restore()
  barrel(c,t)
  c.restore()
}
