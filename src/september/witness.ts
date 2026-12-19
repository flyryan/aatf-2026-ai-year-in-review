import {type C,windowed,oval,paint,pulse,spot,tint,ease,mix} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {travel} from './camera.ts'

const head=new Path2D('M235 112H537V327H462L430 342Q410 338 387 335Q356 333 331 339L319 331H235Z')
const scarf=new Path2D('M427 342L442 338Q461 324 486 332L522 330L508 415H469L431 376Z')
const body=new Path2D('M142 378H281L303 343L328 336L328 342Q361 332 413 341L426 336L441 350L436 364L451 387L474 406L502 469L495 546L452 577L461 616L516 669L518 768H140Z')
export const tail=new Path2D('M515 237H808V695H521L477 654Q431 633 429 585L438 571Q445 577 448 571Q454 574 471 570Q489 564 501 527L514 490Z')
const eye=new Path2D('M317 245Q316 228 336 209Q342 204 343 223Q343 239 333.5 249Z')

// Coordinates in the full 820-unit pose. The hand rests at (198,469).
// Hips, planted feet and wrist stay on the same plane as the rail.
export function witness(c:C,t:number,im:HTMLImageElement,light:number){
  const lift=travel(t,[[30,0],[33.1,.05],[34.6,.24],[35.52,.69],[36.81,1.05],[37.8,.97],[39.6,1.09],[41.01,.98],[43.8,.65],[45.02,.44],[46.2,.7]])
  const wind=windowed(t,32.36,36.5,44.8,46.33)
  const follow=travel(t,[[29,-.21],[33.58,-.26],[34.55,-.22],[35.7,-.012],[37.45,.10],[39.11,.062],[40.15,.13],[41.45,.069],[43.8,-.1],[45.71,-.18],[46.24,-.05]])
  const breath=2.1*Math.sin(2.81*t)+.44*Math.sin(5.48*t)
  const blink=windowed(t,33.54,33.61,33.643,33.751)+windowed(t,38.53,38.6,38.629,38.755)+windowed(t,44.84,44.91,44.93,45.091)
  const image=source(im)
  function cut(mask:Path2D){
    c.save();c.clip(mask);c.drawImage(image,0,0,820,820);c.restore()
  }
  c.save()
  spot(c,405,737,201,31,'#05101ddd','#06131cca','#10222600')
  spot(c,337,743,78,10,'#080f15e3','#03081433','#03081400')
  spot(c,461,727,70,12,'#06121bbb','#03081400')
  // Fill the root behind the tail and the base of the neck under the scarf.
  oval(c,465,603,46,36,'#252633',-.08)
  paint(c,'M333 305Q365 317 428 307L433 366L339 370Q328 346 333 305Z',tint(c,333,341,408,326,'#7b665a','#252129','#302b30'),2)
  c.save()
  c.translate(380+mix(-9,4,lift),342+breath-1.7*lift)
  c.rotate(follow+.007*Math.sin(3.98*t));c.translate(-380,-341)
  cut(head)
  c.save()
  c.clip(eye)
  paint(c,eye,tint(c,329,209,337,246,'#918881','#fff9e4','#fff4e3'))
  const gaze=4.7*(1-lift)
  const x=325+.65*Math.sin(1.7*t)+gaze*.44,y=228+gaze
  oval(c,x,y,6.65,16.43,tint(c,x,218,x,244,'#0d0b16','#160f12','#783914'),.53,1.13,'#191016')
  oval(c,x+.8,y-.25,4.28,9.73,'#110e13',.52)
  oval(c,x+5.27,y-6.61,2,2.94,'#fffef5',.41)
  oval(c,x+2.44,y+.6,.74,.84,'#fff4cd')
  c.globalAlpha*=light
  oval(c,x-2.8,y+4.5,1.27,1.25,'#ffe69c')
  c.restore()
  if(blink>.003){
    c.save()
    const b=239-35*(1-blink)
    const lid='M310 202H350V'+b+'Q331 '+(b+24)+' 310 '+(b+1)+'Z'
    c.clip(new Path2D('M310 243Q311 216 336 203L347 205L352 255L314 249Z'))
    paint(c,lid,tint(c,319,205,344,247,'#c38c59','#f9e9cc'),2.1,'#26191b')
    if(blink>.9)paint(c,'M313 240Q329 252 344 239',null,3,'#201719')
    c.restore()
  }
  c.restore()
  c.save()
  c.translate(421,355);c.rotate(-.104*wind+(.025+.051*wind)*Math.sin(t*4.92)+wind*.034*Math.sin(t*8.6))
  c.translate(-421,-355);cut(scarf);c.restore()
  cut(body)
  c.save()
  c.translate(462,605)
  c.rotate(-.068*wind+.042*Math.sin(t*1.87)+.056*pulse(t,35.6,.59)+.032*Math.sin(t*4.3)*wind)
  c.translate(-462,-605);cut(tail);c.restore()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.12+.64*light
  spot(c,235,241,298,297,'#ffbf4a73','#f7ae342e','#f99f2900')
  spot(c,232,471,205,153,'#ffc97665','#ff9a2500')
  c.restore()
}
