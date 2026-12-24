import test from 'node:test'
import assert from 'node:assert/strict'
import {below,wholePage} from '../src/overture/whole-page.ts'

// Just enough of a phone's browser: bars that only a swipe folds away.
function phone({page=false,touch=5,home=false,folds=true}={}){
  const classes=new Set(),vars={},units={'100svh':585,'100lvh':621,'calc(100lvh - 100svh)':folds?36:0,'env(safe-area-inset-bottom)':34}
  const root={
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c)},
    style:{setProperty(name,value){vars[name]=value}}
  }
  const seen=[]
  const view=Object.assign(new EventTarget(),{
    outerWidth:951,outerHeight:669,innerWidth:951,innerHeight:585,scrollY:0,
    navigator:{maxTouchPoints:touch,standalone:home},
    scrollTo(x,y){view.scrollY=y;view.dispatchEvent(new Event('scroll'))},
    ResizeObserver:class{constructor(f){this.f=f}observe(){seen.push(this)}disconnect(){seen.splice(seen.indexOf(this),1)}},
    document:{fullscreenEnabled:page,documentElement:root,body:{append(){}},createElement(){
      return {style:{},get offsetHeight(){return units[this.style.cssText.split('height:')[1]]},remove(){}}
    }}
  })
  const picture={},told=[],film={sizes:0,resize(){film.sizes++},able(fill){film.press=fill},changed:(...a)=>told.push(a)}
  wholePage(picture,film,view)
  // The browser tells whoever watches.
  const tell=()=>{for(const one of [...seen])one.f()}
  tell()
  const bars=height=>{view.innerHeight=height;view.dispatchEvent(new Event('resize'))}
  return {view,classes,vars,told,film,press:film.press,bars,tell,seen,open(){units['calc(100lvh - 100svh)']=36;tell()}}
}

test('Only a phone whose bars fold gets the button; everything else keeps its own way',()=>{
  assert.equal(typeof phone().press,'function')
  for(const other of [{page:true},{touch:0},{folds:false}]){
    const {press,classes}=phone(other)
    assert.equal(press,undefined);assert.equal(classes.size,0)
  }
})
test('A page that learns of its bars late still gets the button, once',()=>{
  const {film,open,tell,seen,classes}=phone({folds:false})
  assert.equal(film.press,undefined);assert.equal(seen.length,2)
  open()
  assert.equal(typeof film.press,'function');assert.equal(seen.length,1)
  film.press=undefined
  tell();assert.equal(film.press,undefined);assert.equal(classes.size,0)
})
test('From the Home Screen the film has the screen already, and follows its shape',()=>{
  const {press,film,tell}=phone({home:true})
  assert.equal(press,undefined);assert.equal(film.sizes,1)
  tell();assert.equal(film.sizes,2)
})
test('The film fills the page, waits for one swipe, then holds still',()=>{
  const {view,classes,vars,told,press,bars}=phone()
  press()
  assert.deepEqual([...classes],['whole']);assert.deepEqual(told.at(-1),[true,true])
  bars(621)
  assert(classes.has('folded'));assert.deepEqual(told.at(-1),[true,false])
  assert.equal(vars['--below'],'0')
  // A tap on the address brings the bars back, and the page takes a swipe again,
  // also from its end, where a turn may have left it.
  view.scrollY=1242
  bars(585)
  assert.equal(view.scrollY,0)
  assert(!classes.has('folded'));assert.deepEqual(told.at(-1),[true,true])
  press()
  assert.equal(classes.size,0);assert.equal(view.scrollY,0);assert.deepEqual(told.at(-1),[false,false])
  const count=told.length
  bars(621)
  assert.equal(told.length,count)
})
test('The picture runs on below the page where the address stands',()=>{
  assert.equal(below([951,669],[951,621],34),0)  // Duo, open, on its side
  assert.equal(below([402,874],[402,754],0),58)  // iPhone, upright
  assert.equal(below([874,402],[874,402],20),0)  // iPhone, on its side
  assert.equal(below([466,678],[382,618],0),0)   // Duo, folded: a strip beside the page
})
