import {type C,mix} from './paint.ts'

// A paper plane passes between the lamp and the desk. Only its shadow crosses
// the page: once over the title, and again just ahead of the flock in January.
export const flights=[{at:49.05,run:2.1,from:[-.2,.94],to:[1.16,.1]},{at:60.9,run:1.75,from:[-.2,.2],to:[1.18,.72]}] as const
export function passing(c:C,W:number,H:number,t:number){
  for(const {at,run,from,to} of flights){
    const u=(t-at)/run
    if(u<=0||u>=1)continue
    const x=W*mix(from[0],to[0],u),y=H*(mix(from[1],to[1],u)-.1*Math.sin(Math.PI*u))
    const dy=H*(to[1]-from[1]-.1*Math.PI*Math.cos(Math.PI*u)),dx=W*(to[0]-from[0])
    const k=Math.hypot(c.getTransform().a,c.getTransform().b),bank=1-.22*Math.sin(Math.PI*2*u)
    c.save()
    c.beginPath();c.rect(0,0,W,H);c.clip()
    c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.scale(1,bank)
    // Paint the soft shadow alone. The plane itself stays far off the canvas.
    const away=4000
    c.shadowColor='#4a240e75';c.shadowBlur=k*9;c.shadowOffsetX=away*k
    const m=c.getTransform(),far=away*k
    c.setTransform(m.a,m.b,m.c,m.d,m.e-far,m.f)
    c.fillStyle='#000'
    c.beginPath();c.moveTo(84,0);c.lineTo(-58,-37);c.lineTo(-37,-8);c.lineTo(-62,0);c.lineTo(-37,8);c.lineTo(-58,37);c.closePath();c.fill()
    c.restore()
  }
}
