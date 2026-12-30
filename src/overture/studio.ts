import {type C,type Paints,type Point,ease,mix,windowed,keys,pulse,spot,paint,tint,oval,sheet,within} from './paint.ts'
import type {Paper} from './paper.ts'
import {head,eyeCamera,type Reflection} from './face.ts'
import {beyond,chest,wood,writingArm,type Desk} from './arms.ts'
import {counting,deskShadow,drawArm,lamps,resting,type Arm} from './far-arm.ts'
import {terminalAt} from './terminals.ts'
import {drawTumbler} from './tumbler.ts'
import {rand} from '../stage/math.ts'
import {decode} from './stream.ts'
import {whole} from '../stage/whole.ts'
import {emptied} from './kept.ts'

export function pose(t:number,reduced:boolean){
  const rest=t<0, rt=reduced?0:t
  const hear=windowed(t,7.33,7.86,10.29,10.73),second=windowed(t,10.28,10.88,11.22,11.74)
  const curious=rest?.21:windowed(t,16.35,18.98,38.5,39.63)
  const lean=rest?.09:windowed(t,36.8,39.25,42.15,44.28)
  const listen=windowed(t,7.27,7.88,11.25,11.87)
  const awake=t<0?.3:1-ease(11.19,11.77,t)+windowed(t,17.04,17.8,42.98,44)
  // Bent over the page he breathes shallower, and the change is spread over half a second.
  const breath=(Math.sin(rt*2.53)+.18*Math.sin(rt*4.31))*mix(1.85,.5,ease(.9,1,lean))
  const dx=breath*.28-hear*16+second*17-lean*32-curious*9
  const dy=breath-listen*13+lean*13-curious*10
  const turn=hear*9-second*7+lean*7
  const lift=awake*9+listen*5+14*pulse(t,7.69,.19)+9*pulse(t,10.56,.2)
  const yaw=rest?.021*Math.sin(rt*1.81):keys(t,[[6,-.084],[7.3,-.11],[7.73,.109],[8.6,.058],[9.8,.043],[10.58,-.046],[10.88,-.024],[11.77,-.14],[15.53,-.12],[16.4,-.074],[17.61,.012],[18.84,.102],[36,.065],[38.5,-.055],[41.2,-.04],[43.34,.075],[44.55,-.145]])
  const tail= .068*Math.sin(rt*1.58-.7)-.146*pulse(t,8.13,.4)+.092*pulse(t,10.98,.42)-.077*lean
  return {dx,dy,headX:643+dx-turn,headY:372+dy-lift,yaw,tail}
}
function tabletop(c:C,notes:HTMLCanvasElement|undefined,desk:Desk){
  // Its shade falls on the wood, not on him or the wall behind.
  c.save();c.clip(wood(desk));spot(c,594,504,312,62,'#241516c7','#25141100');c.restore()
  paint(c,'M162 601 L555 473 L836 521 L827 543 L570 674Z','#603626',2)
  paint(c,'M150 601 L545 475 L824 513 L821 534 L565 667Z',tint(c,757,513,768,536,'#5f3421','#efd5ac','#856454'),2)
  paint(c,'M552 659 L821 525 M554 664 L822 530',null,.8,'#79563b')
  paint(c,'M183 581 Q209 546 247 551 L542 469 Q683 483 823 512 L561 642Z',
    tint(c,433,499,454,601,'#d7b98a','#fff2ca','#fcebc5','#d6ac76'),1.9,'#472916')
  if(notes){
    // From the reader's side the top left corner is nearest the camera.
    // Both the printing and graphite follow the two edges of the same leaf.
    c.save()
    c.clip(new Path2D('M183 581 Q209 546 247 551 L542 469 Q683 483 823 512 L561 642Z'))
    c.globalCompositeOperation='multiply'
    c.imageSmoothingQuality='high'
    c.drawImage(notes,251,466,579,154)
    c.restore()
  }

  paint(c,'M154 600 Q169 521 238 542 Q351 573 537 600 Q609 612 565 671 L158 606Z',tint(c,328,551,312,598,'#765436','#eed8ae','#b08b62'),1.8,'#372522')
}

function actor(c:C,p:Paints,desk:Desk,t:number,gx:number,reduced:boolean,poster:boolean,phone:boolean,page:Paper,at:ReturnType<typeof pose>,tile:(i:number)=>Point,paw:LitPaw,reflection?:Reflection,reach=0){
  const {dx,dy,headX,headY,yaw,tail}=at
  // Tail and spine behind the back edge of the desk.
  c.save()
  c.clip(beyond(desk))
  c.save();c.translate(814+dx*.2,490)
  c.rotate(tail);c.drawImage(p.tail,-133,-383,425,425);c.restore()
  c.restore()
  // He sits behind the desk. Chest and scarf end at its back edge, and both arms come
  // over it. On a tall page the notebook covers a part of that edge.
  chest(c,dx,dy,desk)
  tabletop(c,poster?undefined:page.deskSheet(c.canvas.width/c.canvas.height<1.01,t>=15),desk)
  whole(c)
  // When the pencil is clear, the other paw takes the corner of the leaf. On a
  // phone the windows are above his head, and he follows them by eye alone.
  // On pages taller than 20 to 9 the desk begins further down, and his paw with it.
  const low=Math.max(0,desk[0]+440*desk[1]-452)*(1-ease(.436,.45,c.canvas.width/c.canvas.height))
  const rest=resting(dx,dy,ease(366,450,gx),Math.max(reach,ease(43.76,44.95,t)),low)
  const {arm,light}=phone||reduced||t>13?{arm:rest,light:0}:counting(rest,t,tile)
  c.save();c.clip(wood(desk));deskShadow(c,rest,arm);c.restore()
  paw.draw(c,p.arm,arm,light)
  writingArm(c,p,dx,dy,t,poster,true,reach,desk)
  spot(c,659+dx,349+dy,116,47,'#2c0c0d6b','#241a1700')
  head(c,p,t,headX,headY,yaw,reduced,phone,reflection)
  whole(c)
}

// The title lies in the dark, and that shade falls over his paw as well. But the terminals
// shine on it. So the paw is taken out of the finished room, as far as it is not behind
// the glass, and the film lays it over the shade once more.
const tumbler='M-65 0C-62 40 -56 133 -54 164L54 164C56 133 62 40 65 0C65 -17 -65 -17 -65 0Z'
class LitPaw {
  private q?:C
  constructor(){emptied(me=>{me.q=undefined},this)}
  private x=0
  private y=0
  private light=0
  private fade:readonly [number,number,number,number]=[0,0,0,0]
  // Room for the whole gesture at once. Growing with the arm would cost time in every frame.
  room(k:number){
    const size=(n:number)=>256*Math.ceil(n*k/256),w=size(340),h=size(295),q=this.q??=sheet(w,h),el=q.canvas
    if(el.width<w||el.height<h||el.width>2*w){el.width=w;el.height=h}
    return q
  }
  clear(){
    if(this.q)this.q.canvas.width=this.q.canvas.height=0
    this.q=undefined
  }
  draw(c:C,image:HTMLImageElement,arm:Arm,light:number){
    this.light=image.naturalWidth?light:0
    if(light<=0){drawArm(c,image,arm);return}
    const {a:k,e,f}=c.getTransform(),q=this.room(k),el=q.canvas
    this.x=Math.floor(e+k*294);this.y=Math.floor(f+k*204)
    q.resetTransform();q.clearRect(0,0,el.width,el.height)
    q.setTransform(k,0,0,k,e-this.x,f-this.y)
    drawArm(q,image,arm,light)
    // Up the arm the light is lost.
    this.fade=[arm.wrist[0]+4,arm.wrist[1],arm.wrist[0]+4+58*Math.cos(arm.turn),arm.wrist[1]+58*Math.sin(arm.turn)]
    c.save();c.resetTransform();c.drawImage(el,this.x,this.y);c.restore()
    whole(c)
  }
  // When only the glass is missing.
  take(c:C,gx:number,gy:number){
    const q=this.q
    if(this.light<=0||!q)return
    const {width:w,height:h}=q.canvas
    q.save()
    q.globalCompositeOperation='destination-in';q.fillStyle=tint(q,...this.fade,'#000','#0000')
    q.fillRect(-9999,-9999,29999,29999)
    q.globalCompositeOperation='destination-out';q.translate(gx,gy);q.fillStyle='#000';q.fill(new Path2D(tumbler))
    q.resetTransform();q.globalCompositeOperation='source-in'
    within(q,c.canvas as HTMLCanvasElement,this.x,this.y,w,h,0,0,w,h)
    q.restore()
  }
  show(c:C){
    if(this.light<=0||!this.q)return
    c.save();c.globalAlpha*=.75*this.light
    c.drawImage(this.q.canvas,this.x,this.y)
    c.restore()
    whole(c)
    this.light=0
  }
}

// How much of the room is in the picture from left to right.
function across(aspect:number){
  const span=aspect<1.12?Math.max(502,Math.min(766,aspect*899)):mix(806,1000,ease(1.12,1.79,aspect))
  return Math.max(span,Math.min(1230,aspect*480))
}

export class Studio {
  readonly paw=new LitPaw()
  private reflection=sheet(320,384)
  private requested?:HTMLImageElement
  private p:Paints
  private page:Paper
  constructor(p:Paints,page:Paper){this.p=p;this.page=page;emptied(me=>{me.reflection=sheet(320,384)},this)}
  // What he needs to count the terminals. On a phone he only follows them with his eyes.
  *count(w:number,h:number,reduced=false){
    const still=w/h<1.12||reduced
    if(!still)this.paw.room(1.051*w/across(w/h))
    yield* lamps(this.p.arm,still?0:1,w)
  }
  backdrop(aspect:number){
    return aspect<1.12?this.p['studio-phone']:this.p.studio
  }
  private background(c:C,aspect:number){
    const next=this.backdrop(aspect)
    if(next.complete&&next.naturalWidth){
      this.requested=undefined
      return next
    }
    // A rotation can call for the other painting. Keep a complete frame
    // on screen until it arrives, even if the viewer has paused.
    if(this.requested!==next){
      this.requested=next
      decode(next).then(()=>c.canvas.dispatchEvent(new Event('backdropready')),()=>{
        // Keep the original room on a network error. A later rotation can retry.
      })
    }
    return next===this.p.studio?this.p['studio-phone']:this.p.studio
  }
  draw(c:C,w:number,h:number,t:number,reduced:boolean,city?:HTMLCanvasElement,detail?:{surface:(ctx:C)=>void,approach:number}){
    const p=this.p, aspect=w/h, poster=t<0
    const tall=1-ease(.79,1.53,aspect)
    const phone=aspect<1.12
    const vw=across(aspect)
    // For the few who come back to the count after it was put away.
    if(t>5&&t<7.4)this.count(w,h,reduced).next()
    else if(t>12.2)this.paw.clear()
    const vh=vw/aspect
    const compact=phone?0:1-ease(1.14,1.54,aspect)
    const centerX=mix(500,557,tall)-compact*51
    const centerY=mix(283,215,tall)-(phone?ease(.73,1.1,aspect)*73:0)
    const gx=mix(354,404,tall),gy=315+24*tall
    const back=poster?0:windowed(t,35.94,36,37.4,43.92)
    const through=poster||t>30?0:ease(17.85,21.24,t)
    const drift=poster||reduced?0:windowed(t,6.8,11.99,13,16)
    const lens=1+.051*drift
    const dive=reduced?0:through
    let scale=w/vw*lens*(vw/150)**dive*(1+back*(phone?.045:.255))
    const approach=detail?.approach??0
    scale*=1+Math.max(16,10.1/aspect)*approach**3
    const move=1-(1-ease(0,.89,dive))*(1-approach)
    const x=mix(centerX+(25-31*tall)*drift-(poster?35*(1-tall):0),gx,move)
    const y=mix(centerY+15*drift+back*28,gy+65-7*approach,move)
    let left=w/2-scale*x,top=h*(.5+.01*dive)-scale*y
    // Leave the count on its own clock. As the last window lights, his
    // eyes return to the book and the free paw goes to the near corner.
    const leaf=t<13?this.page.notebook:undefined
    const reach=leaf?ease(leaf.cut-.7,leaf.cut,t):0
    const acting=leaf?t+reach*(11.85-leaf.cut):t
    const at=pose(acting,reduced)
    const eye=city&&eyeCamera(city,t,at.headX,at.headY,at.yaw,phone)
    if(eye && t<37.79){
      const away=.335*ease(35.56,36.25,t)+.665*ease(36.17,37.79,t)
      const drift=ease(36.38,37.79,t)
      const cx=mix(w/2,left+scale*eye.x,drift)
      const cy=mix(h/2,top+scale*eye.y,drift)
      scale=eye.zoom*(scale/eye.zoom)**away
      left=cx-scale*eye.x;top=cy-scale*eye.y
    }
    c.save()
    c.translate(left,top);c.scale(scale,scale)
    // At macro scale only the face intersects the camera frustum.
    if(eye&&t<36.5){
      head(c,p,t,at.headX,at.headY,at.yaw,reduced,phone,eye.reflection)
      c.restore()
      return
    }
    const W=phone?Math.max(vw+20,525):Math.max(vw+20,1020)
    const H=phone?Math.max(912,vh+20):Math.max(575,vh+20)
    const bx=phone?centerX-W*.5:500-W*.5
    const by=phone?445-H*.735:445-H*.79
    const bg=this.background(c,aspect)
    const y0=Math.min(by,y-h/2/scale-1), y1=Math.max(by+H,y+h/2/scale+1)
    const x0=Math.min(bx,x-w/2/scale-1),x1=Math.max(bx+W,x+w/2/scale+1)
    c.drawImage(bg,x0,y0,x1-x0,y1-y0)
    // Where the back edge of the desk runs in either painting, from 0 to 1.
    const [high,fall]=bg===p.studio?[.6451,.238]:[.699,.0834],slope=fall*(y1-y0)/(x1-x0)
    const desk:Desk=[y0+high*(y1-y0)-x0*slope,slope]
    const u=reduced?0:t
    for(let i=1;i<=36;i++){
      const life=rand(i)*6.28+u*.59
      const radius=.32+rand(i+24)*.99
      oval(c,(phone?365:239)+rand(i+71)*202+Math.sin(life)*22,
        (phone?74:160)+rand(i*2.3)*281+Math.cos(life)*17,radius,radius,
        'rgba(255,233,179,'+(.105+Math.sin(life)*.102)+')')
    }
    // Anchor the fifth terminal to the tip of the extended paw at 10.20s.
    // Keep the type and windows fixed as the camera drifts behind them.
    const factor=reduced?0:ease(6.8,11.99,10.20)
    const k=w/vw*(1+.051*factor)
    const tab:Point=[w*.5+(326-centerX-(25-31*tall)*factor)*k,h*.5+(245-centerY-15*factor)*k]
    const tile=(i:number):Point=>{
      const [x,y]=terminalAt(i,w*.059,tab)
      return [(x-left)/scale,(y-top)/scale]
    }
    actor(c,p,desk,acting,gx,reduced,poster,phone,this.page,at,tile,this.paw,eye?.reflection,reach)
    const glow=poster?.12:.15*windowed(t,7.2,7.8,11.28,11.91)+.42*windowed(t,16.28,19.85,36.98,39.47)
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha*=glow
    spot(c,gx,gy+61,367,339,'#ffdd8b','#eb972f72','#ff872400')
    c.restore()
    c.translate(gx,gy)
    const r=this.reflection
    r.clearRect(0,0,r.canvas.width,r.canvas.height)
    within(r,c.canvas,left+scale*(gx-100),top+scale*(gy-30),200*scale,240*scale,0,0,320,384)
    this.paw.take(c,gx,gy)
    drawTumbler(c,t,r.canvas,reduced,city,!detail)
    detail?.surface(c)
    c.restore()
    return tab
  }
}
