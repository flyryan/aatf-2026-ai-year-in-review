import {Vector2,Vector3} from 'three'
import type {Lights} from './light.ts'

// Uniforms that every shader in the hall shares. One object, one value.
export interface Air{
  now:{value:number}
  eye:{value:Vector3}
  size:{value:Vector2}
  // Half the height of the picture at one metre: turns metres into pixels.
  reach:{value:number}
  // The lens, for small lights that blur themselves: focus, aperture.
  sharp:{value:Vector2}
  dusk:{value:number}
}
export const air=():Air=>({now:{value:0},eye:{value:new Vector3()},size:{value:new Vector2(1,1)},
  reach:{value:1},sharp:{value:new Vector2(4,.02)},dusk:{value:0}})
export const lighting=(lights:Lights,a:Air)=>({...lights.uniforms,dusk:a.dusk,now:a.now,eye:a.eye})
