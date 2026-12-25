// Runs in the hosted page before the film's own script is there. Whoever presses Play this
// early is heard: the button says so and goes on loading, and the player starts the film by
// itself. The sound is woken within the press, because phones don't let it start later on its own.
(()=>{
  const button=document.getElementById('start'),sound=document.getElementById('soundtrack')
  button.disabled=false
  button.onclick=()=>{
    button.disabled=true
    button.dataset.pressed=''
    // Only the words. The player's progress bar may hang there already, and it names the button
    // anew when the film is ready.
    button.querySelector('.invitation').firstChild.data='Starting film'
    sound.play().catch(()=>{})
    sound.pause()
  }
})()
