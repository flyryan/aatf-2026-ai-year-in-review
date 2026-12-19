import {type C,type Point,TAU,oval,paint,tint,spot,pulse,ease,mix} from '../overture/paint.ts'
import {alpha,edge,source,arc} from './stage.ts'
import {focus,pane} from './aperture.ts'

type Optics=ReturnType<typeof focus>

// Light arrives from the board's outside edges and stops at the contacts.
function traces(c:C,q:Optics){
  const d=ease(0,.9,q.reveal)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    for(let i=-4;i<=4;i++){
      const y=i*14,b=y*.735-2,l=40+((i+6)%3)*6
      const v:Point=[l,b],m:Point=[l+Math.abs(y-b)+7,y]
      const line=new Path2D()
      line.moveTo(106,y);line.lineTo(...m)
      line.lineTo(l+7,b);line.lineTo(...v)
      paint(c,line,null,2.08,'#12212f')
      paint(c,line,null,1.04,'#6598a39c')
      const u=ease(.017*(4-Math.abs(i)),.94,d)
      const x=mix(130,l,u)
      const g=tint(c,x-17,0,x+22,0,'#86f8ff00','#7ee9f4','#52d7e038')
      paint(c,line,null,.88,g)
      oval(c,l,b,2.24,2.24,'#092334',0,.87,'#91c1bd')
      if(u>.8){
        spot(c,l,b,7,7,'#a3fbff66','#77f8f500')
        oval(c,l,b,.94,.94,'#c3ffff')
      }
    }
    c.restore()
  }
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

function finding(c:C,q:Optics,t:number,lock:HTMLImageElement){
  const size=100*q.height
  const x=.121*size,y=.009*size
  const beam=mix(-103,106,q.sweep)
  const seen=ease(197.216,197.446,t)
  const light=seen*(.73+.27*pulse(t,197.54,.29))
  alpha(c,q.reveal,()=>{
    oval(c,0,0,87,87,tint(c,-35,-80,42,84,'#062638ef','#0e3149f2','#152633f5','#080e1df7'))
    spot(c,5,-14,78,72,'#0f8195ac','#1a455000')
    traces(c,q)
    spot(c,2,63,58,10,'#020912c9','#11233000')
    c.drawImage(source(lock),-size*.5,-size*.5,size,size)
    // Only the empty socket is flagged. There is no unlock gesture.
    alpha(c,light,()=>{
      c.globalCompositeOperation='screen'
      spot(c,x,y,40,28,'#ff8d2bd5','#ff4b293e','#ff5a3000')
      oval(c,x,y,.043*size,.0146*size,'#ff9c4e74',0,1.22,'#ffd284')
      for(let i=0;i<2;i++){
        const f=ease(197.31+i*.25,198.19+i*.31,t)
        alpha(c,1-f,()=>oval(c,x,y,7+18*f,2.7+9*f,'#ff8f2700',0,1.03,'#ffae52'))
      }
    })
  })
  alpha(c,ease(196.18,196.72,t)*(1-ease(197.638,198.124,t)),()=>{
    c.globalCompositeOperation='screen'
    c.fillStyle=tint(c,0,beam-27,0,beam,'#08293e00','#35e8fb46')
    c.fillRect(-90,beam-27,180,27)
    edge(c,[-90,beam],[90,beam],1.46,'#adf8ff97')
  })
}

export function inspect(c:C,t:number,room:HTMLImageElement,lock:HTMLImageElement,phone:boolean,space:number){
  const q=focus(t,phone,space)
  if(q.radius<.4)return
  c.save();c.translate(q.x,q.y)
  c.scale(q.radius/100,q.radius/100)
  spot(c,3.7,12.4,126,126,'#071323ee','#121321bf','#15152388','#0b101d00')
  oval(c,0,7,101,100,tint(c,-100,5,100,5,'#172230','#9b5936','#382935','#674737','#1a171b'),0,2.6,'#171526')
  c.save()
  c.clip(oval(c,0,0,89,89,'#0d2334'))
  // Zoom through the exact window picked out on the curved facade.
  const mag=q.magnification*100/q.radius
  c.drawImage(source(room),-pane[0]*mag,-pane[1]*mag,600*mag,450*mag)
  finding(c,q,t,lock)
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
