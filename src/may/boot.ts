import {type C,TAU,ease,mix,oval,pulse,sheet,spot,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {dolly,shot} from '../march/camera.ts'
import {framing} from './typingFrame.ts'
import {powerOn} from './timing.ts'
import {emptied} from '../overture/kept.ts'

// The monitor fills the picture, and Skunky is just outside it. The brass
// lamp needs a place of its own: under the words on an upright picture, and
// to the right of the date where a wide one is tall enough to show its shade.
function monitor(w:number,h:number){
  const a=w/h
  if(a<1.12){
    const size=Math.max(450,a*800)
    return shot(w,h,398,223,size,1-187/size,.35+270*a/size)
  }
  const size=Math.max(mix(620,528,ease(1.5,1.75,a)),a*331)
  return shot(w,h,398,223,size,Math.max(.696,1-181/size),.493)
}
// After the snow has settled the camera goes back to the monitor. Skunky is
// out of the picture before the next scene brings him in at the drawing board.
export const again=[8.5,10.5] as const
export function bootFrame(w:number,h:number,t:number){
  const still=framing(w,h)
  if(t>=-.17&&t<=again[0])return still
  const a=w/h,tall=a<1.12,close=monitor(w,h)
  if(t< -9.54){
    const lamp=shot(w,h,248,46.7,tall?Math.max(329,a*439):Math.max(492,297*a),tall?.438:.492,tall?.495:.43)
    lamp.left-=lamp.width*.33*(1-ease(-13.55,-11.26,t))
    const f=dolly(lamp,close,248,46.7,ease(-11.93,-9.54,t))
    return {k:w/f.width,left:f.left,bottom:f.top+h*f.width/w,top:f.top}
  }
  const f=dolly(close,{w,h,width:w/still.k,left:still.left,top:still.top},403,225,ease(-3.06,-.17,t)-ease(...again,t))
  return {k:w/f.width,left:f.left,bottom:f.top+h*f.width/w,top:f.top}
}

// Each voice in the score has one moving point. The five that open
// the film's story return first. Their four replies accelerate.
export const jobs=[5,10,18,26,34].flatMap((n,row)=>Array.from({length:n},(_,i)=>{
  const at=row?1.9+1.33*(row-1+i/n):.39+.31*i
  const f=(row%2===1?n-1-i:i)+.5
  const x=22+199*f/n
  const y=26+26*row
  const id=row*43+i
  const a=TAU*(i/n+.158*row)
  return {at,id,x,y,row,dx:Math.cos(a),dy:Math.sin(a),blue:rand(id+.12)<.43}
}))
export const agentCount=(t:number)=>jobs.filter(j=>t+1e-7>=j.at).length
let mosaic:C|undefined
emptied(()=>{mosaic=undefined})

// Build a small pixel raster from this very frame of the windmill.
// Even as the pixels dissolve, the sails keep the same angular velocity.
function pixels(c:C,clip:HTMLCanvasElement,t:number){
  if(!mosaic)mosaic=sheet(112,78)
  mosaic.drawImage(clip,0,0,112,78)
  const amount=ease(2.9,powerOn,t)
  c.save()
  c.imageSmoothingEnabled=false
  c.beginPath()
  for(let i=0;i<28;i++){
    const rise=(1-amount)*(.65+rand(i+42)*.54)+.12*Math.sin(i*4+t*3)*Math.sin(Math.PI*amount)
    const y=170-175*ease(.05,.43,amount)+175*Math.max(0,rise-.49)*(1-ease(.63,1,amount))
    c.rect(-5+253*i/28,y,253/28+.45,171-y)
  }
  c.clip()
  c.drawImage(mosaic.canvas,-5,-5,253,175)
  c.fillStyle=tint(c,0,-5,0,170,'#03182bcb','#11263c85','#0c1b30a1')
  c.globalAlpha*=1-ease(powerOn-.15,powerOn+.3,t)
  c.fillRect(-5,-5,253,175)
  c.restore()
}

function stream(c:C,t:number,j:typeof jobs[number]){
  const {x,y,id,at,dx,dy,blue}=j
  const age=t-at
  if(age<0)return
  // The lights gather at the sail hub, then run outwards into the
  // picture. The last row joins as the boot chord sounds.
  const toHub=ease(Math.max(2.01,at+.08),Math.max(3.96+.6*rand(id),at+.67),t)
  const out=ease(powerOn-.38+rand(id+67)*.21,powerOn+.94,t)
  const length=1-ease(powerOn+.12,powerOn+.95,t)
  const q=Math.sin(Math.PI*toHub)
  const a=id*2.873+.39*t
  const spin=Math.atan2(dy,dx)+.882*t+.16*Math.sin(t*1.8+id)
  const radius=mix(15+72*rand(id*.61+1),4,ease(6.02,7.43,t))+132*out
  const rx=mix(x,156+Math.cos(spin)*radius,toHub)+q*(24*dy+17*Math.cos(a))
  const ry=mix(y,61+Math.sin(spin)*radius*.65,toHub)+q*(19*dx+17*Math.sin(a))
  const ink=blue?'#83fcff':'#ffcf72'
  const size=(1.24+(1-toHub)*.17+1.45*(1-ease(0,.3,age)))*(1-.65*toHub*ease(6.21,7.34,t))
  c.save();c.globalAlpha*=length
  c.globalCompositeOperation='screen'
  const tail=ease(0,.36,age)*.89
  if(tail>0){
    const reach=Math.min(.75,tail*(.41+q*.87))*(1-toHub)
    const arc=radius*toHub*.49*(1-out)
    const sx=mix(rx,x,reach)+arc*Math.sin(spin-.21)-out*Math.cos(spin)*38
    const sy=mix(ry,y,reach)-arc*.65*Math.cos(spin-.21)-out*Math.sin(spin)*26
    c.beginPath();c.moveTo(sx,sy)
    c.quadraticCurveTo((rx+sx)*.5+dy*q*23+.103*arc*Math.cos(spin),(ry+sy)*.5-dx*q*22+.074*arc*Math.sin(spin),rx,ry)
    c.lineWidth=.55+.41*q
    c.strokeStyle=tint(c,sx,sy,rx,ry,ink+'00',ink+'77',ink+'ea')
    c.stroke()
  }
  spot(c,rx,ry,4*size,4*size,ink+'c8',ink+'36',ink+'00')
  c.fillStyle=ink;c.fillRect(rx-size,ry-size,size*2,size*2)
  c.fillStyle='#fffde4';c.fillRect(rx-size*.45,ry-size*.45,size*.9,size*.9)
  c.restore()
}

// Coordinates local to the CRT. Leave its rim, window reflection
// and slight keystone intact throughout both May 19 stories.
// The rising mask clears y=171 at 3.836s. Until then the entire
// postcard is below the bottom of the glass, even on a large retina CRT.
export const firstPixel=3.8
export function boot(c:C,clip:HTMLCanvasElement|undefined,t:number){
  const reveal=ease(powerOn+.17,powerOn+1.49,t)
  if(reveal>=1)return
  c.save()
  c.globalAlpha*=1-reveal
  c.fillStyle=tint(c,22,0,113,170,'#0a192d','#133349','#0c2035')
  c.fillRect(-6,-12,264,184)
  for(let i=0;i<92;i++){
    const k=rand(i+97)*.6+.12
    oval(c,rand(i*26)*254,rand(i*13.07)*170,k,k,'#c4e5f6ab')
  }
  if(clip&&t>firstPixel)pixels(c,clip,t)
  for(const job of jobs)stream(c,t,job)
  const burst=pulse(t,powerOn+.09,.176)
  if(burst>.001){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha*=.78*burst
    spot(c,156,61,84,80,'#fffdd5','#f6b34a91','#ffefb100')
    spot(c,156,61,119,4,'#fffeda','#fff3cf00')
    spot(c,156,61,4,81,'#fffedf','#ffe2a800')
    c.restore()
  }
  c.fillStyle='#17243931'
  for(let i=0;i<168;i+=2.36)c.fillRect(-4,i,255,.58)
  c.restore()
}
export function status(c:C,t:number){
  const count=agentCount(t)
  if(!count)return
  c.save()
  c.globalAlpha*=1-ease(powerOn+.45,powerOn+1.23,t)
  type(c,count+(count===1?' agent':' agents'),121,186.6,18.4,'#ffdc90','600 Jet','center')
  c.restore()
}
