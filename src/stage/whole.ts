// Chrome's graphics card lays the picture down in several passes. A new one begins after
// a blurred shadow, a picture from another canvas, some blend modes, or thousands of
// drawings. A pass covers only the rectangle around everything drawn in it. On some cards
// that rectangle lands a fraction of a point out of place, and its edge stays behind as a
// thin straight line across fur, paper or sky.
// Two points in opposite corners, with nothing in them, make the pass cover the whole
// picture. Call this right after the drawing that begins a new pass, outside of any clip.
type C=CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D
export function whole(c:C){
  const {width,height}=c.canvas
  c.save();c.resetTransform()
  c.globalAlpha=1;c.globalCompositeOperation='lighter';c.shadowColor='#0000'
  c.fillStyle='#00000001'
  c.fillRect(0,0,1,1);c.fillRect(width-1,height-1,1,1)
  c.restore()
}
