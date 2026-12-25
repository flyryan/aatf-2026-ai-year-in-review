import {prepareGame} from '../march/play.ts'
import {listeningRoom} from '../astra/score/credits.ts'
import {joined} from '../ending/join.ts'
import {excerpt} from '../november/feature.ts'
import {December} from './reel.ts'
import {descriptions} from './copy.ts'

// Everything from January on. The cover and the look back at last year don't need it, so
// the site has it in a script of its own, which arrives while they are on the screen.
export async function months(canvas:HTMLCanvasElement){
  const december=await December.load(canvas),whole=joined(canvas,december)
  prepareGame(december.playset)
  listeningRoom()
  await whole.ready
  return Object.assign(whole.film,{excerpt,descriptions})
}
