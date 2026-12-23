// On an iPhone Safari gives the full screen to a video, never to a page. So
// lend the film to the phone's own player: the canvas becomes its picture, and
// the soundtrack stays on the film's own element and clock. Wherever a page can
// fill the screen by itself (a Mac, an iPad, Android), none of this is used.
interface PhoneVideo extends HTMLVideoElement {
  webkitEnterFullscreen():void
  webkitExitFullscreen():void
  webkitDisplayingFullscreen:boolean
}
interface Film {
  playing():boolean
  muted():boolean
  toggle():void
  mute():void
  resize():void
  closed():void
  failed():void
}
// Ask what the browser can do, never what it is called or how big it is. An
// open folding phone looks like a small tablet.
export function fullscreenBy(view:Window&typeof globalThis){
  if(view.document.fullscreenEnabled)return 'page'
  return view.navigator.maxTouchPoints>1&&'webkitEnterFullscreen' in view.HTMLVideoElement.prototype&&
    'captureStream' in view.HTMLCanvasElement.prototype?'phone':undefined
}
// The player keeps a picture clear of the camera at either end of the screen,
// and shrinks one that asks for more. Give it the shape of what is left: beside
// the camera when wide, and as tall as Safari's own page gets when upright.
export function phonePicture([a,b]:number[],[w,h]:number[],notch:number,tallest:number){
  const long=Math.max(a,b),short=Math.min(a,b)
  let [x,y]=w>h?[long,short]:[short,long]
  // Folding a phone could leave the size of its other screen behind.
  if(x<w||y<h)[x,y]=[w,Math.max(h,tallest)]
  return w>h?[x-notch,y]:[x,Math.min(y,Math.max(h,tallest))]
}

export function phoneScreen(canvas:HTMLCanvasElement,film:Film,view=window){
  if(fullscreenBy(view)!=='phone')return
  let stage:HTMLElement|undefined,video:PhoneVideo|undefined,shown=false

  function fit(){
    const {paddingLeft,paddingRight}=view.getComputedStyle(stage!)
    // Open, a folding phone still gives the closed one's size as its screen.
    const [w,h]=phonePicture([view.outerWidth,view.outerHeight],[view.innerWidth,view.innerHeight],
      parseFloat(paddingLeft)+parseFloat(paddingRight),stage!.offsetHeight)
    canvas.style.width=w+'px'
    canvas.style.height=h+'px'
  }
  // The film's own resize comes next, and finds the canvas in its new shape.
  view.addEventListener('resize',()=>{if(shown)fit()})

  function close(){
    if(!video)return
    const old=video
    video=undefined
    shown=false
    for(const track of (old.srcObject as MediaStream).getTracks())track.stop()
    old.srcObject=null
    stage!.remove()
    canvas.style.width=canvas.style.height=''
    film.closed()
  }
  // The first frame is here, so there is a picture to show. Until then the page
  // stays in view, with its own line about the scene that is still loading.
  function enter(){
    try{
      video!.webkitEnterFullscreen()
      shown=true
    }catch{
      close()
      film.failed()
    }
  }
  // Compare the two instead of trusting the event. It arrives late, when the
  // film may have moved on. On its way out the player stops its picture. The
  // film doesn't stop for that: it plays on in the page.
  function heard(){
    if(!shown||!video!.webkitDisplayingFullscreen)return
    if(video!.paused===film.playing())film.toggle()
    if(video&&video.muted!==film.muted())film.mute()
  }
  function open(){
    // Like any video on the phone, it plays when it fills the screen.
    if(!film.playing())film.toggle()
    if(!film.playing())return
    stage=view.document.createElement('div')
    stage.style.cssText='position:fixed;inset:0 0 auto;height:100lvh;box-sizing:border-box;z-index:-1;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)'
    video=view.document.createElement('video') as PhoneVideo
    video.style.cssText='display:block;width:100%;height:100%'
    video.playsInline=true
    video.muted=film.muted()
    // Leaving for another app pauses the film. Don't float a still of it there.
    video.disablePictureInPicture=true
    video.addEventListener('loadedmetadata',enter,{once:true})
    video.addEventListener('webkitbeginfullscreen',()=>{fit();film.resize()})
    video.addEventListener('webkitendfullscreen',close)
    for(const event of ['play','pause','volumechange'])video.addEventListener(event,heard)
    video.srcObject=canvas.captureStream()
    stage.append(video)
    view.document.body.append(stage)
    video.play().catch(()=>{})
  }
  return {
    toggle(){
      if(video?.webkitDisplayingFullscreen)video.webkitExitFullscreen()
      else{close();open()}
    },
    // The film has started, stopped or ended by itself. A scene that is still
    // loading is none of these: the picture waits, and goes on by itself.
    follow(playing:boolean,ended:boolean){
      if(!video)return
      if(!shown){if(!playing)close()}
      else if(ended)video.webkitExitFullscreen()
      else if(playing===video.paused){
        if(playing)video.play().catch(()=>{})
        else video.pause()
      }
    }
  }
}
