// What somebody can do with the moment on the screen: show it to somebody else, or keep it as a
// picture. One button in the bar opens both. The film stands while they choose, so that it is
// this moment, and goes on afterwards.
import type {Remote} from '../player.ts'
import {clock} from '../left.ts'
import type {Story} from '../places.ts'
import {keep,shown,size,still,type Still} from './still.ts'

const film='AATF’s 2026 AI Year in Review'
// Never before the picture somebody sees: a hundredth earlier could be the scene before a cut.
export const second=(t:number)=>Math.ceil(t*100-1e-4)/100
export const link=(t:number,{origin,pathname}:{origin:string,pathname:string})=>origin+pathname+'#t='+second(t)
export const file=(t:number)=>'AATF 2026 AI Year in Review '+clock(t).replace(':','.')+'.jpg'

interface Host{
  after:HTMLElement,theater:HTMLElement,screen:HTMLElement
  film():Remote|undefined
  story(t:number):Story
  // Opens the menu over the button, and closes it.
  drop(menu:HTMLElement,from:HTMLButtonElement,rows:HTMLButtonElement[],first:HTMLButtonElement|undefined,closed:(on:boolean)=>void):void
  shut():void
}
const icon='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3M7.6 7.2L12 2.8L16.4 7.2M8 10.5H5V21H19V10.5H16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>'

export function moment(host:Host){
  const apple=/^Apple/.test(navigator.vendor),touch=matchMedia('(hover:none)').matches
  // With a mouse, copying is quicker than most systems' own sheets. Safari's is worth it.
  const sheet=!!navigator.share&&(apple||touch)
  const open=document.createElement('button'),menu=document.createElement('div')
  open.id='share';open.title='Share or save this moment';open.innerHTML=icon
  open.setAttribute('aria-label',open.title);open.setAttribute('aria-haspopup','menu');open.setAttribute('aria-expanded','false')
  menu.id='moment';menu.className='menu';menu.hidden=true
  menu.setAttribute('role','menu');menu.setAttribute('aria-label',open.title)
  const row=(words:string)=>{
    const b=document.createElement('button')
    b.setAttribute('role','menuitem');b.tabIndex=-1
    b.append(words,document.createElement('span'))
    menu.append(b)
    return b
  }
  const says=(b:HTMLButtonElement,words:string,more='')=>{b.firstChild!.nodeValue=words;b.lastElementChild!.textContent=more}
  const share=row(''),save=row(''),rows=[share,save]
  // The single file has no address that would work for anybody else.
  if(!/^https?:$/.test(location.protocol)||!sheet&&!navigator.clipboard){share.remove();rows.shift()}
  host.after.after(open);host.theater.append(menu)

  // Astra's film stays as large as it plays.
  const large=()=>{
    const {clientWidth:w,clientHeight:h}=host.screen
    if(host.story(host.film()!.time()).sized)return
    const [width,height]=size(w,h,devicePixelRatio,touch)
    return {width,height}
  }
  let goes=false,busy=false,ready:Still|undefined
  // Whoever had the film playing has it playing again. A sheet of the system or a picture on its
  // way comes first.
  const onward=()=>{if(goes&&!busy&&!document.hidden)host.film()?.play();if(!busy)goes=false}
  open.onclick=()=>{
    const f=host.film()!
    if(menu.hidden){goes=f.playing();f.pause();ready=undefined}
    says(share,sheet?'Share this moment':'Copy link to this moment',clock(f.time()))
    const {width:w,height:h}=large()??shown()
    // The hall of the credits sets its own limit, and the file says how large it came out.
    says(save,'Save this picture',shown().id==='hall'?'':w+' × '+h)
    save.removeAttribute('aria-disabled')
    host.drop(menu,open,rows,rows[0],on=>{if(!on)goes=false;onward()})
  }
  share.onclick=async()=>{
    const f=host.film()!,t=f.time(),url=link(t,location),{when,title}=host.story(t)
    busy=true
    try{
      if(sheet){
        // It has to be asked for within the press.
        const asked=navigator.share({title:(when?title+' · ':'')+film,url})
        host.shut();await asked
      }else{
        const asked=navigator.clipboard.writeText(url)
        host.shut();await asked
        f.message('Link to '+clock(t)+' copied')
      }
    }catch(e){if((e as DOMException).name!=='AbortError')f.message('The browser didn’t allow it.')}
    busy=false;onward()
  }
  save.onclick=async()=>{
    if(busy)return
    const f=host.film()!,t=f.time()
    busy=true
    try{
      if(!ready){
        says(save,'Drawing the picture');save.setAttribute('aria-disabled','true')
        ready=await still(f,large())
        save.removeAttribute('aria-disabled')
        // Closed meanwhile: nobody waits for it any more.
        if(menu.hidden)return
      }
      const done=ready&&await keep(ready,file(t),apple&&touch)
      if(done==='ask'&&!menu.hidden){says(save,'The picture is ready. Save it');return}
      if(done==='kept')f.message(`Picture saved, ${ready!.width} × ${ready!.height}`)
      else if(!done&&!f.playing())f.message('Couldn’t draw the picture. Try again.')
      host.shut()
    }catch(e){console.error(e);f.message('Couldn’t save the picture. Try again.');host.shut()}
    finally{busy=false;if(menu.hidden){ready=undefined;onward()}}
  }
}
