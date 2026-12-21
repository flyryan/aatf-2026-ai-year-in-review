import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {alpha,edge,filament,flare,portrait} from '../../august/stage.ts'
import {rand,scope,set,star,xy} from '../../september/stage.ts'
import {antenna,craft} from './craft.ts'

// Clip the moving curtains at the distant mountains. Their reflection
// comes back in short, horizontal strokes confined to the water.
const ridge='M0 201L114 145L217 77L285 173L308 158L427 302L482 293L558 351L626 329L666 340L720 320L754 310L788 282L827 309L958 232L1000 246V-244H0Z'
// In the preceding shot the bookmark unfurls into this same lower edge.
export function curtainEdge(x:number,t:number,j=0){
  const u=t-205.35
  return 196+(714-x)*.286+32*Math.sin(x*.021+u*.72+j*2.3)+18*Math.sin(x*.042+u*.47+j*.83)-j*51
}
function north(c:C,t:number){
  const u=t-205.35
  const bloom=.63+.28*ease(-2,.76,u)+.44*pulse(u,10.6,1.75)
  c.save();c.globalCompositeOperation='screen'
  c.save();c.clip(new Path2D(ridge))
  for(let j=0;j<2;j++){
    const edgeAt=(x:number)=>curtainEdge(x,t,j)
    const colour=c.createLinearGradient(0,-1,0,0)
    colour.addColorStop(0,'#a579ff00')
    colour.addColorStop(.38,'#9069f837')
    colour.addColorStop(.67,'#63c6e64d')
    colour.addColorStop(.9,'#52fcc5b8')
    colour.addColorStop(.95,'#95ffdec8')
    colour.addColorStop(1,'#97ffcd00')
    for(let i=0;i<204;i++){
      const x=357+i*3.2
      const y=edgeAt(x),r=194+51*Math.sin(x*.045+u*1.2)+31*rand(i*47)
      const k=.42+.24*Math.sin(x*.06+u*1.06)+.17*Math.cos(i*.31+u)+.09*Math.sin(i*.8+u)
      c.save()
      c.globalAlpha*=Math.max(0,Math.min(1,k*bloom*ease(370,622,x)*(1-j*.34)))
      c.translate(x,y);c.transform(1,(edgeAt(x+3.2)-y)/3.2,-r*.15,r,0,0)
      c.fillStyle=colour;c.fillRect(0,-1,3.36,1.01)
      c.restore()
    }
    alpha(c,.2*bloom,()=>{
      const line=new Path2D()
      for(let x=420;x<1000;x+=3)line.lineTo(x,edgeAt(x)-11)
      paint(c,line,null,2.3,tint(c,436,0,967,0,'#58ffa800','#63ffdbd0','#6dc3ef00'))
    })
  }
  for(let i=0;i<164;i++){
    const x=72+918*rand(36*i),y=267-459*rand(i*64)
    const p=.5+.5*Math.sin(t*(1+rand(i*27))+i*1.46)
    oval(c,x,y,.42+p*.43,.42+p*.43,'#edfdffb9')
    if(i%9===0)star(c,x,y,2.6*p**4,.09)
  }
  c.restore()
  c.clip(new Path2D('M493 397L725 391L770 415L660 437L567 483L457 508H328L334 447L504 423Z'))
  spot(c,611,425,132,56,'#7ffcce59','#00c4ea0a','#72fae400')
  for(let i=0;i<144;i++){
    const x=615+176*(rand(i*27)-.5)+Math.cos(i+u*.7)*13
    const y=393+rand(i*96)**2*72
    const p=.5+.5*Math.sin(t*3.47+i)
    const length=2+p*(2+.13*(y-394))
    alpha(c,p*p*.56*bloom,()=>edge(c,[x-length,y],[x+length,y],.48+.57*p,'#9effe3'))
  }
  c.restore()
}

const receiver:Point=[724,326]
// Both the foley track and the words follow the arrival at the dish.
// Allow one measure between lines, then five seconds with the full verse.
export const prompt=[207.04,208.2]
export const replies=[211.4,213,214.6]
export const transit=1.11
function answer(c:C,t:number,tip:Point){
  const path=(u:number)=>xy(tip,receiver,u)
  const warm=pulse(t,215.72,1.16)
  const signal=windowed(t,prompt[0],prompt[1],replies[2],replies[2]+.87)
  alpha(c,signal*.28,()=>filament(c,path,0,1,'#a8f7ed',.69))
  // One cool uplink from Svalbard, then a warm light for each reply.
  function send(from:number,to:number,out:boolean){
    const u=ease(from,to,t),colour=out?'#84f7ee':'#ffdf8e'
    const tail=Math.max(0,u-.24)
    alpha(c,windowed(t,from,from+.2,to-.15,to+.06),()=>{
      filament(c,path,out?1-u:tail,out?1-tail:u,colour,1.57)
      flare(c,...path(out?1-u:u),13,colour)
    })
    star(c,...(out?receiver:tip),8*pulse(t,from,.16))
    const end=out?tip:receiver
    flare(c,...end,39,colour,pulse(t,to,.19))
    star(c,...end,12*pulse(t,to,.12))
  }
  send(prompt[0],prompt[1],true)
  for(const arrival of replies)send(arrival-transit,arrival,false)
  flare(c,...receiver,36,'#ffdc7a',.25*ease(replies[0],replies[2],t)+.42*warm)
  spot(c,774,429,35+17*warm,11,'#f3964880','#ffba5400')
}

// Typeset the actual reply in the reader's frame. Nothing in the poem
// pans with the mountains, and the full middle line always fits one row.
export function verse(c:C,w:number,h:number,t:number,lines:string[],bottom:number){
  if(t<replies[0])return
  const phone=portrait(w,h),x=.058*w
  const width=w*(phone?.877:.404)
  const font='Georgia, "Times New Roman", serif'
  c.save()
  c.textBaseline='alphabetic';c.textAlign='left'
  c.font='100px '+font
  const words=lines.map(line=>line.replace(' ✨',''))
  const em=Math.min(h*(phone?.044:.064),width*100/Math.max(...words.map(line=>c.measureText(line).width)))
  c.font=em+'px '+font
  const top=bottom+h*(phone?.028:.067)
  for(const [i,line] of words.entries()){
    const dt=t-replies[i]
    if(dt<=0)continue
    const y=top+(.83+i*1.34)*em
    const len=c.measureText(line).width
    const u=ease(0,1.17,dt)
    const pen=x+mix(-.35*em,len+.61*em,u)
    c.fillStyle=u<1?tint(c,pen-.66*em,y,pen+.31*em,y,'#fff1ca','#fffadb','#ffc77600'):'#fff1ca'
    c.fillText(line,x,y)
    if(u<1)star(c,pen,y-.31*em,.145*em*Math.sin(Math.PI*u))
    // The model ended its last line with ✨. Use the same three glints
    // as the solar panels so this mark also survives monochrome fonts.
    if(lines[i].endsWith('✨')){
      const r=em*ease(.94,1.21,dt)*(.29+.087*pulse(dt,1.26,.17)+.016*Math.sin(dt*2.4))
      star(c,x+len+.72*em,y-.34*em,r)
      star(c,x+len+.37*em,y-.65*em,.45*r)
      star(c,x+len+.35*em,y-.12*em,.34*r)
    }
  }
  c.restore()
}

export function arcticFrame(w:number,h:number,t:number){
  const move=ease(203,224,t)
  // Keep the aurora inside the painting, even on square and cinema screens.
  const shelf=.642+.078*ease(.46,.78,w/h)
  const f=scope(w,h,674-16*move,261-20*move,972-127*move,451-33*move,.699,.46,shelf)
  f.left=Math.min(f.left,945-f.width)
  const x=522+(t-204)*9.56,y=123-18*Math.sin(.21*(t-205))
  const angle=Math.atan2(receiver[1]-y,receiver[0]-x)-Math.atan2(69,-106)
  const scale=(portrait(w,h)?.119:.161)*(.9+.18*move)
  return {f,pose:{x,y,angle,scale}}
}
export const aurora:Shot=(c,w,h,t,a)=>{
  const {f,pose}=arcticFrame(w,h,t)
  set(c,f,a['sky-fjord'],'#071323')
  north(c,t)
  c.fillStyle=tint(c,0,-244,0,11,'#071323','#071323ad','#07132300')
  c.fillRect(0,-244,1000,255)
  craft(c,pose,t,a['sky-catcher'])
  star(c,pose.x-1,pose.y+5,2.4+5.2*pulse(t,205.35,.34)+6*pulse(t,prompt[1],.45))
  answer(c,t,antenna(pose))
  c.restore()
}
