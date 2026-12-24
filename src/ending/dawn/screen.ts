import {type C,TAU,oval,paint,sheet,tint,type} from '../../overture/paint.ts'
import {glass} from '../../may/winter.ts'
import type {Box} from './paint.ts'
import type {Edition} from './edition.ts'

// The two pictures of the old monitor (edition.ts chooses), flat; the shader bends
// them into the tube.
export const tubeBox:Box=[258,96,282,248]
const q=4,name='AI News Daily',day='January 1, 2027'
// The snow falls in this circle, behind the badge and the band with the name.
export const round=[399,221,79] as const,band=[194,252] as const,badge=[399,167,25] as const
const cream='#f6ecd8',ink='#20294a',night='#2b3a66'
// One colour out of each month of the film, January at the top.
export const months=['#b9592f','#dc9462','#8d5a78','#2f7f86','#58a59c','#e3a852','#2d5f80','#d9b45b','#8c3a34','#3f9474','#6d5c9f','#dfe5ea']
const start=()=>{
  const [x,y,w,h]=tubeBox,c=sheet(w*q,h*q)
  c.imageSmoothingQuality='high';c.scale(q,q);c.translate(-x,-y)
  return c
}
const centred=(c:C,text:string,y:number,size:number,color:string,font='900 Gotham')=>type(c,text,399,y,size,color,font,'center')

// The old station's picture for the time when nothing is on the air yet: grid,
// circle, steps from light to dark. Its ring is the year, one colour for each month,
// and in the circle is the view from the window beside it.
export function card(crest:HTMLImageElement,town:HTMLImageElement,upright:boolean){
  const c=start(),[x,y,r]=round
  c.fillStyle=tint(c,0,100,0,344,'#34457a',night,'#263359');c.fillRect(...tubeBox)
  c.strokeStyle='#f6ecd85c';c.lineWidth=.9;c.beginPath()
  for(let i=-7;i<=7;i++){c.moveTo(x+i*19,90);c.lineTo(x+i*19,350);c.moveTo(250,y+i*19);c.lineTo(545,y+i*19)}
  c.stroke()
  const steps=['#aab6da','#8c9ac8','#6f7fb3','#56669c','#42518a','#323f74']
  for(const side of [-1,1])steps.forEach((v,i)=>{c.fillStyle=v;c.fillRect(side<0?x-111.5:x+98.5,y-57+i*19,13,19)})
  c.beginPath();c.arc(x,y,r+12,0,TAU);c.fillStyle=cream;c.fill()
  months.forEach((v,i)=>{
    c.beginPath();c.arc(x,y,r+10.2,(i/12-.25)*TAU+.012,((i+1)/12-.25)*TAU-.012);c.arc(x,y,r+1.8,((i+1)/12-.25)*TAU-.013,(i/12-.25)*TAU+.013,true);c.closePath();c.fillStyle=v;c.fill()
  })
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip()
  c.drawImage(town,x-r,y-r,2*r,2*r);c.restore()
  oval(c,badge[0],badge[1]+.8,badge[2]+1.2,badge[2]+1.2,'#20294a40');c.drawImage(crest,badge[0]-badge[2],badge[1]-badge[2],badge[2]*2,badge[2]*2)
  // The band carries the name: large, as this is what one reads from afar. On an
  // upright phone the monitor is small, and the date needs more.
  c.fillStyle=cream;c.fillRect(250,band[0],300,band[1]-band[0])
  c.fillStyle='#b9592f';c.fillRect(250,band[0],300,1.6);c.fillRect(250,band[1]-1.6,300,1.6)
  centred(c,name,upright?223.6:224.8,31.5,ink);centred(c,day,upright?246:244.4,upright?21:16.4,'#4b5580','700 Gotham')
  return c.canvas
}
// Words into lines that fit; the last line takes what is left.
function lines(c:C,text:string,width:number,size:number,most:number){
  c.save();c.font='900 '+size+'px Gotham, Jet, sans-serif'
  const out=['']
  for(const word of text.split(' ')){
    const next=(out.at(-1)+' '+word).trim()
    if(c.measureText(next).width<=width||!out.at(-1))out[out.length-1]=next
    else out.push(word)
  }
  c.restore();return out.length<=most?out:undefined
}
// The first edition of the new year: badge, name and date, its picture and its headline.
export function paper(crest:HTMLImageElement,cover:HTMLImageElement,e:Extract<Edition,{shows:'edition'}>,upright:boolean){
  const c=start(),x=288,w=222
  c.fillStyle='#f4f1ea';c.fillRect(...tubeBox)
  c.drawImage(crest,x,133,34,34)
  type(c,name,x+41,upright?149.6:151,24,'#1f2127');type(c,e.date,x+41.5,166.2,upright?16.4:13.4,'#5b5d63','700 Gotham')
  c.fillStyle='#1f2127';c.fillRect(x,172.6,w,1.1)
  const W=cover.naturalWidth,H=cover.naturalHeight,h=Math.min(w*H/W,98),k=Math.max(w/W,h/H)
  c.drawImage(cover,(W-w/k)/2,(H-h/k)/2,w/k,h/k,x,178,w,h)
  for(const size of [17,15.5,14,12.8,11.6,10.6]){
    const all=lines(c,e.headline,w,size,Math.floor((316-178-h)/(size*1.14)))
    if(!all&&size>10.6)continue
    ;(all??[e.headline]).forEach((t,i)=>type(c,t,x,178+h+5+size*(.86+1.14*i),size,'#1f2127','900 Gotham','left',w))
    break
  }
  return c.canvas
}
// Red: the glass. The painting is the film's room, so it is the film's glass.
export function tube(){
  const [x,y,w,h]=tubeBox,c=sheet(w*3,h*3)
  c.fillStyle='#000';c.fillRect(0,0,w*3,h*3)
  c.scale(3,3);c.translate(-x,-y);paint(c,glass,'#fff',0)
  return c.canvas
}
