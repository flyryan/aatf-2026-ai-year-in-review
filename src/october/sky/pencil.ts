import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {alpha,cubic,edge,xy} from '../../august/stage.ts'

export function markTime(i:number){
  return i===49?68.22:63.32+1.02*Math.floor(i/10)+.082*(i%10)
}
export function square(i:number):Point{
  return [24+16.65*(i%10),-59+28*Math.floor(i/10)]
}

const graphite='#284046',red='#b23924'
const strokeTime=(i:number)=>i===49?.179:.052
const finished=markTime(49)+strokeTime(49)

// The pencil and the line use the same sample, including the little lift
// between strokes of the final cross. The order is illustrative.
export function point(i:number,u:number):Point{
  const [x,y]=square(i)
  if(i===49){
    if(u<.43)return xy([x-5,y-7],[x+5,y+7],u/.43)
    if(u<.57)return xy([x+5,y+7],[x+5,y-7],(u-.43)/.14)
    return xy([x+5,y-7],[x-5,y+7],(u-.57)/.43)
  }
  return u<.35?xy([x-5,y-1],[x-2,y+6],u/.35):xy([x-2,y+6],[x+5.5,y-7],(u-.35)/.65)
}
export function marks(c:C,t:number){
  c.save();c.lineCap='round'
  for(let i=0;i<50;i++){
    const [x,y]=square(i),u=ease(markTime(i),markTime(i)+strokeTime(i),t)
    if(u<=0)break
    if(i===49){
      edge(c,point(i,0),point(i,Math.min(u,.43)),2.95,red)
      if(u>.57)edge(c,point(i,.57),point(i,u),2.95,red)
      const ring=new Path2D()
      ring.ellipse(x,y,9.65,13.4,.16,.14,.14+6.67*ease(finished,68.76,t))
      paint(c,ring,null,1.46,red)
    }else{
      edge(c,point(i,0),point(i,Math.min(u,.35)),2.66,graphite)
      if(u>.35)edge(c,point(i,.35),point(i,u),2.89,graphite)
    }
  }
  c.restore()
}

export function graphiteTip(t:number):Point{
  if(t<markTime(0)){
    return cubic([207,-261],[110,-234],[14,-138],point(0,0),ease(62.43,markTime(0),t))
  }
  for(let i=0;i<50;i++){
    const start=markTime(i),end=start+strokeTime(i)
    if(t<end)return point(i,ease(start,end,t))
    if(i<49&&t<markTime(i+1)){
      const u=ease(end,markTime(i+1),t)
      const q=xy(point(i,1),point(i+1,0),u)
      return [q[0],q[1]-(i%10===9?24:3.6)*Math.sin(Math.PI*u)]
    }
  }
  return cubic(point(49,1),[205,31],[202,89],[197,139],ease(finished,68.97,t))
}

function pencil(c:C,t:number){
  const wood=tint(c,-9,0,8,0,'#ab5a29','#ffe3a2','#f0b14e','#b46229')
  const amber=tint(c,-8,0,8,0,'#b25218','#ffd858','#e78221','#8b371b')
  const metal=tint(c,-10,0,10,0,'#5d412c','#ffea8b','#df9958','#f7eabb','#855733')
  paint(c,'M0 0L-8 -26L-8 -159L8 -159V-26Z',wood,1.29,'#46261a')
  paint(c,'M0 0L-2.4 -8Q0 -10 2.4 -8Z','#232633')
  paint(c,'M-8 -26Q-5 -32 -3 -26Q0 -31 3 -26Q6 -32 8 -26V-159H-8Z',amber,.81,'#6c3418')
  paint(c,'M-3 -26Q0 -31 3 -26V-158H-3Z','#f9b521')
  edge(c,[-3,-29],[-3,-149],1.2,'#ffe271')
  edge(c,[4,-30],[4,-149],1.3,'#b4561e')
  paint(c,'M-8 -159V-170Q-8 -174 -4 -174H4Q8 -174 8 -170V-159Z',
    tint(c,-8,0,8,0,'#942c16','#ffa984','#ae3923'),1.21,'#602616')
  paint(c,'M-9 -148Q0 -146 9 -148V-162Q0 -160 -9 -162Z',metal,1.31,'#603719')
  for(let i=0;i<3;i++)paint(c,`M-8 ${-151-3.47*i}q8 1.42 16 0`,null,.89,'#96592b')
  alpha(c,.57*pulse(t,markTime(49),.14),()=>oval(c,0,-7.7,2.4,1.8,red))
}
export function pencilPass(c:C,t:number){
  const [x,y]=graphiteTip(t)
  const setDown=ease(finished,68.97,t)
  // Stand the pencil up as it approaches the outer edge of the page.
  const angle=mix(.537-.00226*x+.031*Math.sin(7.48*t),-.025,setDown)
  const lift=ease(69.53,70.63,t)
  alpha(c,ease(62.41,62.72,t)*(1-ease(70.18,70.63,t)),()=>{
    c.translate(x+297*lift,y-197*lift);c.rotate(angle+.46*lift);c.scale(.96,.9)
    spot(c,1,1,7,2.7,'#3b281b90','#38211800')
    paint(c,'M0 1L-3 -22L18 -169L33 -168L10 -22Z',
      tint(c,0,0,25,-170,'#482e217d','#32152e0e'))
    pencil(c,t)
  })
}
