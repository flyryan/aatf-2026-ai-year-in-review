import {type C,oval,paint,tint} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {response} from './gesture.ts'
import {words} from './timing.ts'

// Profile looking upstage, towards the signer on the screen. The paw
// faces her as well, so only the fur on its back is visible to us.
const head=new Path2D('M77 4H321V170L272 203L267 209Q225 213 208 220L170 234L163 219L107 218L78 196Z')
const chest=new Path2D('M139 245L162 224L172 231Q208 214 252 211L271 205L277 215L271 231L294 265L344 387H175L191 290L143 287Z')
const scarf=new Path2D('M253 213L271 205L291 181H373V280L290 268L253 229Z')
const arm=new Path2D('M64 283Q85 260 104 263L135 296Q163 274 179 260Q231 216 237 288Q237 318 200 327L144 357L133 369H88Z')
const paw=new Path2D('M21 193H111L103 261Q88 286 62 279L30 270Z')

export function profileEye(c:C,lid:number,look:number){
  const mask='M133 140L137 121L143 109Q154 102 161 125L162 143L138 149Z'
  paint(c,mask,tint(c,146,108,150,145,'#e9d8b6','#faefd9','#f9ebcc'))
  const top=112+lid*29.6
  const lash=new Path2D()
  lash.moveTo(138,147.5)
  lash.bezierCurveTo(134+lid*3.5,134+11*lid,143,top,148,top)
  lash.bezierCurveTo(154,top,165-9*lid,129+12.3*lid,154,144.5)
  if(lid<.97){
    c.save()
    const p=new Path2D(lash)
    p.quadraticCurveTo(147,144.5,138,147.5)
    c.clip(p)
    paint(c,p,tint(c,144,116,150,144,'#a7a9ae','#fcfaf7','#fffefb'))
    const x=142.9+.6*look,y=129.8-4.57*look
    oval(c,x,y,5.6,13.7,tint(c,x,y-5,x,y+13,'#0e0908','#221110','#924719'),.235,1.21,'#170e0d')
    oval(c,x-.18,y-.84,4.31,10.15,'#08070b',.23)
    oval(c,x+2,y-5,1.73,2.67,'#fffefa',.24)
    oval(c,x+2.65,y+1.93,.78,.95,'#ffdda6')
    c.restore()
  }
  paint(c,lash,null,2.14,'#171116')
  if(lid<.57)paint(c,`M149 ${top+2}l-6 -3q8 -1 10 3`,'#171116')
  paint(c,'M135 149Q143 143 160 144Q149 144 135 149','#281b16')
}

export function greet(c:C,im:HTMLImageElement,t:number,low:boolean,angle:number,raise:number){
  const b=source(im)
  const draw=(part:Path2D)=>{
    c.save();c.clip(part);c.drawImage(b,0,0,384,384);c.restore()
  }
  const q=low?words[2]+1.64:t
  const {nod,glance,lid,lift,wave}=response(q)
  c.save()
  c.translate(263,223);c.rotate(.044*Math.sin(q*5.7)+.027*Math.sin(q*9.9))
  c.translate(-263,-223);draw(scarf);c.restore()

  draw(chest)
  // The cream breast continues behind the elbow at rest.
  paint(c,'M144 286Q169 262 192 254L225 271L220 389H141Q137 311 144 286Z',
    tint(c,147,281,223,330,'#583b2c','#2a2325','#201e23','#211f24'))
  paint(c,'M144 286Q138 312 143 318L139 311Q134 327 140 351L137 347Q136 363 142 388H167Q171 369 168 348L173 356Q174 330 164 314L169 317Q160 297 165 268Z',
    tint(c,147,275,170,358,'#8c7863','#cab8a5','#f2e4c9','#decec2'),1.71,'#1a1619')
  paint(c,'M145 284L169 263L159 298L157 292L150 302L150 297L140 305Z','#5f3e384f')
  paint(c,'M164 196L262 181L250 214Q206 215 170 232Z','#282121')
  c.save()
  c.translate(203,218+1.4*Math.sin(3.76*q));c.rotate(nod+angle);c.translate(-203,-218)
  draw(head)
  profileEye(c,lid,glance)
  c.restore()

  c.save()
  // Give the raised paw a clear silhouette above the playback controls
  // on the tallest screens. The relaxed hand stays at the same point.
  c.translate(204,288);c.rotate(lift+raise*Math.max(0,1+lift));c.translate(-204,-288)
  oval(c,85.3,268.52,20.9,20.9,'#332925',0,2.16,'#151015')
  draw(arm)
  c.translate(84,267);c.rotate(wave);c.translate(-84,-267)
  draw(paw)
  // Feather the fur across the hinge while retaining the inked contour.
  const fur=c.createRadialGradient(85,268,7,85,268,20.9)
  fur.addColorStop(0,'#392f29');fur.addColorStop(.7,'#392f29fb');fur.addColorStop(1,'#3d332a00')
  oval(c,85,268,21,21,fur)
  c.restore()
}
