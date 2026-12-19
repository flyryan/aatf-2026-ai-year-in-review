import {mountGame} from '../../src/windmill/play.ts'

function load(src: string) {
  const image = new Image()
  image.src = src
  return image.decode().then(() => image)
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
Promise.all([load('/march/board.webp'),load('/january/plaster.webp')]).then(([board,plaster]) => {
  const game = mountGame(document,{board,plaster},()=>reduced.matches)
  game.show(true)
  reduced.addEventListener('change',game.updateMotion)
}).catch(e => {
  document.body.textContent = 'The board could not load. Reload to try again.'
  console.error(e)
})
