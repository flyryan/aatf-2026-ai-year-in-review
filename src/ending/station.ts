import type {Group,Texture,WebGLRenderer,PerspectiveCamera} from 'three'
import type {Step} from '../overture/shaders.ts'
import type {StationId} from './timing.ts'

// The contract between the hall and its stations. Metres, floor at y=0,
// x right, y up. A visitor arrives at the origin and looks along -z.
export interface Frame{
  // Seconds since this station began. Negative while the camera approaches,
  // beyond `lasts` while it leaves.
  t:number
  lasts:number
  // The clock of the whole credits.
  time:number
  w:number
  h:number
  phone:boolean
  low:boolean
}
export interface View{
  position:[number,number,number]
  target:[number,number,number]
  fov:number
  roll?:number
  // Distance that is sharp, and how soft the rest may get (0 to 1).
  focus?:number
  blur?:number
}
export interface Station{
  readonly group:Group
  // Build a little at a time. One small thing for each step.
  prepare():Generator<Step>
  // The camera in this station's own space, for any t.
  view(f:Frame):View
  update(f:Frame):void
  // What a screen reader hears while this station is on.
  readonly says:readonly (readonly [t:number,text:string])[]
  // Water, the climb of the year and the dawn can change the hall itself:
  // 1 is the plain hall, 0 hides its floor and haze.
  hall?(f:Frame):number
  dispose():void
}
export interface Kit{
  readonly renderer:WebGLRenderer
  readonly camera:PerspectiveCamera
  // A picture under public/ending/<lane>/, decoded and ready.
  picture(path:string):Promise<HTMLImageElement>
  // The finished film at any second of the live player's clock, drawn now.
  // One call for each frame at most.
  film(seconds:number,w:number,h:number):Texture
  // Panes, the red line, handwriting and labels: see src/ending/world/.
}
export type Make=(kit:Kit)=>Station
export type Makers=Record<StationId,Make>
