import {render, view, type Art} from './board.ts'
import {bells, center, tower} from './geometry.ts'
import {hint} from './hint.ts'
import {CUP, MILL, legal, names, neighbors, ports, start, type Move, type State} from './puzzle.ts'
import {replay, route, sample, sequence, still, stops, total, transition, type Step} from './replay.ts'
import {Sound} from './sound.ts'

const element = (id: string) => document.getElementById(id)!
const button = (id: string) => element(id) as HTMLButtonElement
const game = element('game'), board = element('wheels'), canvas = document.querySelector('canvas')!
const c = canvas.getContext('2d', {alpha: false})!
const status = element('status'), seek = element('seek') as HTMLInputElement
const stop = element('stop') as HTMLSelectElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stacked = matchMedia('(max-aspect-ratio: 6/5)')
const now = () => performance.now()/1000
const arrows = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']
const dirs = ['up','right','down','left']
const cupTip = 'Tap the red marble to start.'
const sound = new Sound()
let art: Art
let camera = view(1,1,false)
let state = start
let history: State[] = [], resetBackup: State[] = []
let animation: Step | undefined, began = 0, raf = 0, origin = now()
let reviewing = false, seconds = 0, until = 0, clock = 0, hiddenAt = 0
let queuedTurns = 0, settling = false
const squares = names.map((name,i) => {
  const b = document.createElement('button')
  b.setAttribute('aria-label',name)
  b.dataset.place = String(i)
  b.disabled = true
  b.addEventListener('click',() => activate(i,b.matches(':focus-visible')))
  board.append(b)
  return b
})
// Pressing the illustrated bell itself also targets its adjacent blue wheel.
const chimes = bells.map((_,i) => {
  const b = document.createElement('button')
  b.tabIndex = -1
  b.setAttribute('aria-hidden','true')
  b.addEventListener('click',() => activate(i === 0 ? 0 : 8,false))
  board.append(b)
  return b
})

function layout() {
  const w = game.clientWidth, h = game.clientHeight
  const d = Math.min(devicePixelRatio, 2.5, 2380/Math.max(w,h))
  canvas.width = Math.max(1,Math.round(w*d))
  canvas.height = Math.max(1,Math.round(h*d))
  camera = view(canvas.width,canvas.height,stacked.matches)
  const k = w / camera.width
  squares.forEach((b,i) => {
    const [x,y] = center(i)
    b.style.width = Math.max(44,k*(i === CUP ? 59 : 77))+'px'
    b.style.height = Math.max(44,k*(i === MILL ? 151 : 59))+'px'
    b.style.left = ((i === MILL ? tower.x : x)-camera.left)*k+'px'
    b.style.top = (y - (i === MILL ? 51 : i === CUP ? 6 : 0) - camera.top)*k+'px'
  })
  chimes.forEach((b,i) => {
    b.style.width = b.style.height = Math.max(44,50*k) + 'px'
    b.style.left = (bells[i][0] - camera.left)*k + 'px'
    b.style.top = (bells[i][1] - 19 - camera.top)*k + 'px'
  })
  paint()
}
function message() {
  const n = history.length
  if (state.at === CUP) return cupTip
  if (state.at === MILL) return n === route.length ? 'The windmill is turning. You found the shortest route.' :
    'The windmill is turning. Can you do it in ' + route.length + ' moves?'
  if (state.at === 2 && state.bells === 3 && legal(state).includes(MILL)) return 'The bridge is clear. Tap the windmill to cross.'
  if (history[n-1]?.bells !== state.bells)
    return state.bells === 3 ? 'Both bells rang. The bridge is open.' : 'One latch opened. Ring the other bell.'
  if (n === 1) return 'Tap the marble to turn its wheel. Its neighbors turn the other way.'
  return legal(state).length === 1 ? 'No track connects here. Tap the marble to turn the gears.' :
    'Tap a lit wheel to roll, or the marble to turn again.'
}
function sync() {
  const options = legal(state), won = state.at === MILL
  game.toggleAttribute('data-won',won && !settling)
  button('undo').disabled = !history.length && !resetBackup.length
  button('reset').disabled = !history.length
  button('hint').disabled = won || settling
  button('watch').disabled = false
  if (!settling) status.textContent = message()
  chimes.forEach((b,i) => b.toggleAttribute('data-ready',options.includes(i ? 8 : 0)))
  element('count').textContent = history.length === 1 ? '1 move' : history.length + ' moves'
  squares.forEach((b,i) => {
    const here = i === state.at, ready = !won && (here || options.includes(i))
    b.disabled = won
    b.hidden = i === CUP && !here
    b.toggleAttribute('data-ready',ready)
    b.tabIndex = ready ? 0 : -1
    b.classList.remove('suggested')
    const action = i === CUP ? 'Release the red marble' :
      here ? 'Turn the ' + names[i] + ' wheel clockwise' :
      ready ? 'Roll to the ' + names[i] : names[i] + ', out of reach'
    const details = i < 9 ? '. Rails face ' + ports(i,state.wheels[i]).map(d => dirs[d]).join(', ') : ''
    b.setAttribute('aria-label',action + details)
  })
}

function take(move: Move, keyboard: boolean) {
  animation = transition(state,move)
  settling = !reduced.matches
  sound.action(animation,reduced.matches)
  began = now()
  history.push(state)
  state = animation.after
  resetBackup = []
  sync()
  if (keyboard) (state.at === MILL ? button('reset') : squares[state.at]).focus({preventScroll: true})
  if (reduced.matches) animation = undefined
  paint()
}
function activate(i: number, keyboard: boolean) {
  if (reviewing || !art || state.at === MILL) return
  const move = state.at === CUP && i === CUP ? 6 : i === state.at ? 'turn' : i
  if (animation && now()-began < animation.duration) {
    if (move === 'turn' && animation.move === 'turn') queuedTurns = Math.min(queuedTurns+1,3)
    return
  }
  if (!legal(state).includes(move)) {
    status.textContent = i === MILL && state.bells !== 3 ? 'Ring both bells before crossing.' :
      state.at === CUP ? cupTip : neighbors[state.at]?.includes(i) ?
        'Those rails don’t meet. Tap the marble to turn the gears.' : 'You can only roll to a wheel next to the marble.'
    return
  }
  take(move,keyboard)
}
function restore() {
  sound.clear()
  settling = false
  queuedTurns = 0
  animation = undefined
  sync()
  paint()
}
button('undo').onclick = () => {
  if (history.length) state = history.pop()!
  else if (resetBackup.length) {
    state = resetBackup.pop()!
    history = resetBackup
    resetBackup = []
  }
  restore()
}
button('reset').onclick = () => {
  resetBackup = [...history,state]
  history = []
  state = start
  restore()
}
button('hint').onclick = () => {
  const move = hint(state)
  if (move === undefined) return
  const target = move === 'turn' || state.at === CUP ? state.at : move
  squares[target].classList.add('suggested')
  status.textContent = state.at === CUP ? cupTip : move === 'turn' ? 'Tap the marble once to turn the gears.' :
    'Roll to the ' + names[move] + '.'
}
board.addEventListener('keydown',event => {
  if (event.ctrlKey || event.altKey || event.metaKey) return
  const d = arrows.indexOf(event.key)
  if (d < 0) return
  event.preventDefault()
  if (d === 1 && state.at === CUP) activate(CUP,true)
  else if (d === 1 && state.at === 2) activate(MILL,true)
  else if (neighbors[state.at]?.[d] >= 0) activate(neighbors[state.at][d],true)
  else status.textContent = 'There’s no wheel on that side.'
})
document.addEventListener('keydown',event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
  if (reviewing && event.key === 'Escape') button('back').click()
  else if (!reviewing && event.key.toLowerCase() === 'u') {
    button('undo').click()
    squares[state.at].focus({preventScroll:true})
  }
})

seek.max = String(total)
for (const s of stops) stop.add(new Option(s.name,String(s.time)))
function syncReplay() {
  const current = sequence.filter(s => seconds >= s.begin + s.duration - .00001).length
  const point = stops.findLast(s => seconds >= s.time - .00001)!
  stop.value = String(point.time)
  seek.value = String(seconds)
  seek.style.setProperty('--fill',(seconds/total*100)+'%')
  seek.setAttribute('aria-valuetext',point.name + ', move ' + current + ' of ' + route.length)
  element('step').textContent = current + ' / ' + route.length
  button('toggle').textContent = until ? 'Pause' : seconds >= total ? 'Replay' : 'Play all'
  button('prev').disabled = seconds <= 0
  button('advance').disabled = seconds >= total
  const label = until ? 'Playing' : seconds >= total ? 'Finished' : 'Paused'
  if (element('mode').textContent !== label) element('mode').textContent = label
}
function seekTo(t: number, end = 0) {
  seconds = t
  until = end
  sound.replay(t,end)
  clock = now() - seconds
  syncReplay()
  paint()
}
button('watch').onclick = () => {
  reviewing = true
  board.hidden = element('play').hidden = true
  element('review').hidden = false
  element('goal').textContent = 'Play the full route or follow it one stop at a time.'
  animation = undefined
  settling = false
  sync()
  queuedTurns = 0
  seekTo(0)
  button('advance').focus({preventScroll:true})
}
button('back').onclick = () => {
  sound.clear()
  reviewing = false
  board.hidden = element('play').hidden = false
  element('review').hidden = true
  element('goal').textContent = 'Roll the marble to both bells to open the bridge.'
  until = 0
  layout()
  button('watch').focus({preventScroll:true})
}
stop.onchange = () => seekTo(Number(stop.value))
seek.oninput = () => seekTo(seek.valueAsNumber)
button('prev').onclick = () => seekTo(stops.findLast(s => s.time < seconds - .001)?.time ?? 0)
button('toggle').onclick = () => seekTo(seconds >= total ? 0 : seconds, until ? 0 : total)
button('advance').onclick = () => seekTo(seconds,stops.find(s => s.time > seconds + .001)?.time ?? total)
button('sound').onclick = () => {
  sound.enabled = !sound.enabled
  const label = sound.enabled ? 'Mute sound' : 'Unmute sound'
  button('sound').setAttribute('aria-label', label)
  button('sound').title = label
  button('sound').toggleAttribute('data-muted',!sound.enabled)
  if (!sound.enabled) sound.clear()
  else if (reviewing && until) sound.replay(seconds,until)
}

function paint() {
  cancelAnimationFrame(raf)
  if (!art || document.hidden) return
  const t = now()
  if (reviewing) {
    if (until) {
      seconds = Math.min(until,t - clock)
      if (seconds >= until) until = 0
      syncReplay()
    }
    render(c,camera,art,replay(seconds,reduced.matches))
    if (until) raf = requestAnimationFrame(paint)
    return
  }
  const elapsed = t - began, time = reduced.matches ? 0 : t - origin
  if (animation && settling && (elapsed >= animation.duration || reduced.matches)) {
    settling = false
    sync()
  }
  if (animation && elapsed >= animation.duration && queuedTurns) {
    queuedTurns--
    take('turn',false)
    return
  }
  const frame = animation && !reduced.matches ? sample(animation,elapsed,time) : still(state,time)
  render(c,camera,art,frame,true)
  if (!reduced.matches && (time < 4 || animation && elapsed < animation.duration + (state.at === MILL ? 8 : 1.15)))
    raf = requestAnimationFrame(paint)
}

function load(src: string) {
  const image = new Image()
  image.src = src
  return image.decode().then(() => image)
}
Promise.all([load('/march/board.webp'),load('/january/plaster.webp')]).then(([image,plaster]) => {
  art = {board:image,plaster}
  origin = now()
  sync()
  layout()
  game.setAttribute('aria-busy','false')
  new ResizeObserver(layout).observe(game)
  reduced.addEventListener('change',() => {
    if (!reviewing && reduced.matches) restore()
    else paint()
  })
  function quiet() {
    sound.clear()
    queuedTurns = 0
    if (reviewing && until) seekTo(seconds)
  }
  window.addEventListener('blur',quiet)
  window.addEventListener('pagehide',quiet)
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) {
      quiet()
      hiddenAt = now()
      cancelAnimationFrame(raf)
    } else {
      const gap = hiddenAt ? now() - hiddenAt : 0
      clock += gap
      origin += gap
      began += gap
      hiddenAt = 0
      paint()
    }
  })
}).catch(() => {status.textContent = 'The board could not load. Reload to try again.'})
