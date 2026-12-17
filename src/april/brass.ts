import {type C,tint,spot,paint,oval} from '../overture/paint.ts'
import {keyPose,touchFlash} from './glassMotion.ts'

// One casting from the neck of the bow through the teeth. The right
// facets of the bit recede in the same direction as the end of the shaft.
function shank(c:C,edge:string){
  const shape=new Path2D('M16 -6.36H141C144.8 -6.36 144.8 6.36 141 6.36H138Q136.6 6.36 136.6 8V19.8L134.3 22H126.1V14.4H122.8V21.8L120.5 24H111V8.5Q111 6.36 109 6.36H16Z')
  const metal=tint(c,0,-6.36,0,6.36,'#a35e2c','#ffe5a8','#e7ad56','#b57032','#6a361c')
  c.save();c.clip(shape)
  c.fillStyle=metal;c.fillRect(15,-7,131,32)
  // The bit grows out of the underside of the barrel. No second dark
  // outline between these faces and no offset cylinder behind the cap.
  paint(c,'M111 5H136.6V25H111Z',tint(c,110,19,136,12,'#bd7632','#ffdc91','#e7a650','#a5612b'))
  paint(c,'M111 4.5H137V9.8H111Z',tint(c,0,4.5,0,9.8,'#995124','#60301ac5','#8a481700'))
  paint(c,'M120.5 24V12.8H128V20.6L126.1 22V14.4H122.8V21.8Z M134.3 22V7.6L136.6 5.9V19.8Z',
    '#81411f',.76,'#542816')
  paint(c,'M112.3 8.6V22.6H118.5 M127.75 15.1V20.4H132',null,.85,'#ffedb6')
  // The cross section is centred at y=0 all the way to the polished end.
  oval(c,141,0,2.88,6.36,tint(c,139,-6,143,5,'#fff1b8','#d59340','#8f461e'),0,1.03,'#613116')
  paint(c,'M139.15 -2.68Q140.4 -6.42 141.68 -4.9',null,.91,'#fff3c6')
  paint(c,'M34 -3.34H139.4',null,1.16,'#fff0c9')
  c.restore()
  paint(c,shape,null,1.5,edge)

  // The collar wraps around the shaft. Draw only the visible arc on
  // the near side so the rod runs straight through the centre of it.
  paint(c,'M103 -8.36C98.85 -8.36 98.85 8.36 103 8.36H109.25C105.05 8.36 105.05 -8.36 109.25 -8.36Z',
    tint(c,0,-8.36,0,8.36,'#98512d','#ffecbc','#e8a744','#9f5626','#623316'),1.14,edge)
  paint(c,'M109.25 -8.36Q110.83 -8.36 111.74 -6.36C107.5 -6.18 107.5 6.18 111.74 6.36Q110.83 8.36 109.25 8.36C105.05 8.36 105.05 -8.36 109.25 -8.36Z',
    tint(c,108,-8,108,8,'#ffdf97','#bb762f','#7f4122'),.95,'#522719')
  paint(c,'M101.72 -4.11H105.55 M108.11 -6.96Q106.92 -5.53 106.84 -1.11',null,1.02,'#fff2c1')
}

// The bow, shaft and bit stay on the desk even as the lens follows the flight.
export function key(c:C,t:number,star:HTMLCanvasElement){
  const {x,y,angle}=keyPose(t)
  const hit=touchFlash(t)
  c.save();c.translate(x,y);c.rotate(angle)
  spot(c,65,6,113,15,'#130811d1','#210d04bc','#170e0300')
  spot(c,0,4,42,23,'#240f06cd','#21100a00')
  c.scale(1,.715)
  const edge='#2b191a'
  shank(c,edge)
  const brass=tint(c,-17,-14,6,21,'#ae692d','#ffe398','#dc9441','#8b4f29','#f1bb66')
  const ring=new Path2D()
  ring.arc(0,0,25.5,0,Math.PI*2)
  ring.moveTo(18,0);ring.arc(0,0,18,0,Math.PI*2,true)
  c.save();c.translate(2,3);paint(c,ring,'#6a3c29',1.7,edge);c.restore()
  paint(c,ring,brass,1.6,edge)
  paint(c,'M-20 -9Q-15 -23 3 -23 M-6 20 Q3 23 11 18',null,1.5,'#fff1b5')
  for(const [x,r] of [[22,10],[29,12],[34,9]]){
    oval(c,x,0,3.36,r,brass,0,1.36,edge)
    oval(c,x-.69,-r*.45,1.47,2,'#ffedbb')
  }
  if(hit){
    // A single reflection on the shaft under the front feet.
    c.globalCompositeOperation='lighter'
    const k=17+hit*28
    c.globalAlpha*=.84*hit
    c.drawImage(star,99-k,-3-k,2*k,2*k)
  }
  c.restore()
}
