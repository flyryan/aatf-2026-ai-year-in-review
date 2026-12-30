import {type C,type Paints,ease,mix,safari,sheet,stops} from '../overture/paint.ts'
import {Paper} from '../overture/paper.ts'
import {room} from '../may/winter.ts'
import {Tube,onGlass} from './tube.ts'
import {watch} from '../may/typingFace.ts'
import {Writing} from './inscription.ts'
import {Article} from './article.ts'
import {byline} from './byline.ts'
import at from './times.json' with {type:'json'}

type Room={ 'typing-room':HTMLImageElement, 'empty-keys':HTMLImageElement }
const logMix=(a:number,b:number,x:number)=>a*(b/a)**x
const degrees=180/Math.PI

// Both poses below put the book beside the keyboard. Coordinates describe
// the spine, top edge and near edge on the plane of the painted desk.
function placement(phone:boolean,aspect:number){
  // Leave a real strip of bare wood between the right edge of the book and
  // the keyboard for the camera to pass over. A wide lens needs more room.
  if(phone)return new DOMMatrix([154/410,-43/410,118/560,99/560,10,535])
  const reach=Math.max(0,Math.min(1,(aspect-1.84)/1.4))
  return new DOMMatrix([213/710,-59/710,91/431,74/431,-8-97*reach,545+26*reach])
}

export class Reading {
  private page:Paper
  private tube=new Tube()
  private nib=new Writing()
  private shade?:CanvasGradient
  private met=new Set<HTMLImageElement>()
  // Safari unpacks a picture and sends it off when it is first drawn, up to 50 milliseconds on an
  // iPad. So it is unpacked beside the film, and a corner of it is drawn where nobody sees it.
  private meet(...pictures:HTMLImageElement[]){
    if(!safari)return
    for(const im of pictures)if(im&&!this.met.has(im)){
      this.met.add(im)
      im.decode().then(()=>{sheet(8,8).drawImage(im,0,0,8,8,0,0,8,8)}).catch(()=>{})
      return
    }
  }
  // `tells`: the page can show how a picture is drawn, and the opening says so.
  constructor(private article:Article,private stills:Room,private art:Paints,private tells=false){
    this.page=new Paper(art,undefined,'look back')
  }
  resize(c:C,w:number,h:number){
    this.article.layout(c,w,h)
    this.tube.reset();this.met.clear()
    this.shade=stops(c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  draw(c:C,w:number,h:number,time:number,low:boolean){
    const t=low&&time>=at.exit&&time<at.overhead
      ?(time<at.exit+1.5?at.exit:time<at.look+.3?at.room:time<at.book+1.5?at.book:at.overhead):time
    if(t<=at.exit){
      this.article.opening(c,w,h,t,low)
      if(this.tells)byline(c,w,h,t,low)
      // The sentence is marked and the page stands still.
      if(!low&&t>at.exit-.6){
        this.tube.ahead(w,h)
        this.meet(this.stills['typing-room'],this.stills['empty-keys'],this.art.stock,this.art.crest,this.art.trendai)
      }
      return
    }
    // The desk comes up from below four seconds later.
    if(!low&&t>at.look)this.meet(this.art.desk)
    const phone=w/h<1.01
    const W=phone?410:710,H=phone?560:431,zoom=low?1:phone?1.071:1.159
    const roll=low?0:-.064
    const fit=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27))
    const cx=w*.515,cy=h*(phone?.467:.496)
    const curve=ease(at.exit,at.exit+1.24,t)
    const pull=ease(at.exit+.28,at.room,t)
    const pan=low?+(t>=at.overhead):ease(at.book,at.overhead,t)
    const angle=low?pan:ease(at.book+.98,at.overhead,t)
    const wide=phone?w/815:Math.min(w/970,h/589)
    const display=this.article.tube(w,h)
    const book=placement(phone,w/h)
    const target=book.transformPoint({x:W/2,y:H/2})
    const near=fit*zoom/Math.hypot(book.a,book.b)
    const k=logMix(logMix(display.k,wide,pull),near,pan)
    const wideX=Math.min(phone?477:493,1000-w/(2*wide))
    const anchor=onGlass(display.x,display.y,curve)
    // Start looking directly at the sentence. Pan in inverse proportion
    // to the focal length so it stays on the tube instead of flying away.
    const distance=pull===1?1:(1/k-1/display.k)/(1/wide-1/display.k)
    const arc=distance*(.62+.38*distance)
    const x=mix(anchor.x,wideX,arc)
    const y=mix(anchor.y+.014*h/display.k,phone?304:303,arc)

    // The camera pitches down to the paper once. Framing the cover is
    // the end of the approach, so there is no zoom beyond the book.
    const paper=new DOMMatrix().translate(cx,cy).rotate((roll+(phone?-.010:-.044))*degrees)
      .scale(fit*zoom).translate(-W/2,-H/2)
    const overhead=paper.multiply(book.inverse())
    const inv=paper.inverse()
    // Interpolate the projected center of the notebook, independently of
    // the approach speed, so the book never retreats on the first frames.
    const pivotX=mix(w/2+(target.x-x)*wide,cx,pan)
    const pivotY=mix(h/2+(target.y-y)*wide,cy,pan)
    const camera=pan===0
      ?new DOMMatrix().translate(w/2,h/2).scale(k).translate(-x,-y)
      :new DOMMatrix().translate(pivotX,pivotY)
        .multiply(new DOMMatrix([mix(k,overhead.a,angle),overhead.b*angle,
          overhead.c*angle,mix(k,overhead.d,angle),0,0])).translate(-target.x,-target.y)
    if(pan<1){
      c.save()
      c.transform(camera.a,camera.b,camera.c,camera.d,camera.e,camera.f)
      // Cover the whole viewport even on a tall phone or ultrawide monitor.
      const edges=camera.inverse()
      const quad=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>edges.transformPoint({x,y}))
      const left=Math.min(...quad.map(p=>p.x))-3,top=Math.min(...quad.map(p=>p.y))-3
      const right=Math.max(...quad.map(p=>p.x))+3,bottom=Math.max(...quad.map(p=>p.y))+3
      c.translate(left,top)
      room(c,right-left,bottom-top,this.stills['typing-room'],0,{k:1,left,top,bottom})
      const gaze=low?(t>=at.book?1.28:.41):t<at.look
        ?.29+.48*ease(at.room-1.35,at.look,t)
        :.77+.67*(t-at.look)
      const nod=low?+(t>=at.book):ease(at.look+.18,at.look+.94,t)-.096*ease(at.look+.97,at.book+.12,t)
      if(right>550)watch(c,gaze,this.stills['typing-room'],this.stills['empty-keys'],.14,undefined,nod)
      this.tube.draw(c,this.article,{left,right,top,bottom},k,w,h,curve,
        1-ease(.045,.48,pull),ease(at.exit+.15,at.exit+1.86,t))
      c.restore()
    }
    if(pull>.25){
      c.save()
      if(pan<1){
        const r=camera.multiply(book).multiply(inv)
        c.transform(r.a,r.b,r.c,r.d,r.e,r.f)
      }
      // The brass lamp has gone above the frame by now. Let the grain
      // resolve on the same plane, through the same camera as the book.
      const desk=low?pan:ease(at.overhead-.91,at.overhead-.08,t)
      this.page.draw(c,w,h,Math.min(0,t-at.lead),low,undefined,this.nib.frame(t,low,desk))
      c.restore()
    }
    c.save();c.globalAlpha=pull
    c.fillStyle=this.shade!;c.fillRect(0,0,w,h);c.restore()
  }
}
