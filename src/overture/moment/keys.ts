// The keys of a keyboard or headset, the lock screen and the tab's own small player. The browser
// already plays and pauses from there, and the player hears of it (player.ts). This adds the way
// through the film, and says what plays.
export interface Ways{story(way:1|-1):void,by(seconds:number):void,to(second:number):void}

export function session({story,by,to}:Ways){
  const keys=navigator.mediaSession
  if(!keys||!window.MediaMetadata)return ()=>{}
  // On the cover there is nothing to go through, and an open page beside the film has sounds of its own.
  const free=()=>document.body.dataset.state!=='poster'&&!document.querySelector('dialog[open]')
  const on=(name:MediaSessionAction,go:(d:MediaSessionActionDetails)=>void)=>{
    // Not every browser knows every key.
    try{keys.setActionHandler(name,d=>{if(free())go(d)})}catch{/* It has one key less. */}
  }
  on('previoustrack',()=>story(-1));on('nexttrack',()=>story(1))
  on('seekbackward',d=>by(-(d.seekOffset||10)));on('seekforward',d=>by(d.seekOffset||10))
  on('seekto',d=>{if(d.seekTime!==undefined)to(d.seekTime)})
  // A square picture: lock screens and cars have no room for a wide one. Without it, the picture people get with a link.
  const meta=(name:string)=>document.querySelector<HTMLMetaElement>('meta['+name+']')?.content
  const own=meta('name="film-square"'),wide=meta('property="og:image"')
  const src=own?new URL(own,location.href).href:wide&&location.origin+new URL(wide,location.href).pathname
  const artwork=src&&/^https?:$/.test(location.protocol)?[own?{src,sizes:'512x512',type:'image/jpeg'}:{src,sizes:'1200x630',type:'image/jpeg'}]:[]
  // One card for the whole film. With a new one for every story, Safari drops the picture and fetches it again under
  // the same number, and a car that has seen the empty card never asks for it again. So there is one, it is made
  // with its picture while the cover still stands, and after that only the words change.
  let card:MediaMetadata|undefined,told=''
  let says={title:'AATF’s 2026 AI Year in Review',artist:'AATF',album:''}
  const make=()=>{card??=keys.metadata=new MediaMetadata({...says,artwork})}
  if(artwork.length){
    const picture=new Image();picture.fetchPriority='low';picture.src=artwork[0].src
    picture.decode().then(make,make)
  }
  return (title:string,part:string)=>{
    if(told===title+part)return
    told=title+part
    says={title:title||'AATF’s 2026 AI Year in Review',artist:title?'AATF’s 2026 AI Year in Review':'AATF',album:part}
    if(card)Object.assign(card,says)
    // Whoever is faster than the picture gets the words with it, or alone if it takes too long.
    else setTimeout(make,artwork.length?2000:0)
  }
}
