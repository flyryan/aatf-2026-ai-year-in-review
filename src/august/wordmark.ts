import {type C,TAU,type,ease,mix,oval,tint,spot} from '../overture/paint.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,amber,box,cream,cubic,edge,flare,lens,plane,plate,view,zoom} from './stage.ts'

const page=plane([727,158],[945,225],[759,486],[512,379])
const rows=['At dawn,','the train','crossed','the river.']
const scan=(t:number)=>cubic(page(.31,.194),page(.89,.31),page(.157,.581),page(.619,.773),ease(cues.lens,50.99,t))

function desk(w:number,h:number,t:number){
  const enter=ease(44.85,47.21,t),leave=ease(51.28,53.16,t)
  const f=view(w,h,742,299,758,478,.69,.52,.628)
  return zoom(f,743,290,1.02+.046*enter+.18*ease(46.57,51.24,t),(.48*(1-enter)-.48*leave)*w)
}

// The magnified text is a second optical pass over the same ink. No
// marks are visible to the unaided eye. The warm pattern is illustrative.
function sentence(c:C,t:number,inside:boolean){
  for(let i=0;i<rows.length;i++){
    const v=.239+.176*i,[x,y]=page(.5,v),[s,l]=page(.59,v),[m,n]=page(.5,v+.091)
    const appear=ease(cues.ink+i*.312,cues.ink+.308+i*.312,t)
    if(!appear)break
    c.save();c.transform((s-x)/20,(l-y)/20,(m-x)/50,(n-y)/26,x,y)
    c.beginPath();c.rect(-97,-36,194*appear,58);c.clip()
    const which=i%2===1
    type(c,rows[i],0,0,31,'#332931','600 Jet','center',192)
    if(inside){
      const u=which?15:-43
      edge(c,[u-29,8],[u+31,8],2.2,'#94522c')
      for(let j=0;j<6;j++){
        oval(c,u-25+j*10,15,2,2,(j+2*i)%4<2?'#3b665e':'#c18847')
      }
    }
    c.restore()
  }
}
export const watermark:Shot=(c,w,h,t,a,low)=>{
  const f=desk(w,h,t)
  c.save();lens(c,f);plate(c,f,a.tray)
  sentence(c,t,false)
  const on=low?1:ease(47.62,48.43,t)
  if(on>0){
    // The magnifier comes in whole from beyond the right edge of the picture.
    const [tx,y0]=scan(t),x=mix(f.left+f.width+90,tx,on),y=y0-98*(1-on)
    alpha(c,1,()=>{
      c.save();c.translate(x+5,y+13)
      spot(c,-7,6,78,93,'#290d096b','#3e251847','#16080900')
      oval(c,-4,3,56,56,'transparent',0,8,'#43241337')
      edge(c,[36,37],[115,125],18,'#4a2d164b');c.restore()
      c.save();c.translate(x,y);c.rotate(.813+.08*Math.sin(t*1.8))
      box(c,48,-6,49,12,4,tint(c,0,-6,0,6,'#80512e','#fffac3','#d8a652','#643620'),1.6,'#3c2718')
      box(c,79,-11,113,22,11,tint(c,5,-11,5,11,'#542e24','#b77043','#80432a','#47251d','#291719'),2,'#22151a')
      for(const d of [72,76,82,172,179,182])box(c,d,-12.2,3.7,24.4,1.8,amber,1.3,'#774221')
      edge(c,[89,-6],[169,-6],1.2,'#f1c483')
      c.restore()
      c.save();c.beginPath();c.arc(x,y,55,0,TAU);c.clip()
      // It enlarges whatever lies under it: the desk, the tray, then the page.
      c.save();c.translate(x,y);c.scale(1.37,1.37);c.translate(-x,-y)
      plate(c,f,a.tray);c.restore()
      c.fillStyle=tint(c,x-30,y-39,x+22,y+55,'#fff5d44d','#fffbe866','#efdebf33');c.fillRect(x-60,y-60,120,120)
      c.translate(x,y);c.scale(1.37,1.37);c.translate(-x,-y)
      sentence(c,t,true);c.restore()
      oval(c,x,y,60,60,'transparent',0,10.9,'#3a221e')
      oval(c,x,y,60,60,'transparent',0,8.28,tint(c,x-32,y-61,x+52,y+54,'#fff3a7','#b4742a','#fbdc94','#9b6026','#fadd98','#7b4b25'))
      oval(c,x,y,56.2,56.2,'transparent',0,1.28,'#f5ce87')
      c.beginPath();c.arc(x,y,47,3.39,4.68);c.lineWidth=4.5;c.strokeStyle='#fffffff2';c.stroke()
      flare(c,x+26,y-54,20,cream,.46+.26*Math.sin(3*t))
    })
  }
  c.restore()
}
