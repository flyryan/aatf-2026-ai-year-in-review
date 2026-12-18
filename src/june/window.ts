import {source} from '../overture/plates.ts'
import {type C,ease,mix,oval,spot,tint} from '../overture/paint.ts'
import {rand,mod} from '../stage/math.ts'
import {cues} from './timing.ts'

// The camera passes a window between the two worktables. A close frame,
// water on the glass and the distant skyline each travel at a different
// depth. Keep all coordinates analytic so scrubbing doesn't change the rain.
export function windowAt(t:number){
  // Ease slightly at the centre of the view, never coming to a stop.
  const u=ease(78.25,82.48,t)
  const pan=u+.054*Math.sin(2*Math.PI*u)
  const left=1.51-3.68*pan
  return {left,right:left+1.66,pan,light:ease(cues.lamp,cues.lamp+1.22,t)}
}

function city(c:C,w:number,h:number,t:number,sky:HTMLImageElement){
  const {pan,left}=windowAt(t)
  const near=Math.min(w,h),s=near/720
  const horizon=h*(.544-.049*pan)
  const width=Math.max(w*1.47,h*2.16)
  const height=width*sky.naturalHeight/sky.naturalWidth
  const dx=(w-width)*.5+w*(.5-pan)*.29
  c.fillStyle='#081929';c.fillRect(0,0,w,h)
  c.drawImage(source(sky),dx,horizon-.56*height,width,height)
  c.fillStyle=tint(c,0,0,0,h,'#0715229c','#15314a50','#172d4238','#0418313a','#051624ac')
  c.fillRect(0,0,w,h)
  spot(c,w*(.67-.28*pan),horizon,.59*w,.29*h,'#94cace3a','#7fabc11b','#41547800')

  // The rain beyond the glass falls past the distant windows. Highlights
  // on the closer droplets warm as the rays from the desk reach the pane.
  c.save()
  c.globalCompositeOperation='screen'
  for(let j=0;j<3;j++){
    const depth=.5+.52*j
    c.beginPath()
    for(let i=0;i<107;i++){
      const v=1.23+rand(i*11+j)*.84
      const y=h*mod(rand(i*59+7*j)+(t-79)*depth*v*.514,1.1)-.067*h
      const x=w*mod(rand(i*13+21*j)-pan*.37*depth,1.2)-.16*y+.043*w
      const len=s*depth*(8+13*rand(i*17+j))
      c.moveTo(x,y);c.lineTo(x-.16*len,y+len)
    }
    c.lineWidth=s*(.68+.4*j)
    c.strokeStyle=['#cadcff25','#c5daea36','#ddedfa4b'][j];c.stroke()
  }
  c.restore()
  const lamp=ease(cues.lamp,cues.lamp+.48,t)
  c.save()
  c.translate((left*.68+.18)*w,0)
  c.fillStyle=tint(c,-.19*w,.4*h,.88*w,.82*h,'#39516c00','#89aaca09','#bedcf318','#bedcf300')
  c.fillRect(-w,0,w*3,h)
  for(let i=1;i<144;i++){
    const x=w*(rand(i*51)*1.85-.22)
    const drop=rand(i*46)**3,slide=drop*ease(78.53+rand(i)*1.48,81.65+rand(i*91),t)
    const y=h*(rand(i*4)*1.14-.12+.19*slide),r=s*(.91+3.51*drop)
    if(y<0||y>h)continue
    if(slide>.08){
      const rise=h*slide*.139
      c.fillStyle=tint(c,0,y-rise,0,y,'#e4ecea00','#b4d6eb28')
      c.fillRect(x-r*.51,y-rise,r,rise)
    }
    oval(c,x,y,r,1.18*r,'#07182889',.17,Math.max(.4,s*.56),'#91b9ce54')
    oval(c,x+.1*r,y+.56*r,.68*r,.46*r,'#c4e2ed91',-.24)
    oval(c,x-.34*r,y-.54*r,.26*r,.21*r,'#ecf8ffa6')
  }
  c.restore()
  if(lamp){
    c.save();c.globalAlpha=lamp;c.globalCompositeOperation='screen'
    spot(c,w*(left+1.45),h*.42,near*.41,near*.5,'#ffce797f','#e69d422d','#edaa4600')
    c.restore()
  }
}

function jamb(c:C,x:number,w:number,h:number,side:number){
  const r=mix(.052,.035,ease(.54,2.12,w/h))*w
  if(x< -r*3.1||x>w+r*3.1)return
  c.save();c.translate(x,0);c.scale(side,1)
  c.fillStyle=tint(c,-3*r,0,3*r,0,'#01142500','#04152270','#041422ea','#02121a81','#00122000')
  c.fillRect(-3*r,0,6*r,h)
  c.fillStyle=tint(c,-r,0,r,0,'#050f1a','#142433','#1c3040','#2a3d4c','#09182a','#081523')
  c.fillRect(-r,0,2*r,h)
  for(const [x,tone] of [[-.92,'#020d1a'],[-.68,'#726653'],[.16,'#081727'],[.28,'#4f6068'],[.67,'#344558']] as const){
    c.fillStyle=tone;c.fillRect(r*x,0,.045*r,h)
  }
  c.fillStyle=tint(c,0,0,0,h,'#051019aa','#11293223','#020e1dc7')
  c.fillRect(-r,0,2*r,h)
  c.restore()
}

export function crossing(c:C,w:number,h:number,t:number,sky:HTMLImageElement,before:()=>void,after:()=>void){
  const {left,right}=windowAt(t)
  if(left>=1.17){before();return}
  if(right<=-.17){after();return}
  function pane(a:number,b:number,draw:()=>void){
    if(a>=w||b<=0)return
    c.save();c.beginPath();c.rect(a-2,-1,b-a+4,h+2);c.clip();draw();c.restore()
  }
  pane(0,w*left,before)
  pane(w*left,w*right,()=>city(c,w,h,t,sky))
  pane(w*right,w,after)
  jamb(c,w*left,w,h,1)
  jamb(c,w*right,w,h,-1)
}
