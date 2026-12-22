import {type C,type Paints,type Point,keys,ease,mix,sheet,TAU,spot,paint,oval,pulse} from '../overture/paint.ts'
import {head,type Gaze} from '../overture/face.ts'
import {chest,writingArm} from '../overture/arms.ts'
import {drawTumbler} from '../overture/tumbler.ts'
import {rand,sat} from '../stage/math.ts'
import {rim} from './hand.ts'
import {framing,glassWindow} from './home.ts'
import {tapArm} from './baton.ts'
import {gliss,bead,scattering} from './shine.ts'
import {hits,decay,bounce} from './cues.ts'

const lip=rim.y,pool=lip+58
const span=[-36,-17,1,19,36]
const inside=new Path2D('M-54 60 C-55 69 54 69 54 60 L47 137 C47 150 -46 150 -47 137Z')
const skin=new Path2D('M-56 58 C-55 72 55 72 56 58 C57 44 -53 44 -56 58Z')

function acting(t:number,low:boolean){
  const out=t>40
  const jump=hits.nose[0]
  const bob=decay(t,out?hits.return:hits.glass,.13)
  const lift=out?1-ease(53.7,54.56,t):ease(4.5,5.81,t)
  const lean=ease(1.51,2.42,t)*(1-ease(4.4,5.46,t))+ease(6.41,7.45,t)*(1-ease(50.88,51.36,t))
  const tilt=out?ease(53.54,54.27,t):ease(1.27,2.17,t)
  const wonder=out?ease(51.23,52.6,t):ease(5.53,6.45,t)
  const surprise=pulse(t,5.86,.27),tickle=pulse(t,jump+.104,.19)
  const breath=low?0:1.7*Math.sin(t*3+.23)
  const dx=breath*.52-lean*3+lift*2+tickle*9
  const dy=breath-6*lift+lean*2.4
  const hx=644+dx-3*lean-4*tilt+9*surprise+5*tickle
  const hy=351+dy-7*surprise-9*wonder+3.2*bob+tickle*12
  const angle=out?-.061+.142*tilt+.061*tickle-.151*ease(54.21,54.94,t):
    -.094+.135*tilt-.078*surprise-.129*lift-.019*lean+.014*bob
  const blink=Math.max(...[1.73,4.98,7.09,51.75,53.67,54.53].map(t0=>pulse(t,t0,t0===53.67?.092:.062)))
  const sneaking=ease(jump-.34,jump,t)*(1-ease(jump+.62,jump+1.16,t))
  const hello=ease(54.42,54.69,t)
  const look=out?-.69+.55*sneaking+1.16*hello:keys(t,[[0,-.18],[1.57,-.25],[1.78,-.93],[5.48,-.88],[5.61,-1],[6.9,-.74],[7.62,-.66],[8.18,-.87]])
  const down=out?.48+.2*wonder-.32*sneaking-.771*hello:keys(t,[[0,.86],[1.43,.78],[1.69,.43],[4.58,.46],[4.98,.8],[5.59,.74],[5.78,.43],[7.52,.52],[7.97,-.01],[8.39,-.36]])
  const smile=out?.94-.31*ease(52.66,53.4,t)+.36*ease(53.67,54.22,t):keys(t,[[0,.12],[1.38,.31],[2.09,.19],[4.58,.45],[5.35,.22],[5.78,.06],[6.53,.73],[7.16,.84],[8.86,1]])
  const gaze:Gaze={look,down,blink:low?0:blink,wide:.25+.73*lift,smile,glint:.48+.48*lift+.494*hello,
    snap:pulse(t,5.68,.104)+tickle,quirk:surprise+.67*lift+.67*hello}
  const tail=(low?0:.043*Math.sin(t*3.2-.27))-.124*lift+.125*tickle
  const u=(229-410)*.409,v=(568-768)*.409
  const nose=[hx+u*Math.cos(angle)-v*Math.sin(angle),hy+u*Math.sin(angle)+v*Math.cos(angle)] as Point
  return {dx,dy,hx,hy,angle,gaze,tail,nose}
}

export function lens(t:number){
  const dt=t-hits.reply[4],up=1-(1-sat(dt/.58))**2
  return {
    x:rim.x+36-up*14+5*Math.sin(4.6*dt),
    y:pool-149*up-9*Math.sin(dt*2.94),
    radius:6.5+11*up+6*ease(8.01,8.58,t)
  }
}

function jet(c:C,d:number,x:number,top:number,r:number){
  if(d<0||d>1)return
  const peak=Math.sin(Math.PI*d),h=peak*top
  c.save()
  c.translate(x,58)
  if(d<.24||d>.76){
    const u=Math.min(d,1-d)/.24
    const k=(1-u*u)*h
    paint(c,`M-13 0 Q-3 -.5 -1.9 ${-k} L1.9 ${-k} Q3 -.5 13 0 Q0 4 -13 0`,'#ffe195c2')
  }
  spot(c,0,.6,13,4,'#fffacf','#ffcb50b4','#ffb52f00')
  const s=1-(1-peak)**5
  bead(c,0,-h,r*s,.98,1.1-.18*Math.cos(d*TAU))
  c.restore()
}
function ripples(c:C,t:number){
  const ret=t>40,line=ret?hits.return:hits.reply
  c.save()
  c.clip(skin)
  c.globalCompositeOperation='screen'
  for(let layer=0;layer<(ret?1:2);layer++){
    const seq=layer?hits.glass:line
    for(let i=0;i<seq.length;i++){
      const dt=t-seq[i]
      if(dt<0||dt>1.42)continue
      for(let k=0;k<3;k++){
        const d=dt-.093*k
        if(d<0)continue
        const r=1+d*93,ox=layer?47:span[i]
        c.globalAlpha=sat(1.2-d*.97)*(.95-k*.24)
        oval(c,ox,58,r,r*.186,'transparent',0,1.46-k*.25,'#fffac4')
      }
    }
  }
  c.restore()
  for(let i=0;i<line.length;i++){
    const d=t-line[i]
    if(d<0||d>.99)continue
    const x=span[i]
    scattering(c,x,58,d,i===4?22:15,8,10+i*7)
    if(i===4)continue
    jet(c,d/(.46+.052*i),x,[88,109,121,136][i],5.3+i*.37)
  }
  const sound=decay(t,line,.28)+decay(t,hits.glass,.23)
  if(sound>.002){
    c.save()
    c.globalCompositeOperation='screen'
    c.globalAlpha*=.62*sound
    spot(c,0,56,104,110,'#ffe284ba','#ffb22a62','#ec581400')
    spot(c,1,168,101,29,'#fff7b7','#ffc345ad','#ffa53300')
    c.restore()
  }
  const v=decay(t,hits.glass,.112)
  gliss(c,63,17,14+28*(1-v),v,.24)
}

function glassCity(c:C,city:HTMLCanvasElement,k:number,extent:number){
  c.save();c.clip(inside)
  const {x,y,width:w,height:h,glint}=glassWindow(extent,c.canvas.width/c.canvas.height)
  c.globalAlpha*=k
  c.drawImage(city,x-w/2,y-h/2,w,h)
  if(glint>0){
    c.globalAlpha*=glint
    c.globalCompositeOperation='screen'
    spot(c,-50,108,19,115,'#bbf9fcb3','#e2fde920','#b2f0fc00')
    spot(c,52,96,15,102,'#b8f8e87e','#e2fde920','#b2f0fe00')
    spot(c,-4,154,63,21,'#ffe0a3af','#ffc53600')
    spot(c,-4,61,61,17,'#ffe0a36e','#8fdeff20','#8fdeff00')
    // Continue the reflections in the dry upper half of the tumbler
    // down the front of the water, over the miniature world.
    paint(c,'M-46 58L-37 58L-34 119Q-33 136 -40 144L-43 128Z','#fff1bb2e')
    paint(c,'M-42 59Q-41 97 -37 121L-37 134Q-41 120 -44 59Z','#fff4dc59')
    paint(c,'M51 59Q51 126 42 151L39 147Q46 134 48 60Z','#a4f4ff58')
    paint(c,'M-56 61Q-1 74 56 61Q41 70 -7 69Q-48 68 -56 61Z','#fcf1df79')
  }
  c.restore()
}

function foreground(c:C,t:number,nose:Point){
  const [x,y]=nose,d=t-hits.return[4]
  if(d>=0&&t<hits.nose[0]){
    const u=d/.4
    const ox=mix(rim.x+36,x,u),oy=mix(pool,y,u)-389*u*(1-u)
    c.save()
    c.translate(ox,oy)
    c.rotate(Math.atan2(ox-rim.x-36,pool-oy+.001)*.52)
    bead(c,0,0,6.7,1,1.25)
    c.restore()
    for(let i=1;i<=9;i++){
      const u1=u-i*.009
      if(u1<=0)break
      const a=mix(rim.x+36,x,u1),b=mix(pool,y,u1)-389*u1*(1-u1)
      oval(c,a,b,2.7-i*.265,2.5-i*.239,'#ffea96b2')
    }
  }else if(t>=hits.nose[0]&&d<1.7){
    const since=t-hits.nose[0]
    scattering(c,x,y,since,41,23,177)
    gliss(c,x,y,29,Math.exp(-since*4.8),.28)
    const melt=1-ease(.34,1.08,since)
    bead(c,x,y+7*(1-melt),melt*6,melt,.72)
  }
}

function enter(c:C,t:number,city:HTMLCanvasElement|undefined){
  const {width:w,height:h}=c.canvas
  const a=lens(t),m=c.getTransform(),zoom=m.a
  const x=m.e+a.x*zoom,y=m.f+a.y*zoom
  const age=t-hits.reply[4]
  const first=ease(0,.062,age)
  const r=Math.max(.01,a.radius*zoom*first*Math.exp(ease(8.18,9.6,t)*1.57))
  c.save();c.resetTransform()
  const lit=1-ease(8.55,9.46,t)
  if(lit>0){
    bead(c,x,y,r,lit)
    gliss(c,x-r*.43,y-r*.63,r*.58,lit*.85,.113+age*.49)
  }
  if(city){
    c.save()
    c.translate(x,y);c.scale(r,r)
    c.beginPath();c.arc(0,0,1,0,TAU);c.clip()
    c.globalAlpha*=ease(7.61,8.29,t)
    // The aperture opens beyond all four corners before handoff, with
    // a continuously matched field of view on either side of the crossing.
    const q=1-Math.max(0,1-2.08*r/Math.min(w,h))**1.16
    c.drawImage(city,-w*q/(2*r),-h*q/(2*r),w*q/r,h*q/r)
    const g=c.createRadialGradient(0,0,.37,0,0,.998)
    g.addColorStop(0,'#fff2c000');g.addColorStop(.66,'#65e9ff26')
    g.addColorStop(.94,'#c8faffd1');g.addColorStop(1,'#ffeab3f8')
    c.globalAlpha*=1-ease(.46,.81,r/Math.hypot(w,h))
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
    oval(c,-.42,-.67,.31,.068,'#fffdebcc',-.59)
    oval(c,-.718,-.39,.052,.041,'#fffbe4ee',-.92)
    c.restore()
  }
  c.restore()
}

function snowfall(c:C,t:number,phone:boolean){
  c.save()
  const fields=phone?'M304 -190H791V320L304 405Z':'M423 0H903V332L423 392Z'
  c.clip(new Path2D(fields))
  for(let i=1;i<=95;i++){
    const a=rand(i*3),alpha=rand(i*420)
    const x=(phone?312:405)+rand(i)*514-41*Math.sin(t*.55+a*55)
    const y=((rand(i*58)+t*(.025+.036*a))%1)*557-169
    c.globalAlpha=.082+.22*alpha
    oval(c,x,y,.37+1.77*a,.38+1.77*a,'#caedff')
  }
  c.restore()
}

export class Listening{
  private reflected=sheet(390,468)
  constructor(private art:Paints){}
  draw(c:C,t:number,low:boolean,city?:HTMLCanvasElement){
    const {width:w,height:h}=c.canvas
    const aspect=w/h,phone=aspect<1.2,poster=t<0,out=t>40
    const rt=poster?0:t,p=this.art
    const still=poster?-.01:rt
    const body=acting(still,low)
    const {dx,dy,hx,hy,angle,gaze,tail}=body
    const move=low?0:.18*ease(.1,5.64,rt)+.82*ease(5.03,7.74,rt),focus=low?0:ease(4.72,7.52,rt)
    const fresh=phone?Math.max(537,Math.min(678,aspect*871)):Math.max(1138,aspect*632)
    const crop=poster?fresh:mix(fresh,phone?481:824,move)
    let extent=crop
    let cx=phone?531:mix(387,508,move)
    let cy=phone?Math.max(176,301-fresh/aspect*.151):289
    cy=mix(cy,phone?232:281,focus)
    if(out){
      const dolly=framing(t,aspect,low)
      extent=dolly.extent
      cx=dolly.cx
      cy=dolly.cy
    }else if(!low&&rt>7.42){
      const approach=ease(7.42,9.60,rt)
      const a=lens(rt)
      extent=crop*(Math.min(86,aspect*86)/crop)**approach
      const steer=1-(1-ease(7.42,8.79,rt))*extent/crop
      cx=mix(cx,a.x,steer)
      cy=mix(cy,a.y,steer)
    }
    const q=w/extent
    const visible=!out||extent>93||extent/aspect>71
    c.save()
    c.translate(w*.5-cx*q,h*.5-cy*q);c.scale(q,q)
    if(visible){
      const W=phone?Math.max(616,fresh+14):Math.max(1215,fresh+148)
      const H=phone?Math.max(1050,fresh/aspect+105):Math.max(689,fresh/aspect+30)
      const left=(phone?504:451)-W*.5
      // Both paintings meet the same shoulder line, even though their
      // windows and lamps were framed separately. Everything on the desk
      // is registered to the back edge at x=650, y=445.
      const top=445-H*(phone?.702+.081*(650-left)/W:.647+.2348*(650-left)/W)
      const room=phone?p['studio-phone']:p.studio
      c.drawImage(room,left,top,W,H)
      const bottom=Math.max(top+H,cy+extent/aspect*.5+2)
      if(bottom>top+H){
        c.drawImage(room,0,room.height*.902,room.width,room.height*.098,left,top+H*.902,W,bottom-top-H*.902)
      }
      if(!low)snowfall(c,Math.abs(t),phone)
      c.save();c.clip(new Path2D('M116 381 L1250 516 L1280 -197 L132 -197Z'))
      c.save();c.translate(814+dx*.2,488)
      c.rotate(tail);c.drawImage(p.tail,-133,-383,425,425);c.restore()
      c.restore()
      spot(c,693,468,215,53,'#331716b0','#170f1a00')
      tapArm(c,still,dx,dy)
      c.save();c.clip(new Path2D('M116 381 L1250 516 L1280 -197 L132 -197Z'))
      chest(c,dx,dy);c.restore()
      writingArm(c,p,dx,dy,18,true,false)
      spot(c,659+dx,349+dy,116,47,'#2c0c0d6b','#241a1700')
      head(c,p,1,hx,hy,angle,low,phone,undefined,gaze)
      const shine=bounce(rt,hits.reply,.57)*.27+bounce(rt,hits.glass,.24)*.13+bounce(rt,hits.return,.4)*.29
      if(shine>.001){
        c.save();c.globalAlpha*=shine;c.globalCompositeOperation='screen'
        spot(c,394,290,423,364,'#ffdb82','#ffac4a84','#ff940600')
        c.restore()
      }
    }
    c.translate(rim.x,lip)
    const r=this.reflected,mat=c.getTransform()
    if(visible){
      r.clearRect(0,0,r.canvas.width,r.canvas.height)
      r.drawImage(c.canvas,mat.e-100*q,mat.f-30*q,200*q,240*q,0,0,390,468)
    }
    drawTumbler(c,rt,visible?r.canvas:null,low,undefined,false)
    if(city&&out)glassCity(c,city,1-ease(50.41,51.7,rt),extent)
    ripples(c,rt)
    c.translate(-rim.x,-lip)
    if(out)foreground(c,rt,body.nose)
    if(!out&&rt>=hits.reply[4])enter(c,rt,city)
    c.restore()
  }
}
