import {type C,ease,keys,oval,paint,pulse,spot,tint} from '../overture/paint.ts'
import {photograph} from './windmill.ts'
import {emptied} from '../overture/kept.ts'

let postcard:HTMLCanvasElement|undefined
emptied(()=>{postcard=undefined})
export function preparePhoto(im:HTMLImageElement,stock:HTMLImageElement){
  if(postcard)return postcard
  const cv=document.createElement('canvas')
  cv.width=1856;cv.height=1044
  const c=cv.getContext('2d',{willReadFrequently:true})!
  c.scale(1.856,1.856);photograph(c,im,stock)
  return postcard=cv
}
function folder(c:C,t:number){
  c.save()
  const over=ease(3.91,4.23,t)
  c.translate(333,125);c.scale(1-.064*pulse(t,4.25,.081),1-.043*pulse(t,4.25,.081))
  if(over>.01){
    c.save();c.globalAlpha*=over
    paint(c,'M-62 -52H62V53H-62Z','#fffaef44',2,'#fff9ed73');c.restore()
  }
  paint(c,'M-52 30V-35Q-52 -41 -45 -41H-18L-9 -33H45Q50 -33 50 -26V30Z','#1d81c8',2.2,'#25476d')
  paint(c,'M-44 -24H45V26H-44Z','#fbf6e0',2,'#bbdaeb')
  paint(c,'M-52 28L-54 -16Q-54 -22 -46 -22H47Q53 -22 53 -14L51 30Q51 36 45 36H-44Q-52 36 -52 28Z',
    tint(c,0,-25,0,36,'#c5f6ff','#6bcefc','#499de5'),2,'#2477a7')
  c.restore()
}
function album(c:C,t:number,im:HTMLCanvasElement){
  const k=ease(4.26,4.55,t)
  if(k<=0)return
  c.save();c.globalAlpha*=k
  c.translate(333,125);c.scale(.13+.87*k,.13+.87*k);c.translate(-333,-125)
  paint(c,'M43 51Q43 36 59 36H417Q435 36 435 54V241Q435 251 419 251H56Q43 251 43 238Z','#26213560')
  paint(c,'M44 44Q44 34 56 34H424Q434 34 434 44V233Q434 244 424 244H54Q44 244 44 234Z','#fff9ea',1.41,'#353237')
  paint(c,'M45 48Q45 35 56 35H423Q433 35 433 46V80H45Z','#e1d8c9',.8,'#b9afa6')
  for(const [i,col] of ['#cf4828','#f3a737','#5a995f'].entries())oval(c,67+i*18,57,6.3,6.3,col)
  // A small, original contact sheet. First the sea, then the mill
  // from January and the red planet from the end of that chapter.
  c.save()
  c.beginPath();c.rect(63,118,106,76);c.clip()
  c.drawImage(im,0,im.height*.4,im.width*.4,im.height*.6,63,118,106,76)
  c.restore()
  if(t>5.97)paint(c,'M174 110H304V202H174Z','#76c5fc',2,'#186da7')
  c.drawImage(im,183,118,112,76)
  paint(c,'M310 118H414V194H310Z',tint(c,310,118,310,194,'#6b3542','#f6af60'))
  oval(c,387,147,13,13,'#fff0b7')
  paint(c,'M310 158L325 155L342 160L360 146L370 155L390 162L414 157V194H310Z','#b54b2d')
  paint(c,'M310 180L341 167L383 183L414 171V194H310Z','#732f26')
  c.restore()
}
function cursor(c:C,t:number){
  const x=keys(t,[[3.19,121],[3.94,352],[4.22,344],[4.47,344],[5.18,290],[5.69,256]])
  const y=keys(t,[[3.19,239],[3.94,141],[4.22,130],[4.47,130],[5.18,187],[5.69,157]])
  const taps=[4.25,5.97,6.11]
  const scale=1-.22*Math.max(...taps.map(at=>pulse(t,at,.043)))
  c.save();c.translate(x,y);c.scale(scale,scale)
  for(const at of taps)if(t>=at&&t<at+.33){
    const u=(t-at)/.33
    oval(c,0,0,28*u+6,28*u+6,'#ffe68021',0,4.7*(1-u),'#ffbd56')
  }
  paint(c,'M0 0V48L12 37L21 56L31 51L21 32H37Z','#14222e',3.2,'#fffbe5')
  c.restore()
}
// The photograph fills the glass at the end of the dolly. Reuse this
// exact mapping for the first frame of the mechanical reveal.
export function inDisplay(c:C,straight:number){
  // Square up with the glass as the monitor fills the frame. Keep the
  // centre of the photograph (243, 152) fixed while removing its skew.
  c.transform(.248,.0015*(1-straight),.013*(1-straight),.25,
    439.1+.013*152*straight,231.56+.0015*243*straight)
}
export function photoPlane(c:C){
  c.translate(-8,-4);c.scale(.502,312/562.5)
}
const inside='M439.73 231.29L558.3 233.16L562.54 305L443.26 309Z'
export function desktop(c:C,t:number,photo:HTMLImageElement,stock:HTMLImageElement){
  const im=preparePhoto(photo,stock)
  const k=ease(6.14,6.62,t)
  c.save();c.clip(new Path2D(inside))
  inDisplay(c,ease(7.57,8.95,t))
  c.fillStyle=tint(c,125,14,312,320,'#143c53','#477999','#ffc874')
  c.fillRect(-8,-6,504,335)
  paint(c,'M-2 162Q103 149 212 198T492 172L494 319H-4Z',tint(c,132,170,427,304,'#43a599','#195671'))
  paint(c,'M-12 265Q182 287 300 231T506 220L501 320H-13Z',tint(c,244,274,41,249,'#215477','#123048'))
  if(k<1){
    folder(c,t)
    album(c,t,im)
    if(t<6.2)cursor(c,t)
  }
  if(k>0){
    const a=183-191*k,b=118-122*k,d=112+390*k,e=76+236*k
    c.save()
    if(k===1)photoPlane(c)
    else{c.translate(a,b);c.scale(d/1000,e/562.5)}
    photograph(c,photo,stock)
    c.restore()
  }
  c.globalAlpha*=1-ease(6.25,7.2,t)
  paint(c,'M-8 0H392L217 325H-9Z','#ffedb309')
  if(t>2.45&&t<3.18){
    c.globalAlpha*=pulse(t,2.85,.16)*.54
    spot(c,241,149,302,193,'#ffea94','#f8da7100')
  }
  c.restore()
}
