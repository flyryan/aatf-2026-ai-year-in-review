// Runs in the hosted page before the film's own script is there. Whoever presses Play this
// early is heard: the button says so and goes on loading, and the player starts the film by
// itself. The sound is woken within the press, because phones don't let it start later on its own.
(()=>{
  // "Play the film" on AI News Daily leads to #play, and the film starts by itself, with #play&t=1213
  // where somebody left it. That counts for this one click: the address forgets it at once, before
  // anybody can reload, copy or keep it.
  const link=/^#play(&|$)/.test(location.hash),at=new URLSearchParams(location.hash.slice(1)).get('t')
  if(link)try{history.replaceState(history.state,'',location.pathname+location.search)}catch{/* It stays there. */}
  const button=document.getElementById('start'),sound=document.getElementById('soundtrack')
  button.disabled=false
  const press=by=>{
    button.dataset.pressed=by
    // Only the words. The player's progress bar may hang there already, and it names the button
    // anew when the film is ready.
    button.querySelector('.invitation').firstChild.data='Starting film'
    sound.play().catch(()=>{})
    sound.pause()
  }
  button.onclick=()=>{
    button.disabled=true
    press('')
  }
  // A second that the film doesn't have counts for nothing.
  if(link&&/^\d+(\.\d+)?$/.test(at)&&Number(at)>0&&Number(at)<Number(document.getElementById('position').max))button.dataset.at=at
  // The button stays: whoever presses it while the film loads has its sound for certain. Those who
  // ask for less motion start the film themselves.
  if(link&&!matchMedia('(prefers-reduced-motion:reduce)').matches)press('link')
  // If the film's script doesn't arrive, or the browser is too old to read it, it never runs, and
  // the page would wait for good. The browser says either just once, instead of running it, so a
  // script that is only slow changes nothing here. The words are the player's own (player.ts).
  const script=document.querySelector('script[type="module"]')
  const lost=()=>{
    document.body.classList.add('lost')
    button.querySelector('.invitation').textContent='Reload film'
    button.disabled=false
    button.onclick=()=>location.reload()
    document.getElementById('status').textContent='The film couldn’t load. Try reloading the page.'
  }
  const unread=e=>{if(e.filename===script.src&&e.error instanceof SyntaxError)lost()}
  script.onerror=lost
  script.onload=()=>window.removeEventListener('error',unread)
  window.addEventListener('error',unread)
})()
