import layers from '../../art/september/layers.json' with {type:'json'}
import {loadCels} from '../overture/stream.ts'
import type {August} from '../august/reel.ts'
import type {Plates} from './feature.ts'
import type {C} from '../overture/paint.ts'

export type Art=Record<string,HTMLImageElement>&Plates&August['playset']&{clinic:HTMLImageElement}
export type Shot=(c:C,w:number,h:number,t:number,a:Art,low:boolean)=>void
export const rooms=()=>loadCels('september',[...layers.sets,...layers.cels])
