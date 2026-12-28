import {type C,ease,mix,sheet,tint,type,windowed} from '../overture/paint.ts'
import {loadCels} from '../overture/stream.ts'
import article from './article.json' with {type:'json'}
import {Calendar} from './calendar.ts'
import at from './times.json' with {type:'json'}
import {emptied,gone} from '../overture/kept.ts'

type Row={y:number,base:number,draw:(c:C)=>void}
type Library=Record<string,HTMLImageElement>
const pages=article.filter(r=>r.kind==='image')
export const loadArticle=()=>loadCels('previously',pages.map(r=>r.txt),'jpg')
const ink='#24262b',paper='#fff'
const face=(sz:number,weight=400)=>weight+' '+sz+'px Arial, sans-serif'
const curve=(a:number,b:number,p:number)=>a*Math.pow(b/a,p)

// The page is a list of positioned lines and illustrations. Only visible objects
// reach the canvas, so a long scroll never requires a document-sized bitmap.
export class Article {
  readonly art:Library
  private calendar=new Calendar()
  private cap=0
  private foot=0
  private rows:Row[]=[]
  private view=''
  private width=0
  private quoteY=0
  private quoteW=0
  private size=0
  private padding=0
  private soft?:HTMLCanvasElement
  private motion?:C
  private body=1
  private words=''
  private last=0
  private iw=0
  constructor(art:Library){this.art=art;emptied(me=>{gone(me.soft,me.motion);me.soft=me.motion=undefined},this,'look back')}
  layout(c:C,w:number,h:number){
    if(this.view===w+'x'+h)return
    this.view=w+'x'+h
    const phone=w/h<.92
    this.width=phone?455:Math.min(1460,Math.max(830,w/h*662))
    this.padding=phone?20:24
    this.size=phone?17:16
    const width=this.width-this.padding*2
    this.rows=[];this.soft=undefined;this.motion=undefined
    let y=26
    const add=(height:number,draw:(c:C)=>void)=>{
      this.rows.push({y,base:y+height,draw})
      y+=height
    }
    const wrap=(txt:string,max:number,sz:number,bold=0,link=0)=>{
      const lines:{s:string,x:number,font:string,color:string}[][]=[[]]
      let x=0,seen=0
      for(const word of txt.trim().split(/\s+/)){
        const font=face(sz,seen<bold?700:400)
        c.font=font
        const length=c.measureText(word+' ').width
        if(x>0&&x+length>max+4){lines.push([]);x=0}
        lines[lines.length-1].push({s:word+' ',x,font,color:seen<link?'#0056bd':ink})
        seen+=word.length+1;x+=length
      }
      // Group long passages into a handful of shaped runs.
      return lines.map(l=>l.reduce<typeof l>((out,p)=>{
        const last=out.at(-1)
        if(last?.font===p.font&&last.color===p.color)last.s+=p.s
        else out.push({...p})
        return out
      },[]))
    }
    const textRows=(runs:ReturnType<typeof wrap>,x:number,baseline:number,dy:number)=>(ctx:C)=>{
      runs.forEach((l,i)=>l.forEach(r=>{
        ctx.fillStyle=r.color;ctx.font=r.font;ctx.fillText(r.s,x+r.x,baseline+i*dy)
      }))
    }
    const size=this.size
    c.save()
    c.textBaseline='alphabetic';c.textAlign='left'
    for(const {kind,txt,width:iw0,height:ih0} of article){
      if(kind==='title'||kind==='section'||kind==='h'){
        if(kind!=='title')y+=11
        const sz=kind==='title'?(phone?24:28):kind==='section'?24:20
        const r=wrap(txt,width,sz,10000)
        add(r.length*(sz+6)+12,textRows(r,0,sz-1,sz+6))
      }else if(kind==='tip'){
        const r=wrap(txt,width-56,size,36)
        const n=59+r.length*27
        add(n+12,ctx=>{
          ctx.fillStyle='#dbfff3';ctx.beginPath();ctx.roundRect(0,0,width,n,4);ctx.fill()
          ctx.fillStyle='#568328';ctx.beginPath();ctx.arc(20,24,9.7,0,Math.PI*2);ctx.fill()
          ctx.beginPath();ctx.moveTo(16.5,24);ctx.lineTo(19.3,27);ctx.lineTo(23.6,20.7)
          ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
          ctx.fillStyle=ink;ctx.font=face(16,700);ctx.fillText('About This Page',40,29)
          textRows(r,40,69,27)(ctx)
        })
      }else if(kind==='image'){
        const im=this.art[txt]
        const iw=Math.min(width-6,txt==='hero-banner'?800:700)
        // Set the scroll distance before the first network image has decoded.
        const ih=iw*ih0!/iw0!
        if(txt==='happy-new-year'){this.last=y;this.iw=iw}
        add(ih+25,ctx=>ctx.drawImage(im,3,0,iw,ih))
      }else if(kind==='footer'){
        add(58,ctx=>{ctx.font='italic '+face(16);ctx.fillStyle=ink;ctx.fillText(txt,0,20)})
      }else if(kind==='line'){
        this.quoteY=y+10;this.words=txt;c.font=face(size)
        const line=c.measureText(txt)
        this.quoteW=line.width
        this.cap=6-line.actualBoundingBoxAscent-size*.12
        this.foot=6+line.actualBoundingBoxDescent+size*.12
        add(83,ctx=>{
          ctx.fillStyle='#d4d5d6';ctx.fillRect(0,52,width,1.5)
        })
      }else{
        const bullet=kind==='bullet'
        const indent=bullet?26:0
        const r=wrap(txt,width-indent,size,kind==='intro'?35:0,bullet?Math.max(5,txt.split(' ').slice(0,3).join(' ').length):0)
        add(r.length*27+(bullet?4:13),ctx=>{
          if(bullet){ctx.font=face(size);ctx.fillStyle=ink;ctx.fillText('•',7,18)}
          ctx.globalAlpha*=this.body
          textRows(r,indent,18,27)(ctx)
        })
      }
    }
    c.restore()
  }
  // Position is the middle of the last sentence, in the caller's pixel space.
  page(c:C,x:number,y:number,z:number,clipW:number,clipH:number,focus=0,mark=0){
    const left=x-this.quoteW*.5*z, top=y-this.quoteY*z
    c.save()
    c.fillStyle=paper;c.fillRect(0,0,clipW,clipH)
    c.translate(left,top);c.scale(z,z)
    c.textBaseline='alphabetic';c.textAlign='left'
    for(const r of this.rows){
      if(top+r.base*z<-4)continue
      if(top+r.y*z>clipH+4)break
      c.save();c.translate(0,r.y);r.draw(c);c.restore()
    }
    c.translate(0,this.quoteY)
    if(focus>0){
      // Rack focus onto the sentence on the same sheet. Cache its neighbors
      // at a fixed optical distance, independent of the size of the viewport.
      if(!this.soft){
        const view=sheet(1220,1260),soft=sheet(1220,1260)
        this.page(view,478+this.quoteW/2,630,1,1220,1260)
        view.fillStyle='#fff';view.fillRect(476,619,this.quoteW+4,22)
        soft.fillStyle='#fff';soft.fillRect(0,0,1220,1260)
        if('filter' in soft)soft.filter='blur(3.3px)'
        soft.drawImage(view.canvas,0,0)
        soft.filter='none'
        soft.fillStyle=tint(soft,0,381,0,818,'#fff9effa','#fffdf9a9','#fffaf269')
        soft.fillRect(0,0,1220,1260)
        this.soft=soft.canvas
      }
      c.save();c.globalAlpha*=focus
      c.drawImage(this.soft,-478,-630)
      c.restore()
    }
    if(y+this.foot*z>=-2&&y+this.cap*z<=clipH+2){
      // The reader starts marking only after the camera has stopped moving.
      // The felt edge sits outside the measured ink, even on a font fallback.
      if(mark>0){
        const left=-2.3,n=mix(left,this.quoteW+2.45,mark)
        const top=this.cap,base=this.foot
        c.fillStyle='#ffcf6399'
        c.beginPath();c.moveTo(left,top+.23);c.lineTo(n,top)
        c.lineTo(n-.92,base-.17);c.lineTo(left-.92,base+.16);c.closePath();c.fill()
      }
      c.fillStyle=ink;c.font=face(this.size);c.fillText(this.words,0,6)
    }
    c.restore()
  }
  private scroll(c:C,x:number,y:number,z:number,w:number,h:number,speed:number){
    if(speed<5){this.page(c,x,y,z,w,h);return}
    // Short shutter on a long scroll. Draw the type once, then integrate a
    // small vertical interval instead of double-printing each word.
    const pad=32
    const view=this.motion??=sheet(w,h+2*pad)
    // Up to 3:2 the column fills the picture. At full speed its paragraphs and the gaps between
    // them would flash, so the body text gets paler. Headlines and pictures keep their ink.
    this.body=w/h<1.55?1-.55*ease(.011,.027,speed/h):1
    this.page(view,x,y+pad,z,w,h+pad*2)
    this.body=1
    const reach=Math.min(22,(speed-5)*.206)
    c.save()
    for(let i=0;i<8;i++){
      c.globalAlpha=1/(i+1)
      c.drawImage(view.canvas,0,pad+reach*(i/3.5-1),w,h,0,0,w,h)
    }
    c.restore()
  }
  poster(c:C,w:number,h:number,t:number,low:boolean){
    const image=this.art['happy-new-year']
    const ratio=image.naturalWidth/image.naturalHeight
    const small=matchMedia('(max-height: 440px) and (orientation: landscape)').matches
    const regular=Math.min(w,h*1.3688,small?h*1.23:w)
    // At 200% zoom in a short landscape window, leave space for the
    // month links. Return to the film aperture before the digit turns.
    // Eleven months need that up to 640px, twelve up to 696px, and the ending
    // behind them up to 750px, see november.css and december.css. In two rows
    // the links take 44px more.
    const months=document.getElementById('chapters')?.childElementCount??0
    const compact=innerWidth<=(months>12?750:months>11?696:months>10?640:550)&&w/h>1.12&&t<.45
    const extra=innerWidth<=(months>12?575:months>11?549:months>10?495:months>8?400:355)?44:0
    const scale=w/innerWidth
    const settle=compact?(low?+(t<0):1-ease(0,.45,t)):0
    const frame=mix(regular,Math.max(1,Math.min(w-136*scale,(h-(88+extra)*scale)*ratio)),settle)
    const away=low?0:ease(at.reveal,at.rewind,Math.max(t,0))
    const wi=mix(frame,Math.min(w*.83,h*1.28),away),hi=wi/ratio
    const x=(w-wi)/2,y=h*mix(.5,.51,away)-hi/2-settle*extra*scale/2
    c.save()
    // No veil over the picture. The settings and title occupy the space
    // outside the frame. Both robots and both fireworks are always visible.
    c.fillStyle=tint(c,0,0,0,h,'#051331','#0e203a','#071627')
    c.fillRect(0,0,w,h)
    if(away>0){
      c.save()
      c.globalAlpha=away
      const scale=wi/this.iw
      this.page(c,x+scale*(this.quoteW/2-3),y-scale*(this.last-this.quoteY),scale,w,h)
      c.restore()
    }
    c.translate(x,y);c.scale(wi/image.naturalWidth,hi/image.naturalHeight)
    c.drawImage(image,0,0)
    this.calendar.draw(c,t,low)
    c.restore()
  }

  // Pictures that the page scrolls past, each drawn once before, as large as they are there.
  // Else the first look at one costs the picture in which it comes into sight.
  *unpack(w:number,h:number,pictures:readonly HTMLImageElement[]){
    const width=Math.min(this.width-this.padding*2-6,700)*Math.min(w/this.width,h/636)
    for(const im of pictures){
      yield
      const high=width*im.naturalHeight/im.naturalWidth,c=sheet(Math.ceil(width),Math.ceil(high))
      c.drawImage(im,0,0,width,high)
      c.getImageData(0,0,1,1)
    }
  }
  opening(c:C,w:number,h:number,t:number,low:boolean){
    this.layout(c,w,h)
    const z=Math.min(w/this.width,h/636)
    const qx=(this.padding+this.quoteW/2)*z+(w-z*this.width)/2,qy=this.quoteY*z
    const photo=this.art['happy-new-year']
    const tail=this.last-this.quoteY+this.iw*photo.naturalHeight/photo.naturalWidth+79
    const closeY=Math.max(.13*h,Math.min(h*.54,h-tail*z))
    const start=at.startScroll,stop=at.endScroll
    // A long constant-speed middle prevents a burst of strobing white fields.
    const integral=(x:number)=>{
      const u=Math.max(0,Math.min(1,x)),a=.201
      const accel=(v:number)=>a*(v*v*v-.5*v*v*v*v)
      return (u<a?accel(u/a):u>1-a?1-a-accel((1-u)/a):u-a*.5)/(1-a)
    }
    if(t<0){this.poster(c,w,h,t,low);return}
    const back=ease(at.rewind,at.title,t)
    const zoom=low?+(t>=at.zoom+.7):ease(at.zoom,at.settle,t)
    const marked=low?+(t>=at.mark+.4):ease(at.mark,at.marked,t)
    if(low&&t>=start&&t<stop){
      const pos=t<8.2?0:t<10.64?.162:1
      this.page(c,qx,mix(qy,closeY,pos),z,w,h)
    }else if(t<at.rewind||(low&&t<3.58)){
      this.poster(c,w,h,t,low)
    }else if(t<at.title&&!low){
      const wi=Math.min(w*.83,h*1.28)
      const k=wi/this.iw,ih=wi*this.art['happy-new-year'].height/this.art['happy-new-year'].width
      const ax=(w-wi)*.5+k*(this.quoteW*.5-3), ay=.51*h-ih*.5-k*(this.last-this.quoteY)
      this.page(c,mix(ax,qx,back),mix(ay,qy,back),mix(k,z,back),w,h)
    }else if(t<stop){
      const y=(s:number)=>mix(qy,closeY,integral((s-start)/(stop-start)))
      const speed=Math.abs(y(t-.01)-y(t+.01))
      this.scroll(c,qx,y(t),z,w,h,speed)
    }else{
      const end=this.focus(w,h)
      const k=curve(z,end.z,zoom)
      this.page(c,mix(qx,end.x,zoom),mix(closeY,end.y,zoom),k,w,h,ease(.14,.92,zoom),marked)
    }
    if(t>=2.16&&t<4.93){
      const veil=low?+(t>=2.84&&t<4.33):windowed(t,2.16,3.03,4.03,4.92)
      c.save()
      c.fillStyle='#081a29'
      c.globalAlpha=veil*(low?.75:.78+.19*windowed(t,2.66,3.18,4.3,4.74))
      c.fillRect(0,0,w,h)
      const title=low?veil:windowed(t,2.53,3.16,4.06,4.78)
      c.globalAlpha=title
      const size=Math.min(w*.124,h*.129)
      const y=h*.5+size*.26+(low?0:(1-ease(2.53,3.25,t))*size*.17)
      type(c,'Previously',w/2,y,size,'#fff7e3','900 Gotham','center')
      c.fillStyle='#ffcf78'
      const l=low?size*1.04:size*1.04*ease(2.78,3.44,t)
      c.fillRect(w/2-l/2,y+size*.42,l,Math.max(1.5,.033*size))
      c.restore()
    }
  }
  focus(w:number,h:number){
    return {x:w*.5,y:h*.486,z:Math.min((w<h?.82:.745)*w/this.quoteW,.144*h/this.size)}
  }
  // Fixed registration in the painted chassis. Keep the top of the tube out
  // of the initial shot, even on a particularly tall or wide display.
  tube(w:number,h:number){
    const front=this.focus(w,h)
    const z=Math.min(192/this.iw,front.z*134/h,front.z*158/w)
    const k=front.z/z
    const x=Math.max(281+w/(2*k),399+(this.quoteW-this.iw)*.5*z)
    const y=Math.max(173,135+h*.515/k)
    return {x,y,z,k}
  }
}
