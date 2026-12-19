import {type C,ease,keys,paint,spot,tint,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {profileEye} from './greeting.ts'
import {portrait} from './stage.ts'

const head=new Path2D('M60 4H320V180L277 196L268 206Q255 208 247 212Q213 210 171 232L169 222L163 219L151 219H70Z')
const coat=new Path2D('M83 233L153 233L169 232Q215 210 249 213Q267 201 280 212L282 227L276 236L294 266L356 388H74Z')
const ribbons=new Path2D('M273 214Q286 181 315 181H370V281H296L268 234Z')

// The patient’s last line opens directly onto the Thames. The scarf
// follows the draught and the chin follows the eyes on the glider's bank.
export function lookout(c:C,w:number,h:number,t:number,image:HTMLImageElement,low:boolean){
  const size=Math.min(w*(portrait(w,h)?.763:.355),h*.615)
  const art=source(image)
  function cut(mask:Path2D){
    c.save();c.clip(mask);c.drawImage(art,0,0,384,384);c.restore()
  }
  const q=low?91.94:t
  const angle=keys(q,[[89,.018],[90.19,.044],[90.99,.222],[91.31,.213],[92,.073]])
    +.14*(1-ease(.44,1.24,w/h))
  const glance=keys(q,[[89,-.43],[90.15,.09],[90.66,1.56],[91.23,1.28],[91.99,.39]])
  const blink=low?0:windowed(t,90.17,90.25,90.294,90.39)
  const lean=ease(90.43,91.91,q)
  c.save()
  c.translate(w-size*.811,h-size*.986)
  c.scale(size/384,size/384)
  c.translate(233,388);c.rotate(-.028*lean);c.translate(-233,-388)

  c.save()
  c.translate(268,223);c.rotate(.073*Math.sin(q*7.1)+.028*Math.sin(q*12.93))
  c.translate(-268,-223);cut(ribbons)
  c.restore()

  // The fold behind the neck belongs to the collar, not the moving head.
  paint(c,'M150 241Q157 230 170 226L184 236L162 249Z','#852a20',1.6,'#211416')
  // The neck continues behind the collar as he raises his head.
  paint(c,'M166 198L256 181L273 225L182 248Q166 235 166 217Z',
    tint(c,169,219,204,218,'#a99083','#342b28','#282124'),1.6,'#1c1417')
  c.save()
  c.translate(207-3*lean,217+1.57*Math.sin(q*3.47))
  c.rotate(angle);c.translate(-207,-217)
  cut(head)
  profileEye(c,blink,glance)
  c.restore()
  cut(coat)

  c.globalCompositeOperation='screen'
  spot(c,90,133,129,182,'#ffaf5945','#ffc46f16','#ffae4f00')
  c.restore()
}
