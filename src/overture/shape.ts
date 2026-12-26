// Upright or wide. The player, the landing, the hall, its stations and the list of pictures
// that come ahead all ask here. If one of them asked for itself, a window that is almost square would
// get the pictures of one shape and the measures of the other, and the film would jump from
// one shape to the other in the middle. A square counts as upright. The width and the
// height, or the width by the height as one number.
export const upright=(w:number,h=1)=>w/h<1.01
// The same picture in fewer pixels. Rounding must not carry it over that limit.
export function fewer(w:number,h:number,k:number):[w:number,h:number]{
  const W=Math.round(w*k),H=Math.round(h*k),up=upright(w,h)
  return [W,upright(W,H)===up?H:H+(up?1:-1)]
}
