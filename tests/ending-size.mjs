import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {start,landing} from '../src/ending/timing.ts'

// The landing shows the film itself once more, small, and the film draws that on its own canvas.
// Whoever goes back from there gets it in its full size, wherever he goes. Without a browser.
const canvas=()=>{const c={width:1902,height:1341,style:{},hidden:false,dataset:{},classList:{add(){}},setAttribute(){},after(){},remove(){},getContext:()=>pen,addEventListener(){},dispatchEvent(){}},pen={canvas:c,clearRect(){}};return c}
Object.assign(globalThis,{window:{},innerWidth:1376,innerHeight:970,location:{search:'',hash:'',href:'https://film.test/'},HTMLCanvasElement:class{},HTMLImageElement:class{},Path2D:class{ellipse(){} moveTo(){} lineTo(){} closePath(){} arc(){} rect(){} addPath(){} quadraticCurveTo(){} bezierCurveTo(){}},
  document:{baseURI:'https://film.test/',createElement:canvas,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],styleSheets:[],fonts:Object.assign([],{load:async()=>[]})}})
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {Ending}=await server.ssrLoadModule('/src/ending/reel.ts')
function ending(){
  const screen=canvas(),sizes=[],film=new Ending(screen,{resize(w,h){sizes.push(w+'x'+h);screen.width=w;screen.height=h},frameAt(){},prepareNext(){}})
  film.hurry=async()=>{};film.there=()=>true
  film.first={frameAt(){film.film(1700,951,671)},resize(){},dispose(){}}
  film.resize(1902,1341);sizes.length=0
  return {film,screen,sizes}
}
test('the look back at the year has its full size again after the landing',()=>{
  const {film,screen,sizes}=ending()
  film.frameAt(start+4);assert.equal(screen.width,951)
  film.leave();assert.deepEqual([screen.width,screen.height],[1902,1341])
  // It is asked before every picture of the look back. A canvas that is set again is wiped.
  film.leave();film.leave();assert.deepEqual(sizes,['951x671','1902x1341'])
})
test('while the ending plays, the canvas keeps the size that the landing gave it',()=>{
  const {film,screen,sizes}=ending()
  for(let t=start-1;t<start+landing;t+=.5)film.frameAt(t)
  assert.deepEqual(sizes,['951x671']);assert.equal(screen.width,951)
  film.frameAt(start-1);assert.equal(screen.width,1902)
})
