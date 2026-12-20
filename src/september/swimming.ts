import {ease,windowed} from '../overture/paint.ts'
import {travel} from './camera.ts'

// The whale keeps swimming in the sky. The head leads the stroke, the
// shoulders roll, and the flukes follow the tail stock a little later.
// This flight crosses the lens before the camera cranes up to the station.
export function swim(t:number){
  const x=travel(t,[[6,521],[7.86,603],[9.61,650],[10.64,692],[11.31,795],
    [11.89,975],[12.57,1272],[13.34,1650],[15.6,3310]])
  const y=travel(t,[[6,616],[6.97,501],[7.83,352],[8.77,253],[9.68,229],
    [10.49,213],[11.33,235],[12.06,214],[12.97,135],[15.6,-215]])
  const size=travel(t,[[6,.58],[7.61,.735],[10.58,.98],[11.41,1],[12.5,1.08],[13.66,1.12]])
  const pitch=travel(t,[[6,-.25],[7.81,-.197],[8.97,.031],[9.94,-.012],
    [10.96,.146],[11.52,.062],[12.11,-.048],[12.92,.092],[13.7,.04]])
  const phase=(t-7.91)*2.46+1.07*ease(10.32,12.54,t)
  const push=ease(10.3,11.65,t)
  const fluke=(.198+.183*push)*Math.sin(phase-.8)
  const fin=(.16+.091*push)*Math.sin(phase+.57)
  return {x,y,size,pitch,fluke,fin,phase,push}
}
export type Stroke=ReturnType<typeof swim>

// The reflection hinges on the same moving contact line as the foam.
// The horizon slides down the frame when the camera pitches skyward.
export const waterline=(t:number)=>411+travel(t,[[7.52,0],[8.44,6],[9.44,19],[10.45,74]])
export const crest=(x:number,t:number)=>waterline(t)+2.8*Math.sin(x*.116+t*10)+1.7*Math.cos(x*.254-t*8)
export const reflection=(t:number)=>windowed(t,6.72,7.6,9.17,10.33)
