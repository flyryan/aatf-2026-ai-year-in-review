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
const range=month=>{
  const css=readFileSync(new URL(`../src/${month}/${month}.css`,import.meta.url),'utf8')
  return [...css.matchAll(/\(min-width:(\d+)\.02px\) and \(max-width:(\d+)px\)/g)].map(m=>m.slice(1).map(Number))
}
// December's sheet has a second one, for the ending behind the twelve months.
const [november]=range('november'),[december,ending]=range('december')

test('An iPhone Duo folded on its side keeps Play and the mark off the picture',()=>{
  for(const height of [368,407]){
    const {left,width}=picture(594,height)
    assert(left>=68-1e-6,`${left} points beside the picture at 594x${height}`)
    assert.equal(Math.round(width),458)
  }
})
test('The film draws the cover as narrow as the style sheets expect, on every such page',()=>{
  assert.equal(november[1],december[0])
  for(const [months,from,to] of [[11,...november],[12,...november],[12,...december],[13,575,november[1]],[13,...ending]]){
    assert(from<to)
    // The rules hold while the page is wider than 28 to 25.
    for(let width=from+1;width<=to;width++)for(let height=200;height*28<width*25;height++){
      const film=picture(width,height,months),page=Math.min(width-136,(height-88)*1.79167)
      assert(Math.abs(film.width-page)<.01,`${months} months at ${width}x${height}: ${film.width}, the page expects ${page}`)
      assert(film.left>=68-1e-6)
    }
  }
})
test('Where the links take two rows, the picture makes room for both',()=>{
  // The narrowest pages at which each number of links still fits one row.
  for(const [months,to] of [[11,495],[12,549],[13,575]])for(const width of [320,400,401,480,to]){
    const height=Math.round(width*.6),film=picture(width,height,months),page=Math.min(width-136,(height-132)*1.79167)
    assert(Math.abs(film.width-page)<.01,`${months} links at ${width}x${height}: ${film.width}, the page expects ${page}`)
  }
})
test('Phones, tablets and desktops keep their picture',()=>{
  const wide=(w,h)=>Math.min(w,h*(h<=440&&w>h?1.23:1.3688))
  for(const [w,h] of [[1180,688],[820,1048],[951,585],[951,621],[669,867],[669,903],[382,580],[382,619],[402,714],[402,754],[874,292],[874,402],[1920,1080],[1440,900]])
    assert(Math.abs(picture(w,h).width-wide(w,h))<1e-6,`${w}x${h}`)
  // Fewer months, a wider or a taller page: Play and the mark stand below.
  const [,end]=november,[,last]=december
  for(const [w,h,months] of [[594,407,10],[end+1,400,11],[last,500,11],[last+1,500,12],[700,500,12],[last,Math.ceil(last*25/28),12]])
    assert(Math.abs(picture(w,h,months).width-wide(w,h))<1e-6,`${months} months at ${w}x${h}`)
})
