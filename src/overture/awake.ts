// The film is a drawing and a sound. A phone sees no video playing, so it dims
// and then locks in the middle of a chapter. Ask it to stay awake while the
// film runs, and only then. A phone may say no (Low Power Mode does): the film
// plays on, and we ask again the next time it starts or the page comes back.
export function screenKeeper(wakeLock:WakeLock|undefined=navigator.wakeLock,page:Document=document){
  let playing=false,asking=false,lock:WakeLockSentinel|undefined
  async function ask(){
    if(!wakeLock||!playing||lock||asking||page.hidden)return
    asking=true
    try{
      const given=await wakeLock.request('screen')
      // Paused while the phone was making up its mind.
      if(!playing)given.release().catch(()=>{})
      else{
        lock=given
        // The system can take it back at any time, and always does when the
        // page is hidden. Wait a moment, so a refusal never becomes a loop.
        given.addEventListener('release',()=>{
          if(lock!==given)return
          lock=undefined
          setTimeout(ask,1000)
        })
      }
    }catch{/* The screen sleeps as usual. */}
    asking=false
  }
  page.addEventListener('visibilitychange',ask)
  return (now:boolean)=>{
    playing=now
    if(now){void ask();return}
    const held=lock
    lock=undefined
    held?.release().catch(()=>{})
  }
}
