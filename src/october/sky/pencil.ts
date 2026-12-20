import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {alpha,cubic,edge,xy} from '../../august/stage.ts'

export function markTime(i:number){
  return i===49?60.76:56.72+.84*Math.floor(i/10)+.068*(i%10)
}
export function square(i:number):Point{
  const col=i%10
  return [col<5?-169+35*col:29+35*(col-5),-50+34*Math.floor(i/10)]
}

const graphite='#284046',red='#b23924'
const strokeTime=(i:number)=>i===49?.179:.045

// The pencil and the line use the same sample, including the little lift
// between strokes of the final cross. The order is illustrative.
export function point(i:number,u:number):Point{
  const [x,y]=square(i)
  if(i===49){
    if(u<.43)return xy([x-8,y-8],[x+8,y+8],u/.43)
    if(u<.57)return xy([x+8,y+8],[x+8,y-8],(u-.43)/.14)
    return xy([x+8,y-8],[x-8,y+8],(u-.57)/.43)
  }
  return u<.35?xy([x-9,y-1],[x-3,y+7],u/.35):xy([x-3,y+7],[x+10,y-9],(u-.35)/.65)
}
export function marks(c:C,t:number){
  c.save();c.lineCap='round'
  for(let i=0;i<50;i++){
    const [x,y]=square(i),u=ease(markTime(i),markTime(i)+strokeTime(i),t)
    if(u<=0)break
    if(i===49){
      edge(c,point(i,0),point(i,Math.min(u,.43)),3.7,red)
      if(u>.57)edge(c,point(i,.57),point(i,u),3.7,red)
      const ring=new Path2D()
      ring.ellipse(x,y,15.6,14.7,.16,.14,.14+6.67*ease(60.96,61.32,t))
      paint(c,ring,null,1.46,red)
    }else{
      edge(c,point(i,0),point(i,Math.min(u,.35)),3.12,graphite)
      if(u>.35)edge(c,point(i,.35),point(i,u),3.44,graphite)
    }
  }
  c.restore()
}

export function graphiteTip(t:number):Point{
  if(t<markTime(0)){
    return cubic([207,-271],[90,-250],[-168,-159],point(0,0),ease(56.11,markTime(0),t))
  }
  for(let i=0;i<50;i++){
    const start=markTime(i),end=start+strokeTime(i)
    if(t<end)return point(i,ease(start,end,t))
    if(i<49&&t<markTime(i+1)){
      const u=ease(end,markTime(i+1),t)
      const q=xy(point(i,1),point(i+1,0),u)
      return [q[0],q[1]-(i%10===9?61:3.6)*Math.sin(Math.PI*u)]
    }
  }
  return cubic(point(49,1),[201,50],[206,102],[197,139],ease(60.939,61.39,t))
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
  alpha(c,.57*pulse(t,60.78,.14),()=>oval(c,0,-7.7,2.4,1.8,red))
}
export function pencilPass(c:C,t:number){
  const [x,y]=graphiteTip(t)
  const setDown=ease(60.941,61.39,t)
  const angle=mix(.55-.00092*x+.062*Math.sin(7.48*t),-.025,setDown)
  alpha(c,ease(56.06,56.35,t)*(1-ease(62.02,62.73,t)),()=>{
    c.translate(x,y);c.rotate(angle)
    spot(c,1,1,7,2.7,'#3b281b90','#38211800')
    paint(c,'M0 1L-3 -22L18 -169L33 -168L10 -22Z',
      tint(c,0,0,25,-170,'#482e217d','#32152e0e'))
    pencil(c,t)
  })
}
