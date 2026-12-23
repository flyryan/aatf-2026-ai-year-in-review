import {source} from '../overture/plates.ts'
import {type C,TAU,oval,paint,spot,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import type {JuneArt} from './art.ts'

const ink='#191721'
export const bevel=['#593220','#be8951','#fce5a9','#bd8953','#714124','#33212a']
const metal=['#15202c','#38565b','#88a5a0','#26434b','#112733','#09151f']
export const tieSpacing=47,driverRadius=30.45
// Track coordinates start at the near wheel contact. The sleepers reach
// back to -40, just shy of the ledge carrying the signal's foot.
const farEdge=-43
export function signalMount(x:number,trackY:number,trackScale:number,scale:number){
  const foot=trackY+farEdge*trackScale
  return {x,y:foot-204*scale,scale,foot}
}

export function rail(c:C,left:number,right:number,travel:number,toy:boolean){
  const l=Math.floor((left-travel-75)/tieSpacing),r=Math.ceil((right-travel+71)/tieSpacing)
  c.save()
  if(!toy){
    c.fillStyle=tint(c,0,-42,0,80,'#273040','#312730','#1d202c','#191d29')
    c.fillRect(left,farEdge,right-left,57-farEdge)
  }
  // The contact patch of the near wheels is exactly y=0. The second
  // rail sits further from the lens and a little higher in the picture.
  for(let i=l;i<=r;i++){
    const x=i*tieSpacing+travel
    c.save();c.translate(x,0);c.transform(1,0,-.94,1,0,0)
    c.fillStyle=toy?'#37160777':'#130d149e';c.fillRect(-10,-34,31,62)
    c.fillStyle=toy?'#5f3d23':'#181620';c.fillRect(-10,-36,26,61)
    c.fillStyle=i%3===0?'#89583d':'#73513a'
    c.fillRect(-10,-40,26,60)
    c.fillStyle=toy?'#f9c27078':'#c899753b';c.fillRect(-9,-39,2.6,59)
    c.fillRect(-9,-39,24,2.4)
    for(let n=0;n<3;n++){
      c.fillStyle='#330f0b54';c.fillRect(-5+n*6,-38+12*rand(51*i+n),1.32,34+12*rand(38*i+2*n))
    }
    c.restore()
    for(const y of [-26,3])for(const dy of [-10,10]){
      const cx=x-(y+dy)+3
      oval(c,cx,y+dy,4,2.25,'#2a1a19')
      oval(c,cx,y+dy-1.4,2.82,1.62,'#dfb371')
    }
  }
  for(const y of [-29,0]){
    c.fillStyle=tint(c,0,y-2,0,y+8,'#fff2af','#b17c46','#352026','#6c4936','#27191b')
    c.fillRect(left,y-2,right-left,10)
    c.fillStyle='#fff4bf';c.fillRect(left,y-2,right-left,1.15)
    for(let i=l;i<=r;i++){
      const x=i*tieSpacing+travel
      if(i%9===0){c.fillStyle='#342124';c.fillRect(x+14-y,y-2,2,9)}
      c.fillStyle='#07162739';c.fillRect(x+4-y,y+3,12,4)
    }
  }
  c.restore()
}

function wheels(c:C,distance:number){
  const angle=(distance/driverRadius)%TAU
  const x=15.1*Math.cos(angle),y=15.1*Math.sin(angle)
  for(const hub of [189.9,250.9,312.10]){
    c.save();c.translate(hub,177.45)
    oval(c,0,0,23.45,24.2,'#231d1b',0,.87,'#987552')
    c.save();c.rotate(angle)
    for(let i=0;i<10;i++){
      c.rotate(TAU/10)
      paint(c,'M-2 -3L-1.55 -22Q-.25 -24 1.55 -22L2 -3Z','#8a6442',.8,'#231b17')
      paint(c,'M-.98 -21L-1.27 -5',null,.93,'#e4c58a')
    }
    paint(c,'M-20 -10A22.3 22.3 0 0 0 -20 10L-11 6V-6Z','#80634a',1.05,ink)
    c.restore()
    oval(c,0,0,7.6,7.6,tint(c,0,-7,0,7,...bevel),0,1.1,ink)
    oval(c,0,0,3.5,3.5,'#473a2e')
    c.restore()
  }
  // One coupling rod links the three crank pins. A second connects
  // the forward crank to a sliding piston of constant rod length.
  const py=177.45+y,px=312.1+x,end=px+Math.sqrt(62**2-y**2)
  c.lineCap='round'
  paint(c,'M'+end+' 177.45H404',null,6.7,'#181715')
  paint(c,'M'+end+' 176.9H404',null,3.4,'#cfb892')
  for(const d of ['M'+px+' '+py+' L'+end+' 177.45','M'+(189.9+x)+' '+py+'H'+px]){
    paint(c,d,null,6.9,'#241b1a')
    paint(c,d,null,4.5,'#ac875e')
    c.save();c.translate(0,-1.16);paint(c,d,null,1.52,'#fff1cb');c.restore()
  }
  for(const hub of [189.9,250.9,312.1]){
    oval(c,hub+x,py,5.13,5.18,'#bd9250',0,1.21,'#231716')
    oval(c,hub+x,py,2.56,2.68,'#523c31')
    oval(c,hub+x-1,py-1.2,1.2,1.17,'#fff9d6')
  }
}

export function engine(c:C,a:Pick<JuneArt,'engine'>,travel:number,red=0,badge='Fable 5'){
  locomotive(c,a,travel,badge)
  lamps(c,red)
}
export function locomotive(c:C,a:Pick<JuneArt,'engine'>,travel:number,badge:string){
  c.save()
  c.translate(-527.5,-208)
  c.drawImage(source(a.engine),0,0,555,555*3/7)
  wheels(c,travel)
  // A hand-set name stays with the enclosure.
  paint(c,'M170 87H322Q324 112 316 114H162Z',tint(c,0,86,0,113,'#0b2933','#21505b','#0c2c31'),1.17,'#a88352')
  type(c,badge,243,108.9,24.8,'#382b22','bold Georgia','center')
  type(c,badge,243,107.45,24.8,'#ffe4a1','bold Georgia','center')
  for(const x of [175,311])oval(c,x,100,2.05,2.05,'#ffdf9d')
  c.restore()
}
export function lamps(c:C,red=0){
  const beam=(1-.53*red)
  c.save();c.translate(-527.5,-208);c.globalCompositeOperation='screen'
  spot(c,494,95,54,62,'#ffdc7ab7','#ff910f37','#d6520200')
  c.save();c.globalAlpha*=beam
  c.beginPath();c.moveTo(494,87);c.lineTo(812,8);c.lineTo(820,208);c.lineTo(494,102);c.closePath()
  c.clip();spot(c,497,97,307,118,'#ffdd8280','#ffae4520','#fc941300')
  c.restore()
  spot(c,399,61,61,30,'#ffc65770','#f6871600')
  if(red>0){
    c.globalAlpha*=red
    spot(c,508,119,89,107,'#ff3c0dcb','#eb380345','#c4190000')
    paint(c,'M456 48Q494 61 507 112L497 104Q488 78 456 48','#ff714a94')
    spot(c,433,192,72,42,'#ff551854','#ff440000')
  }
  c.restore()
}

export const coupling=519
export function carriage(c:C,a:Pick<JuneArt,'coach'>,x:number){
  c.save();c.translate(x,0)
  c.fillStyle='#231919';c.fillRect(-28,-34,58,9)
  c.fillStyle='#a4845d';c.fillRect(-28,-34,58,2)
  c.drawImage(source(a.coach),-527,-180.5,555,555*3/7)
  c.globalCompositeOperation='screen'
  for(let j=0;j<8;j++){
    spot(c,-403+44*j,-71,31,27,'#ffc75966','#ffa11d00')
  }
  c.restore()
}

export function consist(c:C,a:JuneArt,travel:number,left:number,right:number,red=0){
  // left/right clip the train in coordinates relative to its front.
  const last=Math.min(10,Math.ceil(-left/coupling))
  if(left<0&&right> -502){
    spot(c,-229,-3,341,35,'#120f0be6','#200e0bc5','#30150500')
    engine(c,a,travel,red)
  }
  for(let j=1;j<=last;j++){
    const x=-j*coupling
    if(x<left||x-coupling>right)continue
    spot(c,x-219,-3,340,28,'#120c0ce0','#1f090800')
    carriage(c,a,x+12)
  }
}

export function signal(c:C,{x,y,scale:s}:ReturnType<typeof signalMount>,stop:number){
  c.save();c.translate(x,y);c.scale(s,s)
  const brass=tint(c,-13,0,14,0,...bevel)
  const base=tint(c,-20,0,23,0,...metal)
  spot(c,-1,205,62,13,'#111013ce','#19121a00')
  paint(c,'M-8 13V175L-16 195H16L8 175V13Z',brass,2,ink)
  paint(c,'M-14 156H14L16 187L31 196V204H-31V196L-16 187Z',base,2,ink)
  for(const at of [47,73,148,178,196]){
    const w=at===196?30:at===178?18:13
    c.fillStyle=brass;c.fillRect(-w,at,w*2,5.8)
    c.fillStyle=ink;c.fillRect(-w,at+5.8,w*2,1.3)
  }
  paint(c,'M-38 -29Q-37 -57 0 -58Q37 -57 38 -29L38 25Q35 44 0 44Q-35 44 -38 25Z',
    tint(c,-43,-16,32,35,...metal),2.73,ink)
  oval(c,0,-54,8,10,brass,0,1.8,ink)
  oval(c,0,0,34,34,tint(c,-23,-23,24,25,...bevel),0,1.8,ink)
  oval(c,0,0,27,27,'#0b1820',0,1.6,ink)
  const go=1-stop
  oval(c,0,0,24,24,tint(c,-14,-26,11,28,'#15232b',stop>.5?'#541512':'#0a423b','#1d222c'))
  for(let i=0;i<2;i++){
    const power=i?Math.max(0,stop*2-1):Math.max(0,go*2-1)
    if(!power)continue
    c.save()
    c.globalAlpha*=power
    const glow=i?'#ff2208':'#45ffd3'
    const color=i?'#e0270a':'#0b926b'
    oval(c,0,0,23.9,23.9,tint(c,0,-26,0,26,color,glow,color))
    c.globalCompositeOperation='screen'
    spot(c,0,0,105,105,glow+'e3',glow+'4a',glow+'08',glow+'00')
    spot(c,0,0,24,24,'#fffac6','#ffe69b94',glow+'00')
    c.restore()
  }
  for(let r=6;r<23;r+=4.5)oval(c,0,0,r,r,'#fff00000',0,.88,'#360a0a3d')
  oval(c,-10,-13,7.75,3.3,'#ffffeebd',-.54)
  paint(c,'M-39 -10Q-45 -33 -24 -42Q-3 -54 25 -44L40 -25L35 -12Q19 -47 -21 -30Z',base,1.72,ink)
  paint(c,'M-35 -16Q-32 -39 -1 -41',null,1.85,'#ffe9a1aa')
  c.restore()
}
