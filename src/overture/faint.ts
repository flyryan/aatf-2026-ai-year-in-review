// Safari paints a linear gradient at full strength when the opacity lies between about .00000003
// and .000014. A fade that passes through there flashes for a picture: a window turns white, water
// turns black. Nobody can see anything that faint, so for Safari it counts as nothing.
export const least=.00003
export const seen=(alpha:number)=>alpha>0&&alpha<least?0:alpha

export function faintless(kinds:{prototype:object}[]=[CanvasRenderingContext2D,...typeof OffscreenCanvasRenderingContext2D==='undefined'?[]:[OffscreenCanvasRenderingContext2D]]){
  for(const {prototype} of kinds){
    const own=Object.getOwnPropertyDescriptor(prototype,'globalAlpha')
    if(!own?.set||!own.configurable)continue
    const {set}=own
    Object.defineProperty(prototype,'globalAlpha',{...own,set(this:unknown,alpha:number){set.call(this,seen(alpha))}})
  }
}
