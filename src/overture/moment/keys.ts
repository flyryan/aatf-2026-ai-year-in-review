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
  // The page's own picture, at the address where this release has it.
  const cover=document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content
  const artwork=cover&&/^https?:$/.test(location.protocol)?[{src:location.origin+new URL(cover,location.href).pathname,sizes:'1200x630',type:'image/jpeg'}]:[]
  let told=''
  return (title:string,part:string)=>{
    if(told===title+part)return
    told=title+part
    keys.metadata=new MediaMetadata({title:title||'AATF’s 2026 AI Year in Review',artist:title?'AATF’s 2026 AI Year in Review':'AATF',album:part,artwork})
  }
}
