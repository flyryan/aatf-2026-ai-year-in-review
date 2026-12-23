import test from 'node:test'
import assert from 'node:assert/strict'
import {fullscreenBy,phonePicture,phoneScreen} from '../src/overture/phone-screen.ts'

const settle=()=>new Promise(resolve=>setImmediate(resolve))
// Just enough of Safari on an iPhone: a page that cannot fill the screen, and a
// video that can. Events arrive a moment late, as they do there.
function safari({page=false,touch=5,player=true,stream=true,refuse=false}={}){
  const made=[]
  class HTMLVideoElement extends EventTarget{
    paused=true;muted=false;srcObject=null;style={};webkitDisplayingFullscreen=false
    constructor(){super();made.push(this)}
    say(name){setImmediate(()=>this.dispatchEvent(new Event(name)))}
    async play(){if(this.paused){this.paused=false;this.say('play')}}
    pause(){if(!this.paused){this.paused=true;this.say('pause')}}
  }
  if(player)Object.assign(HTMLVideoElement.prototype,{
    webkitEnterFullscreen(){
      if(refuse)throw new DOMException('No','InvalidStateError')
      this.webkitDisplayingFullscreen=true;this.say('webkitbeginfullscreen')
    },
    // As measured on iOS 27: the picture stops first, then the player is gone.
    webkitExitFullscreen(){this.webkitDisplayingFullscreen=false;this.pause();this.say('webkitendfullscreen')}
  })
  class HTMLCanvasElement{}
  const streams=[]
  if(stream)HTMLCanvasElement.prototype.captureStream=()=>{
    const track={live:true,stop(){this.live=false}}
    streams.push(track)
    return {getTracks:()=>[track]}
  }
  const canvas=Object.assign(new HTMLCanvasElement(),{style:{width:'',height:''}})
  const body=[]
  const view=Object.assign(new EventTarget(),{
    HTMLVideoElement,HTMLCanvasElement,navigator:{maxTouchPoints:touch},
    outerWidth:402,outerHeight:874,innerWidth:402,innerHeight:714,
    getComputedStyle:()=>({paddingLeft:view.innerWidth>view.innerHeight?'62px':'0px',paddingRight:view.innerWidth>view.innerHeight?'62px':'0px'}),
    document:{fullscreenEnabled:page,body:{append:el=>body.push(el)},createElement(name){
      if(name==='video')return new HTMLVideoElement()
      return {style:{},offsetHeight:754,append(){},remove(){body.splice(body.indexOf(this),1)}}
    }}
  })
  const film={state:'paused',quiet:false,sizes:0,refused:0}
  let phone
  const set=state=>{film.state=state;phone?.follow(state==='playing',state==='end')}
  phone=phoneScreen(canvas,{
    playing:()=>film.state==='playing',muted:()=>film.quiet,
    toggle:()=>{if(film.state!=='loading')set(film.state==='playing'?'paused':'playing')},
    mute:()=>{film.quiet=!film.quiet},
    resize:()=>{film.sizes++},closed:()=>{film.sizes++},failed:()=>{film.refused++}
  },view)
  // The film paints, and the first frame reaches the player.
  const paint=async()=>{made.at(-1)?.dispatchEvent(new Event('loadedmetadata'));await settle()}
  const idle=()=>{
    assert.equal(body.length,0);assert.equal(streams.filter(s=>s.live).length,0)
    assert.equal(made.filter(v=>v.srcObject).length,0)
    assert.deepEqual(canvas.style,{width:'',height:''})
  }
  return {view,film,phone,canvas,made,streams,body,set,paint,idle,video:()=>made.at(-1)}
}

test('the button follows what a browser can do, not its name or size',()=>{
  const by=options=>fullscreenBy(safari(options).view)
  assert.equal(by({}),'phone')
  // A Mac, an iPad, Android, and an iPhone on the day Apple allows it.
  for(const touch of [0,5])assert.equal(by({page:true,touch}),'page')
  assert.equal(by({page:true,player:false}),'page')
  // Nothing to offer: a film framed on a Mac, an old phone, one without a stream.
  assert.equal(by({touch:0}),undefined)
  assert.equal(by({player:false}),undefined)
  assert.equal(by({stream:false}),undefined)
  assert.equal(safari({page:true}).phone,undefined)
  // Both screens of a folding phone.
  for(const [width,height] of [[466,678],[669,951]]){
    const {view}=safari();Object.assign(view,{outerWidth:width,outerHeight:height})
    assert.equal(fullscreenBy(view),'phone')
  }
})
test('the picture takes the screen but for the camera',()=>{
  assert.deepEqual(phonePicture([402,874],[402,714],0,754),[402,754])
  assert.deepEqual(phonePicture([402,874],[874,292],124,338),[750,402])
  assert.deepEqual(phonePicture([874,402],[874,292],124,338),[750,402])
  // A folding phone, open. Then with the size of its closed screen left behind.
  assert.deepEqual(phonePicture([951,669],[951,585],0,620),[951,669])
  assert.deepEqual(phonePicture([466,678],[951,585],0,620),[951,620])
  assert.deepEqual(phonePicture([466,678],[669,867],0,902),[669,902])
})
test('nothing exists before the button is pressed, and nothing after ten rounds',async()=>{
  const p=safari()
  assert.equal(p.made.length+p.streams.length,0)
  for(let i=1;i<=10;i++){
    p.phone.toggle();await p.paint()
    assert.equal(p.video().webkitDisplayingFullscreen,true)
    assert.equal(p.canvas.style.height,'754px')
    assert.equal(p.film.state,'playing')
    // Every other time, by the X instead of the button.
    if(i%2)p.phone.toggle();else p.video().webkitExitFullscreen()
    await settle()
    assert.equal(p.made.length,i);p.idle()
    assert.equal(p.film.state,'playing')
  }
})
test('the player and the film start and stop together',async()=>{
  const p=safari()
  p.phone.toggle();await p.paint()
  p.video().pause();await settle();assert.equal(p.film.state,'paused')
  await p.video().play();await settle();assert.equal(p.film.state,'playing')
  p.set('paused');await settle();assert.equal(p.video().paused,true)
  p.set('playing');await settle();assert.equal(p.video().paused,false)
  // Both events of a quick pause and play arrive after the fact.
  p.set('paused');p.set('playing');await settle();await settle()
  assert.equal(p.film.state,'playing');assert.equal(p.video().paused,false)
  p.video().muted=true;p.video().dispatchEvent(new Event('volumechange'))
  assert.equal(p.film.quiet,true)
  p.set('end');await settle();p.idle()
})
test('it waits for a picture, and gives up quietly when there is none',async()=>{
  const p=safari()
  p.phone.toggle();await settle()
  // The scene is still loading. The page and its own line stay in view.
  assert.equal(p.video().webkitDisplayingFullscreen,false)
  assert.equal(p.film.state,'playing')
  p.set('paused');p.idle()
  p.phone.toggle();p.phone.toggle();await p.paint()
  assert.equal(p.streams.filter(s=>s.live).length,1)
  assert.equal(p.video().webkitDisplayingFullscreen,true)
  p.phone.toggle();await settle();p.idle()
  p.set('loading');p.phone.toggle();p.idle()
})
test('a refusal says so and leaves the film playing',async()=>{
  const p=safari({refuse:true})
  p.phone.toggle();await p.paint()
  p.idle();assert.equal(p.film.refused,1);assert.equal(p.film.state,'playing')
})
test('turning or folding the phone gives the picture its new shape',async()=>{
  const p=safari()
  p.phone.toggle();await p.paint()
  Object.assign(p.view,{innerWidth:874,innerHeight:292})
  p.view.dispatchEvent(new Event('resize'))
  assert.deepEqual(p.canvas.style,{width:'750px',height:'402px'})
  p.phone.toggle();await settle()
  p.view.dispatchEvent(new Event('resize'));p.idle()
})
