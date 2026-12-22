import {type C, type Point, mix, ease, paint, oval, spot, tint, pulse, windowed} from '../overture/paint.ts'
import {pinchCorner} from '../overture/hands.ts'
import {rand} from '../stage/math.ts'
import {drawRover, station, wheelMark} from './rover.ts'

// Plate coordinates describe an illustrated route through the valley.
// The two ridges narrow the passage, leaving a clear channel.
const width=1000, height=562.5, waypoint=748
function trace(x:number,correction=1){
  // A continuous bend out of the pass, with no sudden changes of heading.
  const y=297+(x-422)*.185+13*Math.log1p(Math.exp((x-570)/26))
  return y-77*(1-correction)*pulse(x,waypoint,91)*ease(598,694,x)
}
function at(x:number){
  return station(x,trace(x),trace(x+.5)-trace(x-.5))
}

// Wheel phase comes from distance travelled on the ground, independently
// of the follow camera. A seek to any frame gives the same tracks and pose.
const start=422
const travel=[0]
for(let i=1;i<=345;i++){
  const a=at(start+i-1),b=at(start+i)
  travel[i]=travel[i-1]+Math.hypot(b.x-a.x,b.y-a.y)
}
function distance(x:number){
  const i=Math.floor(x-start)
  return mix(travel[i],travel[i+1],x-start-i)
}

function ripples(c:C,x:number,y:number,turn:number,scale:number){
  c.save()
  c.translate(x,y);c.rotate(turn);c.scale(scale,scale)
  // The long slip faces are made from irregular, thinning ink strokes.
  // Leave the grain of the painted surface visible through the crests.
  const bank=new Path2D('M-111 4 Q-74 -2 -45 -19 C-12 -35 13 -24 42 -21 Q88 -15 131 -29 Q119 4 71 24 Q15 38 -18 23 Q-69 6 -111 4Z')
  paint(c,bank,tint(c,0,-24,0,32,'#a1532100','#ffb44b2c','#ffde7e4c','#64301d00'))
  for(let i=-12;i<=13;i++){
    const offset=i*8.9+rand(i)*1.5
    const h=9+17*Math.exp(-((offset/69)**2))+2.5*Math.sin(i*1.6)
    const z=7*Math.sin(i*.31)+2*rand(i+50)
    c.save();c.translate(offset,z)
    c.globalAlpha*=.9*ease(-13,-5,i)*(1-ease(6,14,i))
    c.rotate(.27+Math.sin(i*.28)*.23)
    const top=-h*.86
    const path='M3 '+top+' Q-5 '+(-h*.08)+' 0 '+h+' Q-12 '+(.09*h)+' 3 '+top+'Z'
    paint(c,path,tint(c,1,top,-1,h,'#52221800','#6823168f','#752d1b00'))
    paint(c,'M3 '+top+' Q-2 1 0 '+h+' Q-7 -1 3 '+top+'Z',
      tint(c,3,top,1,h,'#ffdb9b00','#ffdd93b7','#ffdd9300'))
    c.restore()
  }
  c.restore()
}

function tracks(c:C,x:number){
  for(const side of [-1,1]){
    const points:Point[]=[]
    const stop=x-23
    for(let s=448;s<stop;s+=2)points.push(wheelMark(at(s),side))
    points.push(wheelMark(at(stop),side))
    const path=new Path2D()
    points.forEach(([u,v])=>path.lineTo(u,v))
    const gradient=tint(c,432,325,x,trace(x),'#81392900','#86342454','#53262280')
    paint(c,path,undefined,5,gradient)
    c.beginPath()
    for(let i=1;i<points.length-1;i++){
      const [x,y]=points[i]
      const [u,v]=points[i-1]
      const a=Math.atan2(y-v,x-u)+Math.PI*.50
      const d=1.95+rand(i)*.9
      c.moveTo(x-Math.cos(a)*d,y-Math.sin(a)*d)
      c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
    }
    c.lineWidth=.78;c.strokeStyle=gradient;c.stroke()
  }
}

function course(c:C,x:number,correction:number,t:number){
  c.save()
  c.lineCap='round'
  const route=new Path2D('M377 74 C506 97 700 137 554 207 C471 247 413 296 462 304.6')
  for(let k=462;k<x;k+=2)route.lineTo(k,trace(k))
  route.lineTo(x,trace(x))
  paint(c,route,undefined,5.6,'#713c223d')
  paint(c,route,undefined,2.8,tint(c,400,74,548,320,'#fcdba225','#ffe9bbab','#fff0ca'))
  // The proposed waypoints keep their ground positions while the pin
  // moves. The previous centreline survives briefly for comparison.
  for(const ghost of [true,false]){
    c.save()
    const light=ghost?windowed(t,4.31,4.78,5.74,6.45):ease(.38,2.26,t)
    c.globalAlpha*=light
    if(light>0){
      const path=new Path2D()
      const origin=ghost?620:422
      const to=ghost?856:1060
      // Anchor even the first visible dash to the terrain as the rover moves.
      c.beginPath();c.rect(x,0,width,height);c.clip()
      for(let u=origin;u<=to;u+=2)path.lineTo(u,trace(u,ghost?0:correction))
      c.setLineDash(ghost?[2.6,5.5]:[9,6])
      paint(c,path,undefined,ghost?3.2:5.6,ghost?'#75412965':'#5a2a1e6e')
      paint(c,path,undefined,ghost?1.55:2.75,ghost?'#ffdb8eab':'#fff5ce')
      c.setLineDash([])
      const y=trace(waypoint,ghost?0:correction)
      const r=8.7+(!ghost?3.7*pulse(t,5.41,.078):0)
      oval(c,waypoint,y,r,r*.65,ghost?'#bd643f':'#a6573d',.04,2,ghost?'#ffe2aeab':'#fff1bd')
      oval(c,waypoint,y,3,2,'#fff5cf')
    }
    c.restore()
  }
  c.restore()
}

function grit(c:C,x:number,v:number,travel:number,side:number){
  if(v<.01)return
  const [u,y]=wheelMark(at(x-29),side)
  c.save();c.globalAlpha*=v*.66
  spot(c,u-21,y-5,35,11,'#f8bb7c9a','#ed995200')
  spot(c,u-10,y-3,22,7,'#ffdb9b91','#ffc97100')
  for(let i=0;i<26;i++){
    const age=(rand(i+side*3.4)+travel*.94)%1
    const life=Math.sin(age*Math.PI)
    const size=(.42+rand(i+23.5)*1.17)*life
    const a=u-age*(18+rand(i-3)*31)
    const b=y-life*(rand(i+.6)*12+1.6)-age*4
    oval(c,a,b,size*1.5,size,rand(i+76)>.48?'#fff4ba99':'#943b1b71')
  }
  c.restore()
}

// The point of the pin is the registration point for the hand, shadow,
// route and impact. After release the pin stays in terrain coordinates.
function pin(c:C,t:number,corrected:number,reduced:boolean){
  if(t<3.58)return
  const move=1-ease(3.58,4.5,t)
  const lift=1-ease(5.17,5.42,t)
  const down=pulse(t,5.42,.064)
  const away=ease(5.85,6.69,t)
  const x=waypoint+move*311
  const y=trace(waypoint,corrected)-move*46-lift*21+down*2
  const tilt=.415+.23*move+.065*lift-.038*down
  const scale=1+lift*.042
  const grip=.34+.6*ease(5.74,6.10,t)-down*.10
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.save()
  c.globalAlpha*=1-.56*lift
  c.translate(lift*21,lift*28)
  spot(c,18,8,26+lift*9,8+lift*4,'#46232181','#48211d00')
  paint(c,'M0 0 L28 7 L33 1 Q42 5 42 14 L32 13 L30 18 Q24 18 19 10Z','#56271b58')
  c.restore()
  c.save()
  c.rotate(tilt)
  const black='#361d25'
  paint(c,'M-1.85 -30 L-1.3 -7 L0 1 L1.35 -6 L1.85 -30Z',
    tint(c,-1.85,0,1.85,0,'#4a3229','#fff2d8','#8c7268'),1.05,black)
  oval(c,0,-26,11,4.5,'#822329',0,1.3,black)
  paint(c,'M-11 -26 Q-4 -31 -6.3 -42 L6.3 -42 Q4 -32 11 -26 Q0 -20 -11 -26Z',
    tint(c,-9,0,10,0,'#a12726','#f84a36','#c72c27','#820f26'),1.25,black)
  paint(c,'M-5 -28 Q-3 -32 -4 -38 L-2 -38 Q-1 -31 -2 -28Z','#ffb576')
  paint(c,'M-13 -40 L-13 -46 Q-13 -50 0 -50 Q13 -50 13 -46 L13 -40 Q0 -33 -13 -40Z',
    tint(c,-13,0,13,0,'#a82b27','#fb6541','#be191d','#87212d'),1.35,black)
  oval(c,0,-46,13,5,'#f44b31',0,1.17,black)
  paint(c,'M-11 -46 Q-7 -51 6 -49 Q-3 -49 -7 -45Z','#ffca94')
  c.restore()
  if(away<1&&!reduced){
    const roll=.01+move*.3-.27*away
    const u=38*Math.sin(tilt)+15+away*420
    const v=-38*Math.cos(tilt)-7-away*60+Math.sin(Math.PI*away)*-21
    pinchCorner(c,u,v,.57,roll,grip,.36+.6*lift)
  }
  c.restore()
}

// Ease into the edges of the landscape. A hard clamp would stop the
// camera mid-pan as the aspect ratio changes how much ground is visible.
function pan(target:number,viewport:number,landscape:number){
  const span=landscape-viewport
  const d=Math.min(.45*span,.042*viewport)
  if(target>=d)return 0
  if(target<=-span-d)return -span
  if(target>-d)return -((target-d)**2)/(4*d)
  if(target<-span+d)return -span+((target+span+d)**2)/(4*d)
  return target
}

function camera(w:number,h:number,u:number){
  const tall=1-ease(.65,1.46,w/h)
  const approach=ease(-.8,3.51,u)
  const home=ease(5.95,8.94,u)
  const x=497+120*approach+59*home
  const correction=ease(4.49,5.27,u)
  const settle=ease(2.17,4.67,u)
  const pull=ease(5.42,9.72,u)
  const push=ease(0,4.9,u)
  // On wide screens let the rover drive ahead of the camera after release.
  const anchor=mix(x,mix(636,666,tall),settle*(1-home))+mix(-43,8,tall)*home
  const targetY=trace(x)+(settle-pull)*35
  const wide=1.23+.28*push-.26*pull
  const close=1.09-.08*settle+.09*pull
  const k=Math.max(w/width,h/height)*mix(wide,close,tall)
  const tx=pan(w*mix(.645,.51,tall)-anchor*k,w,width*k)
  const horizon=mix(.656,.64,tall)-.09*ease(2.04,3,w/h)*settle
  const ty=pan(h*horizon-targetY*k,h,height*k)
  return {k,tx,ty,x,correction,approach,home}
}
// Where the flat red head of the pin sits on screen once it is planted.
export function pinHead(w:number,h:number,t:number){
  const {k,tx,ty,correction}=camera(w,h,t),tilt=.415
  return {x:tx+k*(waypoint+46*Math.sin(tilt)),y:ty+k*(trace(waypoint,correction)-46*Math.cos(tilt)),r:13*k}
}

export function drawMars(c:C,w:number,h:number,t:number,reduced:boolean,terrain:HTMLImageElement){
  const u=reduced?(t<4.44?3.2:t<6.25?5.72:9.4):t
  const {k,tx,ty,x,correction,approach,home}=camera(w,h,u)
  c.save()
  c.translate(tx,ty);c.scale(k,k)
  c.drawImage(terrain,0,0,width,height)
  ripples(c,748,367,.52,.91)
  ripples(c,728,499,.49,.84)
  const speed=Math.min(1,(approach*(1-approach)+home*(1-home))*5)
  const p=at(x)
  const distanceAlong=distance(x)
  const curvature=(at(x+6).yaw-at(x-6).yaw)/(distance(x+6)-distance(x-6))
  const look=.24-.36*ease(2.9,4.42,u)+.56*ease(4.9,5.48,u)-.35*ease(6,7.1,u)+.46*ease(8.39,9.54,u)
  tracks(c,x)
  course(c,x,correction,u)
  if(!reduced)grit(c,x,speed,distanceAlong,-1)
  drawRover(c,p,distanceAlong,curvature,look)
  if(!reduced)grit(c,x,speed,distanceAlong,1)
  pin(c,u,correction,reduced)
  c.restore()
}
