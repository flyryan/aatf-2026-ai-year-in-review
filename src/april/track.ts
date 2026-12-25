import {type C,ease,spot,paint} from '../overture/paint.ts'
import {type Frame,dolly,lens} from '../march/camera.ts'
import {harborCamera} from '../march/harbor.ts'
import {game} from '../windmill/draw.ts'
import {desktop} from '../windmill/board.ts'
import {backEdge} from './bench.ts'
import {panEnd} from './timing.ts'
import {whole} from '../stage/whole.ts'

export type Board={board:HTMLImageElement,plaster:HTMLImageElement}
export {panEnd}
export const sketchStart=1.12

// Each prop has fixed coordinates on the bench. The lens travels;
// the little island, its shadow and the butterfly stay on the wood.
export function onTable(f:Frame,x:number,y:number,s:number):Frame{
  return {...f,left:x+s*f.left,top:y+s*f.top,width:s*f.width}
}
export function inDrawing(f:Frame,x:number,y:number,s:number):Frame{
  return {...f,left:(f.left-x)/s,top:(f.top-y)/s,width:f.width/s}
}
export function panToKey(end:Frame,t:number){
  const from=harborCamera(end.w,end.h,11)
  // Ease into the move, stay wide while both props are in the shot,
  // and settle on the key before bringing in the first line of April.
  const u=ease(0,panEnd,t)
  const k=u+.039*Math.sin(2*Math.PI*u)
  const s=.87*end.width/from.width
  const x=end.left-s*1001,y=backEdge(x+s*570)-12*s
  const start=onTable(from,x,y,s)
  const camera=dolly(start,end,618,427,k)
  const pull=camera.width*.457*4*k*(1-k)
  camera.width+=pull
  camera.left-=pull*.324
  camera.top-=pull*.329*end.h/end.w
  return {k,camera,board:inDrawing(camera,x,y,s)}
}

// The sketch lies just beyond the lower edge of the close-up. Aim
// slightly to the right of the key. After the move, the same transform
// keeps the grain still relative to the pencil during the slow push.
export function panToPaper(before:Frame,sketch:Frame,base:Frame,t:number){
  const s=.89*before.width/base.width
  const x=before.left+.22*before.width-s*base.left
  const y=Math.max(538-s*base.top,before.top+before.width*before.h/before.w+16)
  const target=onTable(sketch,x,y,s)
  if(t>=sketchStart)return {camera:target,paper:sketch}
  const camera=dolly(before,target,646,548,ease(0,sketchStart,t))
  return {camera,paper:inDrawing(camera,x,y,s)}
}

// Follow the outline of the brass corners and the bottom of the box.
// Waves continue under the wheels. The marble stays at its first stop.
const rim='M367 339 Q365 332 376 323L396 300L403 297L554 122L554 117L579 92Q584 87 595 90L954 165Q970 167 968 180L966 211L962 217L965 220L961 253L833 477L833 485L806 529Q803 535 792 532L385 416Q377 415 377 407L373 374Z'
export function passBoard(c:C,move:ReturnType<typeof panToKey>,t:number,g:Board,ground:C){
  const {board,k}=move
  if(board.left>978)return
  const room=ease(.015,.37,k)
  game(c,board,g,'march',11+t,false,{surface(){
    const ctx=c,im=g.board,f=board
    if(!room){desktop(ctx,im,f);return}
    if(room<1){
      // Composite the whole tabletop once, including its outer shadow.
      const layer=ground.canvas
      if(layer.width!==f.w||layer.height!==f.h){layer.width=f.w;layer.height=f.h}
      ground.save();lens(ground,f);desktop(ground,im,f);ground.restore()
      ctx.save();ctx.resetTransform();ctx.globalAlpha*=1-room
      ctx.drawImage(layer,0,0)
      ctx.restore()
      whole(ctx)
    }
    ctx.save()
    // The pool of lamplight extends beyond the brass frame, especially
    // on phones. Let it recede before we stop drawing the island.
    ctx.globalAlpha*=room*(1-ease(632,978,board.left))
    spot(ctx,592,363,453,227,'#14090bce','#160806ae','#19090400')
    paint(ctx,'M374 361L882 452L804 532Q781 557 715 559L255 452Z','#260f0b55')
    ctx.globalCompositeOperation='screen'
    spot(ctx,809,134,478,258,'#ffc77156','#cf751327','#b5620000')
    ctx.restore()
    ctx.save()
    ctx.clip(new Path2D(rim))
    ctx.drawImage(im,0,0,1000,562.5)
    ctx.restore()
  }})
}
