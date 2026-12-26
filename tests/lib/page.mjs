// The player only needs a page to hold its controls. Every element here
// accepts what the player does to it, and the clock moves when we say so.
// `document` adds to what the page has.
export function page(t,{poster=false,pressed=false,hidden=false,document={}}={}){
  const frames=new Map(),logged=[],elements=new Map()
  let id=0,now=0
  class Node extends EventTarget{
    style={setProperty(){}}
    dataset={}
    textContent=''
    clientWidth=640
    clientHeight=360
    width=0
    height=0
    classList={add(){},remove(){},contains:()=>false,toggle(){}}
    context={depth:0,save(){this.depth++},restore(){this.depth=Math.max(0,this.depth-1)}}
    getContext(){return this.context}
    setAttribute(){}
    removeAttribute(){}
    append(){}
    remove(){}
    focus(){}
    getBoundingClientRect(){return {left:0,width:this.clientWidth}}
    get parentElement(){return this.owner??=new Node()}
    get lastElementChild(){return this.inner??=new Node()}
  }
  const get=key=>elements.get(key)??elements.set(key,new Node()).get(key)
  class Track extends Node{
    paused=true
    ended=false
    seeking=false
    error=null
    readyState=4
    currentTime=0
    volume=1
    async play(){this.paused=false;this.dispatchEvent(new Event('playing'))}
    pause(){this.paused=true}
  }
  const audio=new Track()
  const page=Object.assign(new Node(),{
    body:new Node(),hidden,fullscreenEnabled:false,activeElement:null,
    getElementById:get,createElement:()=>new Node(),
    querySelector:key=>key==='.invitation'?get(key):null,querySelectorAll:()=>[]
  })
  Object.assign(page,document)
  if(pressed){get('start').dataset.pressed='';get('.invitation').textContent='Starting film'}
  const old=new Map()
  const replace={
    document:page,location:{search:'',hash:poster?'':'#t=3'},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
    window:Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:()=>0,clearTimeout(){}}),
    Audio:function(){return audio},HTMLButtonElement:Node,
    requestAnimationFrame:draw=>{frames.set(++id,draw);return id},cancelAnimationFrame:key=>frames.delete(key)
  }
  for(const [key,value] of Object.entries(replace)){
    old.set(key,Object.getOwnPropertyDescriptor(globalThis,key))
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value})
  }
  t.after(()=>{for(const [key,was] of old)if(was)Object.defineProperty(globalThis,key,was);else delete globalThis[key]})
  t.mock.method(performance,'now',()=>now)
  t.mock.method(console,'error',(...args)=>logged.push(args))
  return {audio,frames,logged,label:()=>get('.invitation').textContent,canvas:get('screen'),press:key=>get(key).onclick(),status:()=>page.body.dataset.state,
    shown:()=>get('elapsed').textContent.split(' ')[0],
    // One turn of the display. Like a browser, an error in a callback is
    // reported, and only frames that were asked for ever run.
    turn(seconds=1/60){
      now+=1000*seconds
      if(!audio.paused)audio.currentTime+=seconds
      const due=[...frames.values()];frames.clear()
      let thrown=0
      for(const draw of due)try{draw(now)}catch{thrown++}
      return {ran:due.length,thrown}
    }}
}
