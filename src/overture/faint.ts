// Safari paints a linear gradient at full strength when the opacity lies between about .00000003
// and .000014. A fade that passes through there flashes for a picture: a window turns white, water
// turns black. Nobody can see anything that faint, so for Safari it counts as nothing.
export const least=.00003
export const seen=(alpha:number)=>alpha>0&&alpha<least?0:alpha
// It also remembers a word it first wrote without visible ink, and leaves that word out from then on.
// So it is only asked for words that can be seen. A quarter of a step in 255 can't.
export const legible=.001

type Writer=(...args:unknown[])=>void
// A test, and an older Safari, may not have both kinds of canvas.
const canvases=()=>[typeof CanvasRenderingContext2D!=='undefined'&&CanvasRenderingContext2D,
  typeof OffscreenCanvasRenderingContext2D!=='undefined'&&OffscreenCanvasRenderingContext2D].filter(kind=>!!kind)
export function faintless(kinds:{prototype:object}[]=canvases()){
  for(const {prototype} of kinds){
    const own=Object.getOwnPropertyDescriptor(prototype,'globalAlpha')
    if(!own?.set||!own.configurable)continue
    const {set}=own,all=prototype as Record<string,Writer>&{globalAlpha:number}
    Object.defineProperty(prototype,'globalAlpha',{...own,set(this:unknown,alpha:number){set.call(this,seen(alpha))}})
    for(const name of ['fillText','strokeText']){
      const write=all[name]
      all[name]=function(this:typeof all,...args){if(this.globalAlpha>=legible)write.apply(this,args)}
    }
  }
}
