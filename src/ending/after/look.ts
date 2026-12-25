import type {Kit,Make} from '../station.ts'
import type {Visit} from '../credits.ts'
import {stories} from './stories.ts'
import {Walk} from './walk.ts'

// Look around: the hall once more, without a clock. Whoever stays walks along
// the red line at their own pace, stops at a picture and compares its versions.
interface House{linger?(seconds:number):boolean|void,visit?(make:Make,onStep?:(done:number)=>void):Promise<Visit>}
const back='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
const on='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
const last=stories.length-1

export function lookAround(film:House,quiet:()=>boolean){
  const box=document.createElement('dialog')
  box.id='walk';box.setAttribute('aria-labelledby','walkName')
  box.innerHTML=`<button class="out">${back}<span>Back</span></button>
    <p class="opening" role="status"></p>
    <div class="words">
      <h2 id="walkName" tabindex="-1"></h2><p class="when"></p>
      <p class="says" aria-live="polite"></p>
      <label class="versions"><span class="sr">Compare the versions</span><input type="range" min="0" step=".01"><i aria-hidden="true"></i></label>
      <div class="ways"><button data-way="-1" aria-label="Previous picture">${back}</button><button class="compare"></button><button data-way="1" aria-label="Next picture">${on}</button></div>
    </div>`
  document.body.append(box)
  const one=<T extends HTMLElement>(s:string)=>box.querySelector<T>(s)!
  const name=one('h2'),when=one('.when'),says=one('.says'),status=one('.opening'),compare=one<HTMLButtonElement>('.compare'),range=one<HTMLInputElement>('input'),marks=one('.versions i')
  let walk:Walk|undefined,visit:Visit|undefined,begun=0,seen=-1,spoken=''
  // Where we are going: the picture (or a place between two), how close, and
  // which version. `rewind` runs once back to the first version on opening.
  let to=0,near=0,version=0,rewind=false,idle=0,before=0

  const write=()=>{
    const i=Math.max(0,Math.min(last,Math.round(to))),s=stories[i]
    if(i!==seen){
      seen=i;name.textContent=s.name;when.textContent=s.at+' in the film'
      range.max=String(s.says.length-1)
      marks.replaceChildren(...s.says.map(()=>document.createElement('b')))
      one<HTMLButtonElement>('[data-way="-1"]').disabled=i===0;one<HTMLButtonElement>('[data-way="1"]').disabled=i===last
    }
    const k=near?Math.round(version):s.says.length-1,text=s.says[k]
    if(text!==spoken){spoken=text;says.textContent=text;range.setAttribute('aria-valuetext',text)}
    if(document.activeElement!==range||Math.abs(Number(range.value)-version)>.02)range.value=String(version)
    compare.textContent=near?'Step back':'Compare '+(s.says.length===2?'both':s.says.length)+' versions'
    box.classList.toggle('near',!!near)
  }
  const go=(i:number)=>{to=Math.max(0,Math.min(last,i));if(near)step(false);idle=0;write()}
  function step(close:boolean){
    near=close?1:0
    if(close&&walk){to=Math.round(to);walk.compare(to);version=stories[to].says.length-1;walk.version=version;rewind=true}
    write();if(close)settle();else says.style.minHeight=''
  }
  // The words keep the height of the longest caption of a picture, so nothing
  // moves when another version is on the glass, and the glass stays clear of them.
  function settle(){
    const probe=says.cloneNode() as HTMLElement,{width,height,left,top}=box.getBoundingClientRect()
    if(!walk||!width||!height)return
    says.style.minHeight='';probe.removeAttribute('aria-live');probe.setAttribute('aria-hidden','true')
    Object.assign(probe.style,{position:'absolute',visibility:'hidden',margin:'0',minHeight:'0',width:says.offsetWidth+'px'});says.after(probe)
    let high=0;for(const s of stories[seen].says){probe.textContent=s;high=Math.max(high,probe.offsetHeight)}
    probe.remove();says.style.minHeight=high+'px'
    const out=one('.out').getBoundingClientRect()
    walk.free={left:(out.right+10-left)/width,top:(out.bottom+18-top)/height,foot:(name.getBoundingClientRect().top-12-top)/height}
  }
  const wipe=(v:number)=>{rewind=false;version=Math.max(0,Math.min(stories[seen].says.length-1,v));write()}

  function draw(now:number){
    if(!visit||!walk)return
    requestAnimationFrame(draw)
    if(document.hidden){before=0;return}
    const dt=Math.min(.05,before?(now-before)/1000:0),still=quiet();before=now
    // Left alone between two pictures, we end up in front of the nearer one.
    idle+=dt
    if(!drag&&idle>.45)to+=(Math.round(to)-to)*(1-Math.exp(-dt*6))
    if(rewind&&walk.ready&&walk.close>.6){
      version=still?0:Math.max(0,version-dt*(stories[seen].says.length-1)/1.5)
      if(version<=0)rewind=false
      write()
    }
    const ease=(a:number,b:number,k:number)=>still||Math.abs(a-b)<.0004?b:a+(b-a)*(1-Math.exp(-dt*k))
    const place=still?Math.round(to):to
    const moved=walk.place!==place||walk.close!==near||walk.version!==version||!walk.ready&&!!near
    walk.place=ease(walk.place,place,3.4);walk.close=ease(walk.close,near,4.2);walk.version=ease(walk.version,version,18)
    if(!near&&walk.close<.02&&walk.ready)walk.compare(undefined)
    // Without motion a picture is only drawn when something is different.
    if(!still||moved||fresh>0){visit.draw(still?1:(now-begun)/1000,still);if(fresh>0)fresh--}
    write()
  }
  let fresh=0
  addEventListener('resize',()=>{fresh=4;if(near)settle()})

  async function open(){
    if(!film.visit||box.open)return
    to=near=version=0;seen=-1;spoken='';before=0;box.classList.remove('there');box.showModal()
    status.textContent='Opening the hall'
    write();walk=undefined
    let mine:Walk|undefined
    try{
      const v=await film.visit((kit:Kit)=>mine=new Walk(kit,stories))
      if(!box.open){void v.leave();return}
      visit=v;walk=mine;begun=performance.now();fresh=30;status.textContent=''
      box.classList.add('there');requestAnimationFrame(draw);name.focus({preventScroll:true})
    }catch(e){
      if((e as Error).name==='AbortError')return
      console.error('Look around',e);status.textContent='The hall could not be opened. Please try again.'
    }
  }
  async function close(){
    if(!box.open)return
    const v=visit;visit=undefined;walk=undefined
    box.classList.remove('there')
    // The morning needs a moment before it stands there again.
    if(v){status.textContent='';await v.leave()}else film.linger?.(0)
    box.close()
  }
  box.addEventListener('cancel',e=>{e.preventDefault();if(near)step(false);else void close()})
  one('.out').onclick=()=>void(near?step(false):close())
  compare.onclick=()=>step(!near)
  box.querySelectorAll<HTMLButtonElement>('[data-way]').forEach(b=>b.onclick=()=>go(Math.round(to)+Number(b.dataset.way)))
  range.oninput=()=>wipe(Number(range.value))
  box.addEventListener('keydown',e=>{
    if(e.target===range||e.altKey||e.ctrlKey||e.metaKey)return
    const way=({ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1} as Record<string,number>)[e.key]
    if(way){e.preventDefault();near?wipe(Math.round(version)+way):go(Math.round(to)+way)}
    else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:last)}
  })
  // The wheel and a finger pull us along the line. Close to a picture they pull
  // its versions, and past the last or first of them we walk on.
  const pull=(d:number)=>{
    if(!walk)return
    idle=0
    if(near){
      const v=version+d*1.6,most=stories[seen].says.length-1
      if(v>most+.35||v<-.35){step(false);to+=Math.sign(d)*.2}else wipe(v)
    }else{to=Math.max(0,Math.min(last,to+d));write()}
  }
  box.addEventListener('wheel',e=>{e.preventDefault();pull(Math.max(-.3,Math.min(.3,(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?18:1)/900)))},{passive:false})
  let drag:{x:number,y:number,at:number,far:boolean,id:number}|undefined
  box.addEventListener('pointerdown',e=>{
    if(e.button||(e.target as Element).closest('button,input,label'))return
    drag={x:e.clientX,y:e.clientY,at:e.timeStamp,far:false,id:e.pointerId};box.setPointerCapture(e.pointerId)
  })
  box.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(!drag.far&&Math.hypot(x,y)<8)return
    drag.far=true;drag.x=e.clientX;drag.y=e.clientY
    const {clientWidth:w,clientHeight:h}=box
    if(near&&walk){rewind=false;wipe(version+x/(w*Math.max(.2,walk.across)))}
    else pull(Math.abs(x)>Math.abs(y)?-x/(w*.55):-y/(h*.45))
  })
  const up=(e:PointerEvent)=>{
    if(!drag||e.pointerId!==drag.id)return
    const tap=!drag.far&&e.type==='pointerup'&&e.timeStamp-drag.at<600
    drag=undefined;idle=.2
    if(!tap||!walk)return
    const {clientWidth:w,clientHeight:h}=box,i=walk.hit(e.clientX/w,e.clientY/h)
    if(near){if(i!==to)step(false)}
    else if(i>=0){if(i===Math.round(to))step(true);else go(i)}
  }
  box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up)
  return open
}
