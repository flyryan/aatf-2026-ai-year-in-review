import type {Shot} from './art.ts'
import {orbit,tab} from './bindings.ts'
import {cases} from './cases.ts'
import {monograph} from './monograph.ts'
import {wake,flash} from './resonance.ts'
import {reflections} from './margins.ts'
import {lift} from './postcard.ts'
import {silk,pennant} from './ribbons.ts'
export {hall,binding} from './bindings.ts'

const scene:Shot=(c,w,h,t,a)=>{
  const cam=orbit(w,h,t)
  const list=cases(c,cam,a.shelf)
  wake(c,cam,list)
  if(cam.reaction){
    for(const {v,k} of list){
      if(v.index<0)continue
      const a=pennant(v.index,t,0)
      if(a.out)silk(c,v.index,t,tab(cam,v,a.wind),k)
    }
  }else monograph(c,cam)
  reflections(c,cam,list)
  flash(c,cam)
  if(!cam.reaction)lift(c,cam)
}
export const eth:Shot=scene
export const archive:Shot=scene
