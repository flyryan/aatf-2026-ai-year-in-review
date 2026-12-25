import {source} from './plates.ts'
import {type C,type Paints,ease,keys,mix,oval,paint,pulse,spot,tint,windowed} from './paint.ts'
import {whole} from '../stage/whole.ts'

// All pivots use the 820-unit drawing grid of the face cel.
function ear(c:C,x:number,y:number,far:boolean,rotation:number){
  c.save()
  c.translate(x,y)
  c.rotate(rotation)
  c.scale(far?-.72:1,far?.9:1)
  const rim=tint(c,26,-134,90,9,far?'#ae8763':'#676163','#39383a','#171823')
  paint(c,'M-44 -18 Q-14 -120 41 -144 C104 -170 160 -123 141 -46 C121 41 51 49 1 21 Z',rim,9)
  paint(c,'M-17 -40 Q25 -167 94 -128 Q31 -149 -17 -40Z',far?'#e9c79b':'#aca59e')
  paint(c,'M6 -21 C41 -117 88 -135 112 -91 Q127 -48 74 -5 Q64 5 32 3 Q56 -17 54 -29 Q44 -21 35 -24 L48 -45 Z',tint(c,75,-81,80,6,'#29252b','#604c4d','#946f5b'),6,'#18151a')
  paint(c,'M36 -24 Q91 -91 85 -36 Q82 -15 48 -1 Q64 -19 61 -29Z','#deb38b52')
  c.restore()
}

export type Gaze={
  look:number,down:number,blink:number,wide:number,glint:number,smile:number,snap:number,quirk:number
  catchlight?:(c:C,near:boolean)=>void
}
// The lens and the animated pupil share a pivot. The first projected frame
// registers one-for-one with the city, even on a tall or ultra-wide screen.
const inkScale=.409
const nearX=453, nearY=454

export type Reflection={frame:HTMLCanvasElement,w:number,h:number,yaw:number,t:number}
export function eyeCamera(frame:HTMLCanvasElement,t:number,x:number,y:number,yaw:number,phone:boolean){
  const {look,down}=performanceAt(t,false,phone)
  const X=inkScale*(nearX+look*26-6-410)
  const Y=inkScale*(nearY+down*38+4-5-768)
  const a=Math.cos(yaw),b=Math.sin(yaw)
  const scale=Math.max(frame.width/50,frame.height/65,Math.hypot(frame.width/54,frame.height/79))
  const reflection:Reflection={frame,w:frame.width/scale,h:frame.height/scale,yaw,t}
  return {x:x+X*a-Y*b,y:y+X*b+Y*a,zoom:scale/inkScale,reflection}
}

function cornea(c:C,{frame,w,h,yaw,t}:Reflection){
  const round=ease(35.43,35.62,t),bloom=ease(35.54,36.51,t)
  const glow=1-ease(37.1,39.47,t)
  c.save()
  c.translate(0,-5)
  c.rotate(-yaw)
  c.globalAlpha*=glow
  c.scale(w*.5*(1+bloom*.58),h*.5*(1+bloom*.58))
  c.drawImage(frame,-1,-1,2,2)
  // Feather the image into the black of the pupil as the lens retreats.
  c.globalAlpha*=round
  const edge=c.createRadialGradient(0,0,.5,0,0,1)
  edge.addColorStop(0,'#0b090e00')
  edge.addColorStop(.48,'#0b090e32')
  edge.addColorStop(.991,'#0b090e')
  edge.addColorStop(1,'#0b090e')
  c.fillStyle=edge;c.fillRect(-1.09,-1.09,2.18,2.18)
  c.restore()
  if(bloom>0){
    c.save();c.globalAlpha*=glow*bloom
    c.globalCompositeOperation='screen'
    spot(c,1,0,35,39,'#ffbd5721','#ff920e14','#ff880000')
    spot(c,-6,29,32,18,'#ffbb655a','#ffb85400')
    c.restore()
  }
}

function striations(c:C,intensity:number){
  if(intensity<.01)return
  c.save()
  c.globalAlpha*=intensity
  c.translate(1,-5)
  c.scale(1,1.44)
  for(let j=0;j<84;j++){
    c.rotate(Math.PI/42)
    const d=2.5*Math.sin(j*2.41)
    const s=1.2+Math.cos(j*6.03)
    c.fillStyle=j%2?'#f4b77231':'#150b0d66'
    c.beginPath()
    c.moveTo(28+d,0);c.lineTo(39,s);c.lineTo(35,-s*.26);c.fill()
  }
  c.restore()
}

function eye(c:C,a:Gaze,near:boolean,reflection?:Reflection){
  const {look,down,blink,wide,glint}=a
  // Work in a normalized eye. The far eye recedes and slopes with the muzzle.
  c.save()
  if(near){c.translate(nearX,nearY)}
  else{c.translate(191,468);c.transform(-.59,0,.07,.855,0,0)}
  const paper=near?'#f6edda':'#fff1d3'
  const lid=tint(c,-28,-102,6,67,near?'#e8dcc5':'#e5cda8',paper,near?'#f8f2e6':'#fff6e4')
  // Regenerate the upper arch and inked lash at each pose, right down to the cheek.
  paint(c,'M-85 -5 Q-90 -128 5 -122 Q82 -115 87 -85 L94 -64 L76 -56 L71 34 Q29 44 -42 83 Q-89 61 -85 -5 Z',lid)
  const raise=wide*9
  const top=(v:number)=>mix(v-raise,43,blink)
  // The lower edge follows the upward slope of the cheek, with a bowed upper lid.
  const shape=new Path2D()
  shape.moveTo(-40,77)
  shape.bezierCurveTo(mix(-90,-35,blink),mix(58,77,blink),mix(-67,4,blink),top(-86),mix(-6,10,blink),top(-84))
  shape.bezierCurveTo(mix(55,32,blink),top(-84),mix(85,42,blink),mix(-12,38,blink),mix(53,53,blink),38)
  shape.quadraticCurveTo(1,near?60:54,-40,near?83:77);shape.closePath()
  if(blink<.99){
    c.save()
    c.clip(shape)
    const whites=tint(c,0,-84,0,50,'#afb8c4','#faf7ef',near?'#fffcf2':'#fff7e2')
    paint(c,shape,whites)
    c.translate((near?look*26-6:-look*26-5),down*38+4)
    const iris=oval(c,0,0,near?36:40,50-wide*4,tint(c,6,-36,-3,42,'#0a0a0c','#211510','#6b4120'),-.07,4,'#110e12')
    c.clip(iris)
    if(reflection)striations(c,windowed(reflection.t,35.52,36,36.89,37.66))
    const pupil=oval(c,1,-5,29,42,'#0b090e')
    if(reflection){
      c.save();c.clip(pupil)
      cornea(c,reflection)
      c.restore()
      c.globalAlpha*=ease(35.89,36.41,reflection.t)
    }
    if(reflection){
      c.save()
      c.globalAlpha*=windowed(reflection.t,35.93,36.23,36.85,37.51)
      c.globalCompositeOperation='screen'
      spot(c,near?11:-11,-22,17,19,'#ffddb5db','#ffca7929','#ffbb6c00')
      const lip=tint(c,0,-37,0,-11,'#bdc3c39e','#93959b3d','#ecf0f600')
      paint(c,'M-27 -19 Q-13 -54 18 -35 Q-4 -42 -27 -9Z',lip)
      c.restore()
    }
    oval(c,near?11:-11,-22,9,11,'#fffdeb',.2)
    oval(c,near?18:-18,-7,3.5,4.3,'#ffcc79')
    // A small moving source in front of the character shares the same
    // iris and lid clips as the fixed studio reflections.
    a.catchlight?.(c,near)
    if(glint>.001&&!reflection){
      c.globalAlpha*=glint
      c.globalCompositeOperation='screen'
      spot(c,-7,10,36,32,'#ee98199e','#b3703800')
      c.fillStyle='#ffd98c'
      for(let j=-2;j<=2;j++) c.fillRect(8*j-3,9+.95*j*j,5,4)
    }
    c.restore()
  }
  if(blink<.98){
    c.save();c.globalAlpha*=1-blink
    paint(c,shape,null,6,'#302224')
    c.restore()
  }
  // Cover the corners as the lids close. The lash meets the lower lid on a blink.
  const x=-40, y=77
  const lash=new Path2D()
  lash.moveTo(x,y)
  lash.bezierCurveTo(mix(-90,-18,blink),mix(58,68,blink),mix(-67,-4,blink),mix(-86-raise,57,blink),mix(-6,9,blink),mix(-84-raise,54,blink))
  lash.bezierCurveTo(mix(55,27,blink),mix(-84-raise,46,blink),mix(85,43,blink),mix(-12,41,blink),53,38)
  paint(c,lash,null,8,'#130f14')
  c.save()
  c.translate(mix(36,54,blink),mix(-68-raise,38,blink))
  c.rotate(-blink*.68)
  paint(c,'M-30 -16 Q15 10 43 -14 Q40 8 15 11 L-7 4Z','#120f14')
  c.restore()
  paint(c,near?'M-43 86 Q4 49 91 34 Q30 40 -43 86':'M-43 80 Q13 48 85 33 Q36 36 -43 80','#392625',2,'#231922')
  const browLift=(near?1:.64)*(a.snap*16+wide*6+a.quirk*(near?19:-5))
  c.translate(0,-browLift+9*blink)
  c.rotate((near?1:-1)*.04)
  paint(c,'M-53 -133 C-37 -181 20 -165 46 -112 Q-13 -153 -53 -133Z','#302221',2.5,'#1b1516')
  c.restore()
}

function mouth(c:C,open:number){
  if(open<.14)return
  open=(open-.14)/.86
  // Hinge the lower lip down from the two fixed corners of the inked smile.
  c.save()
  const m=new Path2D()
  m.moveTo(255,668)
  m.bezierCurveTo(312,698,406,672,461,584)
  m.bezierCurveTo(415,662+open*32,311,696+open*99,255,668)
  paint(c,m,tint(c,370,622,371,723,'#170f13','#572029','#290e16'),6,'#251516')
  c.clip(m)
  c.translate(0,-26*(1-open)-9)
  paint(c,'M305 772 Q300 698 348 708 Q409 656 427 729 L401 771Z',tint(c,354,695,362,738,'#ee9074','#bb4945'),4,'#581d25')
  paint(c,'M324 728 Q335 711 350 707 Q331 718 324 743','#99383d')
  c.restore()
}

export function performanceAt(time:number,reduced=false,phone=false):Gaze {
  const poster=time<0,t=reduced?(poster?-1:time):time
  const resting=poster?.5+.5*Math.cos(t*1.24):0
  let look=poster?-.6+.38*resting:keys(t,[
    [6,-.14],[7.21,-.1],[7.36,-.92],[9.58,-.78],[9.78,-.54],[10.22,-.55],[10.38,.03],[11.34,.07],
    [11.6,-.3],[15.7,-.26],[16.82,-.4],[17.08,-.86],[18.52,-.91],[18.7,-.5],[19.4,-.63],
    [35.38,-.16],[36.37,-.25],[36.62,-.56],[37.24,-.66],[38.82,-.72],[39.42,-.9],[42,-.8],[42.6,-.6],[43.74,-.7],[44.32,.12]
  ])
  let down=poster?.75:keys(t,[
    [7.25,1],[7.36,-.37],[9.38,-.31],[9.56,-.06],[10.19,.07],[10.34,-.29],[11.21,-.17],
    [11.61,.99],[16.42,.98],[17.08,.59],[18.45,.69],[18.74,.55],[35.38,.04],[36.13,.06],[36.64,.18],[37.84,.51],
    [39.12,.61],[39.46,.72],[42.4,.71],[43.42,.45],[44.4,.98]
  ])
  if(phone && t>=7.25 && t<=11.61){
    const tracking=windowed(t,7.25,7.44,11.14,11.61)
    look=mix(look,-.86+1.17*ease(7.46,10.47,t),tracking)
    down=mix(down,-.83,tracking)
  }
  const blink=poster?pulse(Math.abs(t)%5,3.6,.087):Math.max(...[7.13,9.85,11.55,15.92,18.28,37.51,41.42,43.91].map(x=>pulse(t,x,.068)))
  const wide=poster?.25:windowed(t,7.24,7.57,8.01,9.59)+windowed(t,10.24,10.49,10.91,11.38)+windowed(t,16.72,18.34,20.2,21.6)+windowed(t,34,36,40.3,42)
  const smile=poster?.84+.12*resting:keys(t,[[6,.13],[7.28,.02],[8.7,.67],[10.17,.4],[10.61,.08],[11.3,.39],[12,0],[16.78,.03],[17.73,.91],[19.2,.99],[36,.84],[38.24,.48],[39.57,0],[41.8,.01],[43.7,.7],[45,.14]])
  const glint=poster?.38:keys(t,[[6.8,0],[7.5,.76],[10.7,.78],[11.6,0],[16.4,0],[19.4,1],[36,1],[39.47,0]])
  const quirk=poster?.15:windowed(t,7.4,8.1,9.4,10)+windowed(t,10.19,10.38,11.2,11.9)+windowed(t,38.1,39.52,41.6,43.58)
  const snap=reduced?0:pulse(t,7.33,.13)+pulse(t,10.33,.17)+pulse(t,18.7,.2)
  return {look,down,blink:reduced?0:blink,wide,smile,glint,quirk,snap}
}

export function head(c:C,p:Paints,t:number,x:number,y:number,angle:number,reduced:boolean,phone:boolean,reflection?:Reflection,gaze?:Gaze){
  const a=gaze??performanceAt(t,reduced,phone)
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(inkScale,inkScale);c.translate(-410,-768)
  // An ear orients to the chime before the head turns.
  const flick = reduced?0:t<0?.2*pulse(Math.abs(t)%7,2,.18):.53*a.snap-.19*pulse(t,7.57,.16)+.43*pulse(t,39.4,.14)
  ear(c,193,269,true,.11+flick)
  ear(c,608,273,false,.075-flick)
  c.drawImage(source(p.head),0,0,820,820)
  eye(c,a,false,reflection);eye(c,a,true,reflection)
  if(reflection)whole(c)
  mouth(c,a.smile)
  c.restore()
}
