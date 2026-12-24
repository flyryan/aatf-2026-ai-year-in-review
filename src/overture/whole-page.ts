// An iPhone gives its full screen to a video, never to a page. But its browser
// folds its own bars away for a finger that scrolls the page, and only for a
// finger: a scroll by script leaves them as they are. So give the page some
// length, keep the film still on top of it, and wait for that one swipe. From
// then on the page holds still. Wherever a page can fill the screen by itself
// (a Mac, an iPad, Android), none of this is used.
interface Film {
  resize():void
  // The browser has bars that fold: here is what fills the page, and leaves it.
  able(fill:()=>void):void
  // Filled or not, and whether it still takes a swipe to fold the bars.
  changed(whole:boolean,swipe:boolean):void
}
// The page ends where the small bars begin, yet Safari shows through them what
// lies beyond. An upright iPhone keeps the address below the page, 58 points
// high with iOS 27: let the picture run on to the end of the screen there.
// Nothing is below where the page already includes the room for the home line.
export function below([w,h]:number[],[pageWidth,pageHeight]:number[],home:number){
  return home||pageWidth!==w?0:Math.max(0,Math.min(58,h-pageHeight))
}
export function wholePage(picture:HTMLElement,film:Film,view:Window&typeof globalThis=window){
  const {document:doc,navigator:nav}=view,root=doc.documentElement
  const size=(height:string)=>{
    const probe=doc.createElement('div')
    probe.style.cssText='position:absolute;visibility:hidden;height:'+height
    doc.body.append(probe)
    const h=probe.offsetHeight
    probe.remove()
    return h
  }
  // Ask what the browser can do, never what it is called or how big it is.
  if(doc.fullscreenEnabled||!nav.maxTouchPoints)return
  // The picture changes its shape without the window doing so, and later than
  // the window says so where the film was opened from the Home Screen.
  new view.ResizeObserver(()=>film.resize()).observe(picture)
  // There no bars are around the page: the film has the screen already.
  if((nav as Navigator&{standalone?:boolean}).standalone)return
  // As high as what can fold away. A page that has just been opened may not know
  // its bars yet, so don't ask once: this tells as soon as there are any.
  const bars=doc.createElement('div')
  bars.style.cssText='position:absolute;top:0;visibility:hidden;height:calc(100lvh - 100svh)'
  doc.body.append(bars)
  const watch=new view.ResizeObserver(()=>{
    if(!bars.offsetHeight)return
    watch.disconnect()
    bars.remove()
    film.able(fill)
  })
  watch.observe(bars)
  let whole=false
  function fit(){
    if(!whole)return
    const large=size('100lvh'),folded=view.innerHeight>=large-1
    root.classList.toggle('folded',folded)
    // For each point that the bars give free, so much more of it below the page.
    root.style.setProperty('--below',String(below([view.outerWidth,view.outerHeight],
      [view.innerWidth,large],size('env(safe-area-inset-bottom)'))/Math.max(1,large-size('100svh'))))
    // After a turn the page can stand at its end, with nothing left to swipe.
    if(!folded&&view.scrollY>large)view.scrollTo(0,0)
    film.changed(true,!folded)
  }
  view.addEventListener('resize',fit)
  function fill(){
    whole=!whole
    root.classList.toggle('whole',whole)
    if(whole){fit();return}
    root.classList.remove('folded')
    view.scrollTo(0,0)
    film.changed(false,false)
  }
}
