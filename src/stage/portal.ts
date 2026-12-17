import * as T from 'three'
import { group, gold, ink, PI, cos, sin, type Designer } from './set.ts'
import { glow, image, ready, word, type Frame } from './frame.ts'
import { TAU, smooth, mix, fract, rand, sat } from './math.ts'

export const rainLevel=(f:Frame)=>f.index===10?(f.t>=14?1:(f.input.rain??smooth(6,10,f.t))):0
function portal(f:Frame){
 const autumn=f.index===10
 const t=f.t
 const open=autumn?1:smooth(2.8,5.2,t)
 const walk=autumn?smooth(.3,3.9,t):smooth(5,9,t)
 const zoom=1/(1-.927*walk)
 const frozen=!autumn&&t>12
 return {open,walk,zoom,autumn,frozen}
}
export const door:Designer=set=>{
 const {root}=set
 const dark=0x541934,red=0xbf2722
 for(const side of [-1,1]){
   set.box(root,.31,7.22,.46,dark,side*2.24,0,-.02)
   set.box(root,.23,7.2,.36,red,side*2.22,0,.21)
   set.box(root,.045,7.08,.04,0xff7950,side*2.105,0,.39,.016)
   for(const y of [-3.2,3.2,-1.7,1.7])set.puck(root,.042,.03,ink,side*2.25,y,.4,8)
 }
 set.box(root,4.8,.28,.48,red,0,3.53,.15)
 set.box(root,4.8,.13,.65,ink,0,-3.46,.15)
 set.box(root,4.8,.06,.06,gold,0,-3.39,.46)
 const hinge=group(root,-2.08,0,-.16)
 const leaf=group(hinge,2.08)
 set.box(leaf,4.2,6.84,.32,dark)
 set.box(leaf,4.1,6.77,.27,red,0,0,.08)
 for(const y of [-1.77,1.58]){
   set.box(leaf,3.55,2.74,.09,0x821b20,0,y,.221)
   set.box(leaf,3.33,2.5,.15,0xe83528,0,y,.231)
   set.box(leaf,3.15,2.3,.15,red,0,y,.25)
 }
 for(const y of [-2.35,0,2.35])set.puck(root,.105,.52,ink,-2.1,y,.074).rotation.x=PI/2
 set.puck(leaf,.25,.09,0x401e24,1.59,-.12,.22)
 set.puck(leaf,.195,.1,gold,1.59,-.12,.258)
 const knob=group(leaf,1.59,-.12,.36)
 set.puck(knob,.126,.27,gold)
 set.box(knob,.68,.125,.17,0xffcd54,-.235,0,.158,.059)
 set.box(leaf,2.12,.84,.095,0x681f1d,0,1.65,.34)
 set.plane(leaf,2.04,.76,set.label('01   /   2026','#171d33','#ffda80',440,168,'Ticker',.33),0,1.65,.396)
 for(const side of [-1,1])set.puck(leaf,.034,.02,0x895225,side*.932,1.64,.41,8)
 const shine=new T.PointLight(0xffd676,0,14)
 shine.position.set(.7,1.2,-1.1);root.add(shine)
 return f=>{
   const {open,walk,zoom,autumn}=portal(f)
   root.visible=walk<.996&&(!autumn||f.t<14)
   root.position.z=12-12/zoom
   hinge.rotation.y=open*1.87
   knob.rotation.z=.55*smooth(2.33,2.84,f.t)*(1-smooth(3,4.1,f.t))
   shine.intensity=open*10
 }
}

// Reproject the lab around the hinge as the camera pushes through the doorway.
export function landscape(f:Frame,three:boolean){
 const {world:c,w,h,cx,cy,size:s,t,mobile,input}=f
 const {open,walk,zoom,autumn,frozen}=portal(f)
 if(autumn&&t>=14){coffee(f);return}
 const rain=rainLevel(f),wind=frozen?12:t
 const aw=2.11*s*zoom/8,ah=3.43*s*zoom/8
 const x=cx+(mobile?0:-.012*w)+input.x*9*walk
 const y=cy-(mobile?.118:.135)*s+input.y*5
 const hubX=mobile?464:544,hubY=mobile?458:151
 const bh=mobile?1152:486
 const frameHeight=mobile?h*.63:h
 const required=Math.max((x+1)/hubX,(w-x+1)/(864-hubX),(y+1)/hubY,(frameHeight-y+1)/(bh-hubY))
 const u=Math.max(mobile?s/638:Math.max(w/842,h/446),required)*(.74+.31*walk)
 const left=x-hubX*u,top=y-hubY*u
 c.save();c.fillStyle='#0e1729';c.fillRect(0,0,w,h)
 if(walk<.997){
   const lab=image('lab')
   const sc=Math.max(w/864,h/486)*zoom
   if(ready(lab))c.drawImage(lab,cx-(cx+(864*sc/zoom-w)*.57)*zoom,cy-(cy+(486*sc/zoom-h)*.5)*zoom,864*sc,486*sc)
   c.fillStyle='#0410276a';c.fillRect(0,0,w,h)
   glow(c,cx,cy,s*.78*zoom,'rgba(255,193,86,'+(.06+open*.55)+')')
   c.beginPath();c.rect(cx-aw,cy-ah,2*aw,ah*2);c.clip()
 }
 const sky=image(mobile?'spires':'clearsky')
 c.save();c.translate(left,top);c.scale(u,u)
 c.fillStyle='#102435';c.fillRect(-1600,-800,4000,2400)
 if(ready(sky))c.drawImage(sky,0,0,864,bh)
 c.translate(hubX,hubY)
 if(mobile)c.scale(1.7,1.7)
 c.translate(-544,-151)
 for(let i=0;i<66;i++){
    const p=fract(rand(i)+wind*(.023+.05*rand(i+42)))
    const r=rand(i+257)
    c.fillStyle=i%5===0?'#e29443':'#fff5b2'
    c.globalAlpha=(1-rain)*.83*sin(PI*p)
    c.beginPath();c.ellipse(804*p,60+425*r+sin(wind*1.22+i)*21,1+3*r,.8+r,i+wind*1.7,0,TAU);c.fill()
 }
 c.globalAlpha=1;c.lineWidth=.9
 for(let i=0;i<25;i++){
   const p=fract(rand(i+21)+wind*.68)
   c.globalAlpha=sin(PI*p)*.52
   c.strokeStyle='#d7ffff';c.beginPath();const a=(mobile?593:601)+rand(i)*18
   const base=mobile?282:276
   c.moveTo(a+8*p,base+96*p);c.lineTo(a+8*p+.2,base+13+96*p);c.stroke()
 }
 c.globalAlpha=1
 c.save();c.translate(544,151)
 c.rotate(.15+wind*.42+(autumn?2:.0)+rain*.73)
 for(let i=0;i<4;i++){
   c.rotate(PI/2)
   c.fillStyle='#ffefbd';c.fillRect(1,-75,14,56)
   c.strokeStyle='#5d3225';c.lineWidth=1.2;c.strokeRect(1,-75,14,56)
   c.fillStyle='#87322a';c.fillRect(-2,-82,4,82)
   c.fillStyle='#b26c45'
   for(let j=0;j<6;j++)c.fillRect(1,-74+j*10,14,1.25)
   c.fillRect(9,-75,.9,56)
 }
 c.fillStyle='#531c19';c.beginPath();c.arc(0,0,7,0,TAU);c.fill()
 c.fillStyle='#ffb442';c.beginPath();c.arc(-1,-1,3,0,TAU);c.fill()
 c.restore();c.restore()
 if(rain>0){
    c.globalAlpha=rain
    c.globalCompositeOperation='multiply';c.fillStyle='#4276ac';c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-over';c.fillStyle='#497e9e40';c.fillRect(0,0,w,h)
    glow(c,x,y,s*.29,'#ffe79070')
    rainfall(c,t,w,h,s,rain,460)
 }
 if(!three&&open<1){
    c.globalAlpha=1;c.fillStyle='#de3a34';c.fillRect(cx-aw,cy-ah,aw*2*(1-open),ah*2)
    word(c,'01',cx,cy,s*.14,'#fffac5')
 }
 c.restore()
 if(!autumn&&f.local>=7.6)timer(f)
}

function rainfall(c:CanvasRenderingContext2D,t:number,w:number,h:number,s:number,level:number,count:number){
 c.save()
 c.strokeStyle='#e6f8ff'
 for(let i=0;i<count*level;i++){
   const z=rand(i+73),speed=(.48+z*z)*t
   const x=fract(rand(i+21)-speed*.12)*w,y=fract(rand(i)+speed)*(h+s*.115)
   const length=(.012+z*z*.051)*s
   c.globalAlpha=(.13+.32*z)*level;c.lineWidth=.59+z*s*.0016
   c.beginPath();c.moveTo(x,y);c.lineTo(x+length*.18*w/h,y-length);c.stroke()
 }
 c.restore()
}

function timer(f:Frame){
 const {ctx:c,size:s,cx,cy,t,mobile}=f
 const p=smooth(8,12,t)
 const r=s*.094
 c.save();c.translate(cx+s*(mobile?.29:.33),cy+s*(mobile?.23:.18))
 c.fillStyle='#122138'
 c.globalAlpha=smooth(7.6,8.3,t)
 c.beginPath();c.arc(0,0,r+6,0,TAU);c.fill()
 c.strokeStyle=p===1?'#ffdb54':'white'
 c.lineWidth=4
 c.beginPath();c.arc(0,0,r,-PI/2,TAU*p-PI/2);c.stroke()
 word(c,Math.round(p*60)+'s',0,r*.24,r*.67,'#fff','Ticker')
 c.restore()
}

// A small lens refracts the actual rendered scene under each bead. The coffee
// and the window hit are separate impacts, both anchored in the drawing.
function lens(f:Frame,x:number,y:number,r:number,stretch:number,pull=0){
 const {world,ctx:c,w,h}=f
 const rw=r, rh=r*stretch
 const width=world.canvas.width,height=world.canvas.height
 c.save();c.translate(x,y);c.scale(rw,rh)
 c.beginPath();c.moveTo(0,-1-pull)
 c.bezierCurveTo(.38,-1,.98,-.56,1,.12)
 c.bezierCurveTo(1,.7,.54,1,0,1)
 c.bezierCurveTo(-.68,1,-1,.62,-1,.09)
 c.bezierCurveTo(-.91,-.42,-.36,-1,0,-1-pull);c.closePath()
 c.shadowColor='#041437a1';c.shadowOffsetY=.2*rh;c.shadowBlur=r*.23
 c.fillStyle='#a5dce095';c.fill();c.shadowColor='transparent'
 c.save();c.clip()
 c.scale(-1,-1)
 c.drawImage(world.canvas,(x-2*r)/w*width,(y-2*r*stretch)/h*height,4*r/w*width,4*r*stretch/h*height,-1.15,-1.15,2.3,2.6+pull)
 c.restore()
 const shade=c.createRadialGradient(-.08,.09,.32,0,0,1.12)
 shade.addColorStop(0,'#c7f7ff15');shade.addColorStop(.69,'#11234080');shade.addColorStop(.91,'#ccffffbe');shade.addColorStop(1,'white')
 c.fillStyle=shade;c.fill()
 c.strokeStyle='#d9fcffb3';c.lineWidth=.032;c.stroke()
 c.fillStyle='white'
 c.beginPath();c.ellipse(-.39,-.52,.22,.08,-.84,0,TAU);c.fill()
 c.beginPath();c.arc(-.56,-.18,.065,0,TAU);c.fill()
 c.strokeStyle='#fff8df';c.lineWidth=.06;c.beginPath();c.arc(0,.06,.74,.72,1.78);c.stroke()
 c.restore()
}
function coffee(f:Frame){
 const {world:c,ctx:glass,w,h,t,cx,cy,mobile,size:s}=f
 const im=image('coffee')
 const d=t-16.3
 const scale=(mobile?Math.max(w/478,s/387):Math.max(h/486,w/828))*(1+.106*smooth(14,16.3,t))
 const top=(mobile?cy-s*.06:h*.55)-284*scale
 const left=(mobile?cx-s*.04:Math.max(w*.727,w-233*scale))-625*scale
 if(ready(im))c.drawImage(im,left,top,864*scale,486*scale)
 c.save();c.translate(left,top);c.scale(scale,scale)
 c.save();c.beginPath();c.rect(538,0,235,264);c.clip()
 rainfall(c,t+8,820,425,460,.9,315)
 c.restore()
 if(d<0){
   const fall=sat((d+2.3)/2.3)
   const x=625+52*(1-fall)**2,y=15+252*fall*fall
   const r=8+7*fall
   lens(f,left+x*scale,top+y*scale,r*scale,1.06+.13*fall,.83*fall)
   glow(c,x-4,y-5,34,'#ffffc782')
 }else{
   c.save()
   c.beginPath();c.ellipse(625,288,59,7,0,0,TAU);c.clip()
   for(let i=0;i<5;i++){
     const r=(d-.13*i)*66
     if(r<=0||r>72)continue
     c.globalAlpha=1-smooth(.08,1.5,d)
     c.beginPath();c.ellipse(625,288,r,r*.132,0,0,TAU)
     c.lineWidth=1.23;c.strokeStyle='#ffc881';c.stroke()
   }
   c.restore()
   const arc=Math.max(0,sin(PI*sat(d/.74)))
   if(arc>0){
     c.fillStyle='#b77039';c.beginPath();c.moveTo(605,288)
     c.bezierCurveTo(626,290,620,289-58*arc,625,289-58*arc)
     c.bezierCurveTo(632,289-58*arc,622,290,644,288)
     c.fill()
     for(let i=0;i<18;i++){
       const fall=288-(60+rand(i)*160)*d+196*d*d
       if(fall>287)continue
       c.fillStyle=i%2===0?'#ffcf81':'#dca35f'
       c.beginPath();c.arc(625+cos(i*2.4)*d*68,fall,1+rand(i)*2.9,0,TAU);c.fill()
     }
   }
 }
 c.restore()
 const hit=d-1.3
 if(hit>=0&&f.motion){
    const roll=smooth(.62,2.65,hit)
    const x=cx+s*.183,y=cy-s*.206
    const r=s*(.08+.08*Math.exp(-7*hit)*sin(hit*13))*smooth(0,.05,hit)
    if(r>1){
      lens(f,x+6*roll,y+roll*s*.48,r,1+roll*.47,.23+roll)
      for(let i=0;i<12;i++){
        const a=TAU*i/12
        const p=1.2+rand(i+2)*1.9*smooth(0,.18,hit)
        lens(f,x+cos(a)*p*r,y+sin(a)*p*r+roll*rand(i)*s*.2,Math.max(.4,r*(.035+.163*rand(i))),1.15)
      }
      glass.save();glass.globalAlpha=.5*(1-smooth(.02,.2,hit));glass.lineWidth=2
      glass.strokeStyle='#c1faff';glass.beginPath();glass.arc(x,y,r*1.8,0,TAU);glass.stroke();glass.restore()
    }
 }
}
