import {type C,type Ink,type Point,TAU,paint,beside,tint,spot,mix,ease,oval} from '../../overture/paint.ts'
import {alpha,at,edge,flare,lens,plate,portrait,shot,type Frame} from '../../august/stage.ts'
import {brass,screw} from '../../october/people/stage.ts'
import {rand} from '../../stage/math.ts'
import {star} from '../../september/entrance.ts'

export {brass,screw,alpha,edge,at,flare,portrait,star}
export const ink='#211720',gold='#ffdc92',bone='#fff4d0',jade='#8dffdc'

// One glint crosses two sets at very different scales.
export const phosphor={trace:9.2,screen:40,width:321,height:253,start:Math.exp(-1.76)}

// Painted sets share a width of 1000. The performance box is the aperture
// inside the headline shade, never a crop of the other orientation.
export function camera(w:number,h:number,x:number,y:number,width:number,height:number){
  const phone=portrait(w,h)
  const span=phone?Math.max(width/.903,height*w/h/.483):Math.max(width/.49,height*w/h/.806)
  return shot(w,h,x,y,span,phone?.5:.71,phone?.64:.507)
}

export function room(c:C,f:Frame,im:HTMLImageElement,shade='#0a1824'){
  c.save()
  lens(c,f)
  // Keep the desk grain and the strands of fur stable under a moving
  // subpixel crop, including a seek back after another plate was decoded.
  c.imageSmoothingQuality='high'
  plate(c,f,im,shade)
  c.lineJoin='round'
  c.lineCap='round'
}

export function path(points:Point[],close=false){
  const p=new Path2D()
  points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
  if(close)p.closePath()
  return p
}
export function line(c:C,points:Point[],pen:number,color:Ink){
  return paint(c,path(points),null,pen,color)
}
export function poly(c:C,points:Point[],fill:Ink,pen=0,color:Ink=ink){
  return paint(c,path(points,true),fill,pen,color)
}
export function steel(c:C,x:number,y:number,u:number,v:number){
  return tint(c,x,y,u,v,'#303749','#89a2ab','#efede0','#7e898b','#424752','#292733')
}
export function copper(c:C,x:number,y:number,u:number,v:number){
  return tint(c,x,y,u,v,'#582b29','#da7949','#ffd798','#b55b34','#642e27','#c66f38')
}
export function ring(c:C,x:number,y:number,r:number,width:number,color:Ink){
  const p=new Path2D()
  p.arc(x,y,r,0,TAU)
  return paint(c,p,null,width,color)
}
export function hoop(c:C,r:number,width:number,fill:Ink){
  ring(c,0,0,r,width+2.3,ink)
  ring(c,0,0,r,width,fill)
}
export function label(c:C,s:string,x:number,y:number,em:number,color:Ink,font='700 Gotham',limit=Infinity,align:CanvasTextAlign='center'){
  if(c.globalAlpha<.001)return
  c.save()
  c.font=font.replace(' ',' '+em+'px ')+beside(font)
  c.textAlign=align
  c.textBaseline='middle'
  c.fillStyle=color
  if(c.measureText(s).width>limit)c.fillText(s,x,y,limit)
  else c.fillText(s,x,y)
  c.restore()
}
export function dust(c:C,t:number,x:number,y:number,w:number,h:number,count=40){
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=1;i<=count;i++){
    const phase=(rand(i+197)+t*(.013+.031*rand(i+71)))%1
    const px=x+w*(rand(i*3)-.5)+13*Math.sin(.715*t+i)
    const py=y+h*(.5-phase),r=.32+1.2*rand(i)**4
    c.globalAlpha=.51*Math.sin(Math.PI*phase)**2*(.66+.33*Math.sin(2*t+i))
    if(r>1)spot(c,px,py,r*5,r*5,'#ffd77893','#ffb63700')
    oval(c,px,py,r,r,bone)
  }
  c.restore()
}

// Arc-length sampling keeps a moving contact at constant speed around
// corners of the circuit and along flight paths, even on a direct seek.
export function track(points:Point[]){
  const distances=[0]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    distances.push(distances[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1]))
  }
  return (u:number):Point=>{
    const d=distances.at(-1)!*u
    if(d<=0)return points[0]
    for(let i=1;i<points.length;i++){
      if(distances[i]<d)continue
      const v=(d-distances[i-1])/(distances[i]-distances[i-1])
      const a=points[i-1],b=points[i]
      return [mix(a[0],b[0],v),mix(a[1],b[1],v)]
    }
    return points.at(-1)!
  }
}

export function wire(c:C,curve:string,width:number,color:string,highlight:string){
  const p=new Path2D(curve)
  paint(c,p,null,width+2.7,'#27151c')
  paint(c,p,null,width,color)
  c.save()
  c.translate(0,-width*.26)
  paint(c,p,null,width*.19,highlight)
  c.restore()
}
export function flash(c:C,x:number,y:number,t:number,start:number,end:number){
  flare(c,x,y,144,'#ffd586',Math.sin(Math.PI*ease(start,end,t))**2)
}
