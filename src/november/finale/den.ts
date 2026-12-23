import {type C,type Art,spot,oval,paint,brass,dissolve,focus,tint,rect,line,
  foley,track,text,halo,pen,mix,ease,pulse,sparkle,rand,TAU} from './stage.ts'
import {course,controls,layer,sheets} from './course.ts'

// The TV sits on the painted console. One camera advances from behind
// the chair through its bezel. The same projected putt runs on both sides.
const tx=-54,ty=-119,box=644,half=box/2
const left=-half,top=-box*9/32
const seatX=166,seatY=302,head=671
const back='#151621'

export function theatre(w:number,h:number,t:number){
  const {x,y,k,tall}=focus(w,h)
  const press=.89+.11*ease(313.1,314.6,t)
  const zoomIn=ease(318.615,319.638,t)
  const target=Math.max(w/box,h/(box*9/16))*1.016
  const z=k*(1+.033*ease(314.54,318.53,t))
  const push=z*(target/z)**zoomIn
  const zoom=push*(1+1.12*(1-press))
  const cx=x+k*(tx+(tall?28:0))
  const cy=y+ty*k
  const centerX=mix(cx,w/2,zoomIn)-122*k*(1-press)
  const centerY=mix(cy,h/2,zoomIn)-416*k*(1-press)
  const x0=centerX-half*zoom,y0=centerY+top*zoom
  const mood=ease(318.61,319.76,t)
  const aimX=mix(centerX,x,mood),aimY=mix(centerY,y,mood)
  // As the aperture opens, widen the field of view. The size of the
  // ball is monotone through this move, even on tall displays.
  const ratio=mix(.00125*z*box*(1+1.12*(1-press)),k,mood)
  const stretch=Math.max(3.21,(cx/k+15)/350,((h-cy)/k-210)/149,(cy/k+223)/244)
  return {stretch,x0,y0,centerX,centerY,zoom,ratio,aimX,aimY,zoomIn,press}
}
type Camera=ReturnType<typeof theatre>

function screen(c:C,p:Camera,t:number,a:Art){
  // Coordinates on the room master after scaling it to 700 by 393.75.
  // The top of the painted cabinet is y=244. Keep the front feet just
  // on the lower side of the rear edge throughout the move.
  const base=top*-1+36
  const stretch=p.stretch
  const x0=-350*stretch,y0=base-244*stretch
  c.drawImage(a['evening-room'],x0,y0,700*stretch,393.75*stretch)
  spot(c,17,base+1,391,24,'#0e0814bb','#13050f00')
  // Subtle moving light cast by the landscape on the wall.
  c.save()
  c.globalCompositeOperation='screen';c.globalAlpha*=.31+.05*Math.sin(t*3.19)
  halo(c,0,0,612,408,'cyan')
  c.restore()
  spot(c,0,0,477,275,'#0b0819a9','#10071300')
  const leg=tint(c,-30,0,75,0,'#151723','#68828c','#111923')
  for(const side of [-1,1]){
    const x=side*252
    spot(c,x,base+2,61,12,'#130519da','#0e061000')
    pen(c,[[x-12,169],[x-22,base-3],[x+22,base-3],[x+12,169]],leg,3,back)
    rect(c,x-41,base-4,83,7,3,leg,3,back)
  }
  rect(c,left-14,top-14,box+28,-2*top+33,17,tint(c,0,top-14,0,base,'#666b68','#1d2021','#14151e','#11111f'),4,back)
  rect(c,left-9,top-8,box+18,-2*top+18,13,'#090e18',2,'#303943')
  halo(c,half-19,-top+14,13,8,'cyan')
  oval(c,half-19,-top+14,3.31,2.29,'#96ffef')
  line(c,[-28,-top+14],[28,-top+14],2.72,'#54605c')
  const dust=1-ease(318.53,319.38,t)
  dissolve(c,dust,()=>{
    for(let i=0;i<66;i++){
      const dx=358+rand(i*359)*376
      const y=rand(i*13.1+4)*833-359-14*(t-314)
      const x=(i%3?1:-1)*dx+21*Math.cos(.71*t+i)
      const d=rand(i*501+13)
      oval(c,x,y,d*2.33,d*2.33,'#fffce095')
    }
  })
}

function control(c:C,side:number,power:number){
  const face=tint(c,-33,-10,17,4,'#304254','#708790','#1e2e38','#27313a','#11111a')
  const lamp=side<0?'#ffc453':'#73f5dc'
  const wood=tint(c,-21,0,22,0,'#160d16','#343344','#716670','#261b1d','#0c0711')
  c.save();c.scale(side,1)
  // Adjustable brackets attach both switches to the back of the seat.
  const brace='M210 256 L210 94 Q209 52 155 52 V-2'
  paint(c,brace,null,24,'#101725')
  paint(c,brace,null,16,face)
  paint(c,brace,null,5,'#899394')
  rect(c,183,132,55,88,13,wood,4,back)
  oval(c,209,156,13,12,brass(c,142,166),0,2,'#161018')
  rect(c,140,-64,42,134,19,face,4,back)
  rect(c,123+8*power,-25,29-8*power,54,3,brass(c,-29,29),4,back)
  const pad=118+8*power
  rect(c,pad-5,-59,28,118,12,wood,3.6,back)
  rect(c,pad-1,-54,2.5,106,1,lamp)
  oval(c,161,-2,17.2,22,'#09171a',0,2.5,'#aa936b')
  oval(c,161,-2,10,15,lamp)
  if(power>.01){
    c.globalCompositeOperation='screen'
    dissolve(c,power,()=>{
      halo(c,161,-3,93,74,side>0?'cyan':'gold')
      halo(c,130,-3,65,77,side>0?'cyan':'gold')
      oval(c,161,-2,8,13,'#fffee7')
    })
  }
  c.restore()
}

function player(c:C,t:number,a:Art,p:Camera,w:number,h:number){
  if(p.zoomIn>.844)return
  const {left,right}=controls(t)
  const theta=.073*(right-left)+.004*Math.sin(t*3)
  // The chair is nearer than the TV. A dolly increases its apparent
  // size sooner, taking it out through the lower edge of the frame.
  const z=p.zoom/(1-.98*ease(318.63,319.441,t))
  const center=p.centerX+(seatX-tx)*z,base=p.centerY+(seatY-ty)*z
  if(base-.494*head*z>h&&center-230*z>w)return
  c.save()
  c.translate(center,base)
  c.scale(z,z)
  c.translate(0,-194)
  // Switch posts behind the shoulders. The pads return in front.
  for(const sign of [-1,1])control(c,sign,sign<0?left:right)
  c.translate(0,194)
  const shift=2.43*Math.sin(t*3.03)
  c.save();c.translate(0,shift);c.scale(head,head)
  const pic=a.gamer
  // Pivot at the base of the neck. Only the head follows the switches,
  // so the torso stays in contact with the back of the chair.
  c.save()
  c.rotate(theta)
  c.beginPath();c.rect(-.226,-.642,.452,.002+.642);c.clip()
  c.drawImage(pic,-.5,-.598,1,1)
  c.restore()
  c.save()
  const torso=new Path2D('M-.52 .42V-.564H-.199L-.177 .014L-.118 -.013Q-.017 .035 .123 -.013L.199 .019V-.564H.52V.42Z')
  c.clip(torso)
  c.drawImage(pic,-.5,-.598,1,1)
  c.restore()
  c.restore()
  const leather=tint(c,-295,33,297,134,'#110e18','#53352f','#844838','#69342a','#512b22','#25171b')
  const steel=tint(c,-348,12,370,76,'#141c2c','#596275','#0e1b28','#383540')
  rect(c,-351,92,702,1170,76,steel,7,'#100f17')
  rect(c,-312,75,624,1190,63,leather,7,'#201220')
  rect(c,-301,87,602,1134,52,null,3.42,'#d78c57')
  rect(c,-295,94,590,1136,49,null,1.68,'#ffdd8d')
  c.restore()
}

function score(c:C,t:number){
  const {scan,left:power,right,locked}=controls(t)
  // Keep the hole number and the two input choices visible on the course.
  c.save();c.translate(-298,-155)
  rect(c,0,0,146,54,13,'#132838ed',3,'#fce6a8')
  line(c,[21,38],[21,12],3,'#fff3d5')
  pen(c,[[21,13],[42,19],[21,25]],'#ff745a')
  text(c,'Hole 1',46,36,27,'#fff8df','900 Gotham')
  const options=['Aim','Select']
  for(let i=0;i<2;i++){
    const selected=i===Number(t>=foley.select-.105)
    const glow=i?right:power
    const ink=i?'#92ede0':'#ffe194'
    const y=136+i*56
    rect(c,0,y,172,48,12,selected?'#0e2634fa':'#072334ad',selected?4:2,selected?ink:'#bfceb8')
    halo(c,24,y+24,16+34*glow,16+34*glow,i?'cyan':'gold')
    oval(c,24,y+24,10,10,ink)
    text(c,options[i],45,y+35,32,ink,'700 Gotham')
  }
  // A cursor advances left to right each time the first switch is hit.
  c.translate(0,266)
  rect(c,0,0,172,39,11,'#0e2634dc',2,'#d2dec0')
  for(let n=0;n<5;n++){
    const u=pulse(scan,n,.316)
    oval(c,20+33*n,20,7+4*u,7+4*u,u>.34?locked>.5?'#92ebe1':'#ffe194':'#aebcc1')
  }
  c.restore()
}

// Under a rounded clip every picture costs Safari twenty times as much. Cut
// the finished course out once, and not at all when its corners are past the frame.
export function uncut(w:number,h:number,x0:number,y0:number,x1:number,y1:number,r:number){
  return [[-x0,-y0],[x1-w,-y0],[-x0,y1-h],[x1-w,y1-h]].every(([x,y])=>
    x>=1&&y>=1&&(x>=r||y>=r||Math.hypot(r-x,r-y)<=r-1))
}
export function den(c:C,w:number,h:number,t:number,a:Art){
  const p=theatre(w,h,t)
  const {centerX,centerY,zoom,aimX,aimY,ratio,x0,y0}=p
  const edgeX=Math.max(0,x0),edgeY=Math.max(0,y0)
  const endX=Math.min(w,centerX-x0+centerX),endY=Math.min(h,centerY-y0+centerY)
  if(p.zoomIn<1){
    c.save()
    c.translate(centerX,centerY);c.scale(zoom,zoom)
    screen(c,p,t,a)
    c.restore()
  }
  const picture=(c:C)=>{
    c.translate(aimX,aimY)
    c.scale(ratio,ratio)
    course(c,t,a,(edgeX-aimX)/ratio,(edgeY-aimY)/ratio,(endX-edgeX)/ratio,(endY-edgeY)/ratio)
  }
  c.save()
  if(uncut(w,h,x0,y0,x0+box*zoom,y0-2*top*zoom,8*zoom)){sheets.tube=undefined;picture(c)}
  else{
    const s=sheets.tube=layer(sheets.tube,c)
    picture(s);s.restore()
    c.beginPath()
    c.roundRect(x0,y0,box*zoom,-2*top*zoom,8*zoom);c.clip()
    c.setTransform(1,0,0,1,0,0);c.drawImage(s.canvas,0,0)
  }
  c.restore()
  if(p.zoomIn<1){
    c.save();c.translate(centerX,centerY);c.scale(zoom,zoom)
    dissolve(c,1-ease(318.62,319.067,t),()=>{
      score(c,t)
      c.save()
      const boundary=new Path2D();boundary.roundRect(left,top,box,-top*2,7)
      c.clip(boundary);c.globalCompositeOperation='screen'
      pen(c,[[100,-185],[284,-185],[34,185],[-150,185]],
        tint(c,0,-185,40,126,'#fffddd32','#fff9e008'))
      c.restore()
    })
    c.restore()
    player(c,t,a,p,w,h)
  }
}
