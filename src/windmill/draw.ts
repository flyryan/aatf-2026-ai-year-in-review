import {type C} from '../overture/paint.ts'
import {type Frame} from '../march/camera.ts'
import {type Art,render} from './board.ts'
import {tapHighlight} from './guide.ts'
import {type Chapter,position,contact} from './film.ts'

export function game(c:C,f:Frame,art:Art,chapter:Chapter,t:number,low=false,options:Parameters<typeof render>[5]={}){
  const state=position(chapter,t,low)
  const tap=!low&&contact(chapter,t)
  const move=state.move??(tap?tap.step.move:undefined)
  // A connected rail glows from the press until the glass seats.
  render(c,f,art,state,false,{...options,track:typeof move==='number'?move:undefined})
  if(tap)tapHighlight(c,f,tap.step,tap.phase)
  return state
}
