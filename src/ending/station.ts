import type {Surely} from './surely.ts'
import type {Group,Texture,WebGLRenderer,PerspectiveCamera,Matrix4} from 'three'
import type {Step} from '../overture/shaders.ts'
import type {StationId} from './timing.ts'
import type {Lights} from './world/light.ts'
import type {Air} from './world/air.ts'
import type {Line} from './world/line.ts'
import type {SendOptions} from './world/send.ts'

export type {Step}
export type Point=readonly [x:number,y:number,z:number]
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
  // 1 shows the colours as painted, with nothing of the lens. For a hand-over
  // from a painted picture.
  plain?:number
}
export interface Station{
  readonly group:Group
  // Build a little at a time. One small thing for each step.
  prepare():Generator<Step>
  // Somebody turned the tablet, and this shape needs other art: one small piece of
  // work for each call, and undefined once it is there. Goes on while paused, too.
  turn?(w:number,h:number):Step|undefined
  // For a station that keeps on the graphics card only what is seen soon. Is there what
  // this second shows? And one small step towards it, undefined once nothing is left to do.
  // Without motion the picture jumps from second `t` to second `next`. With `all` nothing is
  // given back: for a render job, which only waits before it starts.
  // `fresh` after a jump: then what follows at once has to be there as well, so that nobody
  // waits a second time.
  whole?(t:number,fresh?:boolean):boolean
  step?(t:number,next:number,all:boolean):Step|undefined
  // The camera in this station's own space, for any t.
  view(f:Frame):View
  update(f:Frame):void
  // What a screen reader hears while this station is on.
  readonly says:readonly (readonly [t:number,text:string])[]
  // Water, the climb of the year and the dawn can change the hall itself:
  // 1 is the plain hall, 0 hides its floor and haze.
  hall?(f:Frame):number
  // Seen from this many seconds before it begins (1.6 if left out), and until
  // this many after it ends. The camera only comes over at the boundary.
  readonly early?:number
  readonly late?:number
  // Without motion: from this second on, the picture of that second stands.
  readonly stills?:readonly (readonly [from:number,shows:number])[]
  // Where the red line comes in, and where it leaves for the next station. The
  // hall draws it in between: it is at `enter` at `until`, and sets out from
  // `leave` at `from`. Local space and time. `enters` and `leaves` are how wide it
  // is there, in metres, if a station draws it wider than the hall does (.017).
  // `takes` is for a painted place, where nothing of the hall stays: there the line runs into
  // `enter` with all it has, and its last bit is in after so many seconds more. `behind` is the
  // station's own line, which goes there too: the tail of it is in `place` at `at`, and in
  // `leave` `for` seconds later. `leans` is how hard it leans there. While the painting
  // `opens`, what stood before `line` in the hall goes and hides it no longer, and the hall
  // brings it to rest in the picture, whatever the camera does. `comes` is the side the line
  // comes from in the end, to the right and up in the picture.
  readonly red?:{enter?:Point,until?:number,enters?:number,takes?:number,opens?:readonly [from:number,to:number],comes?(w:number,h:number):readonly [x:number,y:number],
    leave?:Point,from?:number,leaves?:number,
    behind?:{readonly at:number,readonly for:number,readonly place:Point,readonly leans:number,readonly line?:Pick<Line,'root'|'through'>}}
  dispose():void
}
export interface Kit{
  // For whatever a place loads by itself. Lost on its way, it is asked for again.
  readonly surely:Surely
  readonly renderer:WebGLRenderer
  readonly camera:PerspectiveCamera
  // A picture under public/ending/<lane>/, decoded and ready.
  picture(path:string):Promise<HTMLImageElement>
  // The same as a texture on the graphics card: const map=yield* kit.texture(path)
  // It is sent in strips, one for each step, as the film before is still running.
  texture(path:string,o?:SendOptions):Generator<Step,Texture>
  // The same for a picture that is here already or a canvas painted once.
  send(image:HTMLImageElement|HTMLCanvasElement,o?:SendOptions):Generator<Step,Texture>
  // The finished film at any second of the live player's clock, drawn now.
  // One call for each frame at most. It holds display values: raw:true.
  film(seconds:number,w:number,h:number):Texture
  // Every lit pane lights the floor, the haze and the brass around it.
  readonly lights:Lights
  // What the shaders of the hall share: time, camera, lights.
  readonly air:Air
  // The hall from under the floor, drawn before the picture itself. A point p on
  // the floor finds its image at q.xy/q.w*.5+.5 with q=from*p. Linear light, with
  // mipmaps; `depth` is a plain depth buffer. It is drawn while the floor shows,
  // and in every frame whose update sets `wanted`.
  readonly mirror:{readonly picture:Texture,readonly depth:Texture,readonly from:Matrix4,wanted:boolean}
}
export type Make=(kit:Kit)=>Station
export type Makers=Record<StationId,Make>

// The landing plays on a canvas of its own, above the film's.
export interface LandingKit{
  readonly canvas:HTMLCanvasElement
  picture(path:string):Promise<HTMLImageElement>
  film(seconds:number,w:number,h:number):HTMLCanvasElement
  // Nothing follows: the film ends on this page.
  readonly alone?:boolean
  // Whether the film stands shortly before the landing. However long somebody has paused it there,
  // what is ready stays ready.
  soon?():boolean
}
export interface LandingFilm{
  // Built first is what second `t` shows.
  prepare(t?:number,early?:boolean):Generator<Step>
  // For a landing that keeps on the graphics card only what is seen soon. Is there what
  // this second shows? And one small step towards it, undefined once nothing is left to
  // do. While the landing is on, it takes these steps itself.
  whole?(t:number):boolean
  step?(t:number):Step|undefined
  // In how many seconds one sees what is left to do, once everything that is seen soon is there.
  grace?(t:number):number|undefined
  resize(w:number,h:number):void
  frameAt(t:number,low:boolean):void
  // What a screen reader hears, on the landing's own clock.
  readonly says?:Station['says']
  dispose():void
}
export type MakeLanding=(kit:LandingKit)=>LandingFilm
