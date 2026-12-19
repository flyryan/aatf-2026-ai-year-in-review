// Run with Node before tools/thames-blender.py. Use the browser's exact
// projection and transforms for a frame-by-frame comparison in Blender.
import {PerspectiveCamera} from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {cameraAt,dart,wing,pierX,slab,deckHalfWidth} from '../src/september/crossing.ts'

const camera=new PerspectiveCamera()
const fps=30,lead=3.1,width=960,height=540
const frames=[]
for(let i=0;i<=Math.round(fps*(lead+8.2));i++){
  const t=i/fps-lead
  const {center,water}=cameraAt(camera,width,height,t)
  const glider=dart(t)
  frames.push({t,eye:camera.position.toArray(),look:camera.quaternion.toArray(),
    lens:12/Math.tan(camera.fov*Math.PI/360),shift:[(.5-center)*width/height,water-.5],
    paper:glider.position.toArray(),point:glider.rotation.toArray()})
}
const dir='working/september/blender'
await mkdir(dir,{recursive:true})
await writeFile(dir+'/thames.json',JSON.stringify({width,height,fps,lead,wing,pierX,slab,deckHalfWidth,frames}))
