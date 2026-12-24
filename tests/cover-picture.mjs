import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.Path2D??=class{addPath(){}}
const {Article}=await import('../src/previously/article.ts')

// Where the film draws the cover's picture on a page of this size, in points.
function picture(width,height,months=12,t=-1){
  Object.assign(globalThis,{innerWidth:width,
    matchMedia:()=>({matches:height<=440&&width>height}),
    document:{getElementById:()=>({childElementCount:months})}})
  const film={art:{'happy-new-year':{naturalWidth:1720,naturalHeight:960}},calendar:{draw(){}}},dpi=2
  let x,scale
  const paint={save(){},restore(){},fillRect(){},drawImage(){},translate(a){x=a},scale(a){scale=a},
    createLinearGradient:()=>({addColorStop(){}})}
  Article.prototype.poster.call(film,paint,width*dpi,height*dpi,t,false)
  return {left:x/dpi,width:scale*1720/dpi}
}
// Low and narrow pages have no room under the picture for Play and TrendAI's
// mark. The style sheets put them beside it, and count on 68px on each side.
const css=readFileSync(new URL('../src/november/november.css',import.meta.url),'utf8')
const [from,to]=css.match(/\((\d+)px < width <= (\d+)px\)/).slice(1).map(Number)

test('An iPhone Duo folded on its side keeps Play and the mark off the picture',()=>{
  for(const height of [368,407]){
    const {left,width}=picture(594,height)
    assert(left>=68-1e-6,`${left} points beside the picture at 594x${height}`)
    assert.equal(Math.round(width),458)
  }
})
test('The film draws the cover as narrow as the style sheet expects, on every such page',()=>{
  assert(from<to)
  for(let width=from+1;width<=to;width++)for(const height of [320,368,407,460,Math.floor(width/1.13)])
    assert(picture(width,height).left>=68-1e-6,`${width}x${height}: ${picture(width,height).left}`)
})
test('Phones, tablets and desktops keep their picture',()=>{
  const wide=(w,h)=>Math.min(w,h*(h<=440&&w>h?1.23:1.3688))
  for(const [w,h] of [[1180,688],[820,1048],[951,585],[951,621],[669,867],[669,903],[382,580],[382,619],[402,714],[402,754],[874,292],[874,402],[1920,1080],[1440,900]])
    assert(Math.abs(picture(w,h).width-wide(w,h))<1e-6,`${w}x${h}`)
  // The page of ten chapters had no such layout above 550px.
  assert(Math.abs(picture(594,407,10).width-407*1.23)<1e-6)
})
