import type {Shot} from '../art.ts'
import {type C,type Point,ease,oval,paint,pulse,spot,tint,type as text,windowed} from '../../overture/paint.ts'
import {alpha,cubic,edge,filament,flare,portrait} from '../../august/stage.ts'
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
  const bloom=.63+.28*ease(-2,.76,u)+.44*pulse(u,5.45,1.05)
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
export const replies=[206.8,207.62,208.44]
function answer(c:C,t:number,tip:Point){
  const signal=windowed(t,205.8,206.36,208.46,209.53)
  const returnPath=(u:number)=>xy(tip,receiver,u)
  alpha(c,signal*.44,()=>filament(c,returnPath,0,1,'#ffe4a1',.82))
  const warm=pulse(t,210.8,.82)
  alpha(c,ease(206.61,207.48,t),()=>{
    spot(c,584,299,151,88,'#09172ee3','#0b1a33c9','#0d1b3711','#0d1b3700')
  })
  for(let i=0;i<replies.length;i++){
    const arrival=replies[i],dt=t-arrival
    const u=ease(-.68,0,dt)
    const x=494,y=286+23*i,len=[185,154,112][i]
    if(dt>-.68&&dt<.14){
      alpha(c,windowed(dt,-.68,-.49,-.03,.14),()=>{
        filament(c,returnPath,Math.max(0,u-.29),u,'#ffe18d',1.85)
        flare(c,...returnPath(u),13,'#ffdf8e')
        star(c,...tip,2+4*(1-u))
      })
    }
    if(dt<-.17)continue
    flare(c,...receiver,34,'#ffce72',pulse(dt,0,.132))
    const trace=(v:number)=>cubic(receiver,[681,351],[590,y-18],[x,y-4],v)
    alpha(c,windowed(dt,0,.12,.21,.54),()=>filament(c,trace,0,ease(0,.23,dt),'#fbe09a',.81))
    const reveal=ease(.12,.75,dt),end=x+reveal*len
    if(!reveal)continue
    c.save()
    c.clip(new Path2D(`M${x-2} ${y-19}h${reveal*(len+4)}v26H${x-2}Z`))
    if(i===0)text(c,'Blue marble below',x,y,20,'#fff3ce','700 Gotham','left',len)
    else{
      // Two more lines of radio light, keeping the rest of the poem in Sources.
      for(let j=0;j<len;j+=6.05){
        if((j>38&&j<49)||(j>102&&j<111))continue
        const b=1.3*Math.cos(j*.237+i+t*2)
        edge(c,[x+j,y-6],[x+j,y-2+b],2.9,'#ffd588')
      }
    }
    c.restore()
    star(c,end,y-7,5.6*Math.sin(reveal*Math.PI))
  }
  flare(c,...receiver,42,'#ffdc7a',.29*ease(206.8,208.55,t)+.48*warm)
  spot(c,774,429,35+17*warm,11,'#f3964880','#ffba5400')
}

export function arcticFrame(w:number,h:number,t:number){
  const move=ease(203,215,t)
  const f=scope(w,h,674-16*move,261-20*move,972-127*move,451-33*move,.699,.46,.608)
  const x=532+(t-204)*14.3,y=110-25*Math.sin(.22*(t-205))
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
  star(c,pose.x-1,pose.y+5,2.4+5.2*pulse(t,205.35,.34)+3.5*pulse(t,210.8,.34))
  answer(c,t,antenna(pose))
  c.restore()
}
