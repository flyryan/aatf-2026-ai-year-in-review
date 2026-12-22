import {type C,TAU,spot,oval,paint,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'

// The cold highlight always faces the window. Turning the body of the
// droplet must not turn off the reflection of the lamp.
export function bead(c:C,x:number,y:number,r:number,power=1,stretch=1,city?:HTMLCanvasElement){
  if(!(r>.016&&power>0))return
  c.save()
  c.translate(x,y);c.scale(r,r*stretch)
  c.globalCompositeOperation='screen'
  c.globalAlpha*=power
  spot(c,0,0,4.9,4.9,'#ffdb7bd6','#ff9b2172','#f4940610','#f0710100')
  c.globalCompositeOperation='source-over'
  const fill=c.createRadialGradient(-.3,-.36,.05,0,0,1)
  fill.addColorStop(0,'#fff8c9');fill.addColorStop(.2,'#fbcd6c')
  fill.addColorStop(.56,'#f69f26');fill.addColorStop(.86,'#fff69a');fill.addColorStop(1,'#ffd899')
  const outline=oval(c,0,0,1,1,fill,0,.045,'#fffbdc')
  c.clip(outline)
  if(city){
    const q=2/Math.min(city.width,city.height)
    c.drawImage(city,-q*city.width*.5,-q*city.height*.5,q*city.width,q*city.height)
  }
  oval(c,-.46,-.61,.36,.142,'#fffffc',-.62)
  oval(c,-.74,-.26,.074,.094,'#ffffee',.4)
  c.globalCompositeOperation='screen'
  spot(c,.41,.56,.83,.66,'#fff9b9ef','#ffd4527c','#ff9c2000')
  paint(c,'M.9 .045Q.835 .748 .102 .895 Q.646 .708 .9 .045','#fffce1e8')
  c.restore()
}
export function gliss(c:C,x:number,y:number,r:number,power:number,angle=0){
  if(power<.002)return
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.globalCompositeOperation='screen'
  c.globalAlpha*=Math.min(1,power)
  spot(c,0,0,1.46,1.46,'#fffced','#ffbf5376','#f6800c21','#f2821300')
  spot(c,0,0,2.9,.13,'#fffccaec','#ffc94762','#f7982100')
  paint(c,'M0 -1 Q.049 -.09 .69 0 Q.049 .08 0 1 Q-.049 .1 -.69 0 Q-.049 -.086 0 -1','#fffbda')
  oval(c,0,0,.08,.08,'#fffef6')
  c.restore()
}
export function scattering(c:C,x:number,y:number,age:number,width:number,count=15,seed=0){
  if(age<0||age>.8)return
  c.save()
  c.translate(x,y);c.scale(width,width)
  c.globalCompositeOperation='screen'
  c.fillStyle=tint(c,0,-1,0,1,'#fff4b7','#fef1c4','#f09939')
  for(let i=0;i<count;i++){
    const a=rand(i*8.15+seed)*TAU
    const u=age/(.26+.52*rand(i*7.34+412))
    if(u>=1)continue
    const r=.018+.023*rand(i*5.36+19),v=(.23+rand(i*4+426))*(2*u-.92*u*u)
    c.globalAlpha=(1-u)**1.45
    c.beginPath()
    c.ellipse(Math.sin(a)*v,Math.cos(a)*v-age*1.7+age*age*4.3,r*.82,r*(1+2.2*(1-u)),a,0,TAU)
    c.fill()
  }
  c.restore()
}
