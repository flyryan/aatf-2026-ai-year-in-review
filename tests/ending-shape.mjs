// Upright or wide is decided in one place, src/overture/shape.ts. A window that is almost
// square once got the landing upright and the credits wide, and the film jumped.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {upright,fewer} from '../src/ending/shape.ts'
import {files,fits} from '../src/ending/files.ts'

test('a square and a little more is upright, everything wider is wide',()=>{
  for(const [w,h] of [[1080,1920],[390,844],[820,1180],[995,1000],[1000,1000],[1005,1000],[1009,1000]]){assert.ok(upright(w,h),w+'x'+h);assert.ok(upright(w/h),w+'x'+h)}
  for(const [w,h] of [[1010,1000],[1020,1000],[1024,768],[1920,1080],[844,390]]){assert.ok(!upright(w,h),w+'x'+h);assert.ok(!upright(w/h),w+'x'+h)}
})
test('drawn with fewer pixels, a picture keeps its shape',()=>{
  let moved=0
  for(let h=500;h<1500;h+=7)for(let w=Math.floor(h*1.005);w<=Math.ceil(h*1.015);w++)for(const k of [1,.93,.85,.7,.61,.5,.37]){
    const [W,H]=fewer(w,h,k)
    assert.equal(upright(W,H),upright(w,h),w+'x'+h+' at '+k)
    assert.equal(W,Math.round(w*k));assert.ok(Math.abs(H-Math.round(h*k))<=1);if(H!==Math.round(h*k))moved++
  }
  assert.ok(moved>0)
  for(const [w,h] of [[1920,1080],[1080,1920],[2560,1440],[1440,1080],[1000,1000],[390,844]])for(const k of [1,.75,.6,.5])assert.deepEqual(fewer(w,h,k),[Math.round(w*k),Math.round(h*k)])
})
test('the canvas is upright or wide just as its page is',()=>{
  // Playing, going on after a picture was saved, and the saved picture itself.
  const player=readFileSync('src/overture/player.ts','utf8')
  assert.match(player,/function fitting\(\)\{[^}]*\}=el\n[^}]*return fewer\(w,h,dpi\)/)
  assert.match(player,/\[width,height\]=fitting\(\)/);assert.match(player,/resize\(\.\.\.fitting\(\)\)/)
  assert.match(readFileSync('src/overture/moment/still.ts','utf8'),/return fewer\(w,h,/)
  for(const [w,h,ratio] of [[812,804,2],[491,486,1.25]]){
    const k=Math.min(2,ratio,2160/Math.max(w,h),Math.sqrt(2550000/w/h))
    assert.notEqual(upright(Math.round(w*k),Math.round(h*k)),upright(w,h));assert.equal(upright(...fewer(w,h,k)),upright(w,h))}
})
test('ahead come the pictures of the shape that will be shown',()=>{
  const names=Object.values(files).flat()
  for(const aspect of [.46,.75,.999,1,1.005,1.0099,1.01,1.02,1.33,1.78,2.16]){
    const own=upright(aspect)?/open\/tall-|dawn\/tall|films\/(score|town)-phone/:/open\/wide-|dawn\/wide|films\/(score|town)-wide/,not=upright(aspect)?/open\/wide-|dawn\/wide|films\/(score|town)-wide/:/open\/tall-|dawn\/tall|films\/(score|town)-phone/
    const come=names.filter(n=>fits(n,aspect))
    assert.deepEqual(come.filter(n=>not.test(n)),[],'at '+aspect);assert.equal(come.filter(n=>own.test(n)).length,names.filter(n=>own.test(n)).length,'at '+aspect)
  }
})
// Only the swirl turns by itself: its words and its player at .85, both together. And where the
// hand rests there while one reads the note depends on whether the picture is higher than wide:
// at 900x1000 the place of the wide layout lies in the red circle, that of the upright one beside it.
const known=[['swirl/player.ts','high=x.W<x.H']]
const side='(?:\\b[wW]|\\b[wW]idth|(?:client|offset|inner|natural)Width)\\b',up='(?:[hH]|[hH]eight|(?:client|offset|inner|natural)Height)\\b',path='(?:[\\w$]+\\.)*',is=' ?[<>]=? ?',one='1(?:\\.0\\d*)?(?![.\\d])'
const own=new RegExp([side+is+path+up+'(?! ?\\*(?! ?1\\.0))','\\b'+up+is+path+side,'(?:\\b[wW]|[wW]idth) ?/ ?'+path+up+is+one,'\\b(?:aspect|ratio|shape)'+is+one,'size\\.value\\.x'+is,'orientation'].join('|'))
test('the search below finds every way to ask, and nothing harmless',()=>{
  const asks=['w<h','f.w<f.h','h>w','w > h','h<w','w<=h','w>=h','w/h<1','w/h>1','w/h>=1.01','aspect<1','aspect>1','ratio<1','this.shape<1','W<H','x.W<x.H','size.value.x<size.value.y','c.width>c.height','this.kit.renderer.domElement.width<this.kit.renderer.domElement.height','clientWidth<clientHeight','innerHeight>innerWidth','innerWidth/innerHeight<1','c.width/c.height<1','w<h*1.01',"matchMedia('(orientation:portrait)')"]
  assert.deepEqual(asks.filter(a=>!own.test(a)),[])
  assert.deepEqual(['if(a<1)','a>=1?1:a','i<w','a<1.&&b','w<h*2','w<h*.85','alpha<1','ratio<1.33','w/h<1.6','w<600','x<w','row<h'].filter(a=>own.test(a)),[])
})
test('no other part of the ending asks whether a picture is wider than high',()=>{
  const wrong=readdirSync('src/ending',{recursive:true}).filter(f=>f.endsWith('.ts')&&f!=='shape.ts').flatMap(f=>readFileSync('src/ending/'+f,'utf8').split('\n').map((l,i)=>[f+':'+(i+1),known.reduce((l,[of,ask])=>of===f?l.replace(ask,''):l,l)]).filter(([,l])=>own.test(l)))
  assert.deepEqual(wrong,[])
})
