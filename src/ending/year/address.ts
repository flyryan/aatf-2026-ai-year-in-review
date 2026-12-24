import {addressOver,type Box} from './signs.ts'
import {addressOnCard} from '../names/cards.ts'
import {lasts} from './time.ts'
export type {Box}
// The address in the picture, for a real link over it. `t` counts from the
// start of `year` and runs on through `names`. Middle and size as parts of the
// picture; nothing while the address is not there to be read.
export const addressAt=(t:number,w:number,h:number):Box|undefined=>t<lasts?addressOver(t,w,h):addressOnCard(t-lasts,w,h)
