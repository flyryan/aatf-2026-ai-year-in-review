import type {Written} from './who.ts'

// What the desk around the town asks of the picture, and nothing else. The
// shell in open.ts owns every control, the sound and the clock. A Town owns
// the canvas, the camera and what is folded.
export type Tool='build'|'read'|'set'|'fold'
export type WordId='hill'|'house'|'light'|'rain'|'stop'|'road'|'bridge'|'school'|'shop'|'tree'|'moon'|'snow'
export type BuildingId='home'|'school'|'bakery'|'cottage0'|'cottage1'|'cottage2'|'cottage3'|'cottage4'|'cottage5'
export type PaperSize='letter'|'a4'
// A word in the typed line that the town can fold. from and to are offsets
// into the text exactly as it was typed.
export type Known={word:string,id:string,from:number,to:number}
// CSS pixels from the left and top of the canvas. The part no sheet covers.
export type Clear={left:number,top:number,width:number,height:number}
export type Picked={kind:'word',id:WordId}|{kind:'line',line:Written}|{kind:'building',id:BuildingId}

export interface Town{
  // No WebGL 2, or the graphics card has gone. The desk keeps the poem and
  // the story, and puts away every control that needs the picture.
  readonly flat:boolean
  // CSS size of the canvas and the pixel ratio to draw at. Keep the town in
  // the middle of clear, whatever covers the rest.
  resize(width:number,height:number,ratio:number,clear:Clear):void
  tool(name:Tool):void
  toggle(word:WordId,on:boolean):void
  // The whole line after every change. Returns the words that fold.
  typed(text:string):Known[]
  // Radians round the town and up from the page. Positive turn walks to the
  // right. Called for every move of a drag and every press of an arrow.
  orbit(turn:number,tilt:number):void
  // Above 1 comes closer. x and y are where the fingers or the wheel are.
  zoom(by:number,x?:number,y?:number):void
  // Read: hold the lens here. Without a point it rests in the middle of clear.
  lens(x?:number,y?:number):void
  // What is under this point, for the current tool. Without one, whatever the
  // lens or the middle of the picture is on. That is how the keyboard picks.
  pick(x?:number,y?:number):Picked|undefined
  // Lift a building off the town. k runs from 1, folded, to 0, flat.
  // No building puts it back.
  fold(id:BuildingId|undefined,k:number):void
  // One SVG document, sized in the paper's own units. See Printing below.
  print(id:BuildingId,paper:PaperSize):Promise<string>
  // Perform the poem with the words that are on. beat() is the only clock:
  // it follows the sound, or the wall clock when there is no sound.
  play(beat:()=>number):void
  // Hold one moment of the poem, while someone drags through it.
  seek(beat:number):void
  // Back to the finished town, where the words left it.
  stop():void
  // Every word on, nothing typed, nothing lifted, the camera where it began.
  reset():void
  // Reduced motion: no drift, no wind, and every fold is done at once.
  still(on:boolean):void
  // Nothing covers it and nobody has closed it. False stops the frame loop.
  awake(on:boolean):void
  dispose():void
}

export type Options={
  // A second canvas in a corner frame, only on show for Set. Draw the film's
  // own view here: its size is already set, in pixels, 16 by 9.
  film:HTMLCanvasElement
  reduced:boolean
  // Turns 'opus/writing-home.webp' into the file this build carries.
  url:(file:string)=>string
  // Once for every frame drawn, with the beat on show.
  frame:(beat:number)=>void
  // The graphics card has dropped the picture. The desk swaps in the still.
  lost:()=>void
}
// view.ts exports this as open. It resolves when the first frame is drawn.
export type OpenTown=(canvas:HTMLCanvasElement,options:Options)=>Promise<Town>

// Printing. The hosted film's policy is default-src 'self', so a page made
// from print() may not hold <style>, style="", data: or blob:. An <svg> with
// width and height in inches or millimetres, presentation attributes such as
// fill and stroke-width, and <image href> from url() prints the same way from
// the site and from the offline file.
