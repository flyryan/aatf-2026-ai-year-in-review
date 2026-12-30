import './after.css'
import {listeningRoom} from '../../astra/score/credits.ts'
import {paperTown} from '../../breakdown/enter.ts'
import {at,lasts} from '../timing.ts'
import {addressAt,type Box} from '../year/address.ts'
import {free as morning} from '../dawn/index.ts'
import {free as paper} from '../landing/alone.ts'
import {credits as names,news,writers} from './sources.ts'
import {lookAround} from './look.ts'
import type {Make} from '../station.ts'
import type {Visit} from '../credits.ts'
import {upright} from '../shape.ts'
import {away,link} from '../../code.ts'

// What the page itself lays over the credits: the address as a real link, the
// way into both companions while their films stand, and the end of the film.
export interface Film{linger?(seconds:number):boolean|void,visit?(make:Make,onStep?:(done:number)=>void):Promise<Visit>}
// Where a painting has room. The middle is given where a line leads there.
type Room=Box&{middle?:number,only?:string}
const waves='<svg viewBox="0 0 48 32" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 14v4m7-8v12m7-17v22m7-16v10m7-18v26m7-19v12m7-8v4"/></svg>'
const house='<svg viewBox="0 0 48 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 29q21-9 42 0M13 24V13.5l11-9.5 11 9.5V24M20 22v-7h8v7"/></svg>'
const scored='How Astra scored its film',built='How Claude built its town'
// Where there is little room, a long name stands on two lines: `on` is the second one.
const two=(name:string,on:string)=>`<span class="two">${name.replace(on,`<span>${on}</span>`)}</span>`
// While each film's page is open beside it, and Claude's until its town is left.
// On the clock of the credits.
const stands=[['listen',scored,waves,at.films+5,at.films+14.6],['town',built,house,at.films+17.8,at.films+lasts.films-.6]] as const

export function after(film:Film,{length,credits,part='credits'}:{length:number,credits:number,part?:'landing'|'credits'}){
  const page=document.body,theater=document.getElementById('theater')!,screen=document.getElementById('screen')!
  const by=(id:string)=>document.getElementById(id) as HTMLButtonElement
  const rail=document.getElementById('position') as HTMLInputElement,notes=document.getElementById('notes') as HTMLDialogElement
  const make=<T extends HTMLElement>(html:string)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild as T}

  const quiet=()=>by('reduce').getAttribute('aria-pressed')==='true'

  const address=make<HTMLAnchorElement>(`<a id="address" href="${news}" target="_blank" rel="noopener noreferrer" aria-label="news.aatf.ai, AI News Daily (opens in a new tab)" hidden></a>`)
  const beside=stands.map(([kind,text,icon])=>make<HTMLButtonElement>(`<button class="beside" data-${kind} aria-haspopup="dialog" hidden>${icon}<span>${text}</span></button>`))
  const code=link('Code on GitHub')
  const end=make<HTMLElement>(`<nav id="after" aria-label="After the film" hidden>
    <a class="today" href="${news}" target="_blank" rel="noopener noreferrer">${two('Read today’s AI News Daily','AI News Daily')}${away}<span class="sr"> (opens in a new tab)</span></a>
    <ul><li><button class="large" data-look hidden>Look around</button></li><li><button class="large" data-again>Play again</button></li></ul>
    <ul><li><button data-listen aria-haspopup="dialog">${two(scored,'scored its film')}</button></li><li><button data-town aria-haspopup="dialog">${two(built,'built its town')}</button></li><li><button data-sources aria-haspopup="dialog">Sources</button></li>${code&&`<li>${code}</li>`}</ul>
  </nav>`)
  screen.after(address,...beside,end)
  // Sources: everything by name, always one click away.
  let reader=document.getElementById('reader')
  if(!reader){
    // The workbench has an empty panel. It gets the parts of the film's own.
    const head=make('<header class="sourceHeader"></header>'),title=notes.querySelector('h2')!
    title.textContent='Sources';head.append(by('close'),title);reader=make('<div id="reader" tabindex="0" role="region" aria-label="Sources"></div>');notes.append(head,reader)
  }
  if(part==='credits'){reader.append(make(names));writers(notes)}
  // The film's own page has both companions already, and buttons that open them.
  const own=!document.getElementById('making')
  if(own)page.append(make('<dialog id="making" aria-label="The City That Answered listening room"><div data-room></div></dialog>'))
  if(own)page.append(make('<dialog id="town" aria-label="How Claude built its town"><button aria-label="Close">×</button><p role="status"></p><div data-room></div></dialog>'))
  if(own){listeningRoom();paperTown()}
  else for(const kind of ['listen','town'] as const){
    const theirs=document.querySelector<HTMLButtonElement>('#bar [data-'+kind+']')!,dialog=document.getElementById(kind==='listen'?'making':'town') as HTMLDialogElement
    let from:HTMLElement|undefined
    for(const b of theater.querySelectorAll<HTMLButtonElement>('#after [data-'+kind+'],.beside[data-'+kind+']'))b.onclick=()=>{from=b;theirs.click()}
    dialog.addEventListener('close',()=>{from?.focus({preventScroll:true});from=undefined})
  }

  // The town pauses the film by itself and lets it go on. The listening room was
  // only ever opened from a film that had stopped.
  const making=document.getElementById('making') as HTMLDialogElement
  let goes=false
  beside[0].addEventListener('click',()=>{goes=page.dataset.state==='playing';if(goes)by('play').click()},{capture:true})
  making.addEventListener('close',()=>{if(goes&&!document.hidden)by('play').click();goes=false})
  end.querySelector<HTMLElement>('[data-again]')!.onclick=()=>by('replay').click()
  end.querySelector<HTMLElement>('[data-sources]')!.onclick=()=>{by('info').click();document.getElementById('credits')?.scrollIntoView()}

  // The workbench for a single station has no hall to walk through.
  if(film.visit&&part==='credits'){
    const look=end.querySelector<HTMLElement>('[data-look]')!,open=lookAround(film,quiet)
    look.hidden=false;look.onclick=()=>void open()
  }

  // A box is given by its middle.
  const lay=(o:HTMLElement,{x,y,width,height}:Box)=>Object.assign(o.style,{left:(x-width/2)*100+'%',top:(y-height/2)*100+'%',width:width*100+'%',height:height*100+'%'})
  const show=(o:HTMLElement,on:boolean)=>{if(o.hidden===on)o.hidden=!on}
  let seen='',over=0,last=0
  function place(t:number,state:string){
    const {clientWidth:w,clientHeight:h}=screen,key=[t,w,h,state].join()
    if(key===seen||!w||!h)return
    seen=key
    const since=t-credits,on=state!=='poster'&&since>=0,ended=state==='end'
    const box=on&&!ended?addressAt(since-at.year,w,h):undefined
    show(address,!!box);if(box)lay(address,box)
    beside.forEach((b,i)=>{
      const [,,,from,to]=stands[i],near=on&&since>from-1&&since<to+1
      show(b,near);b.classList.toggle('here',near&&since>=from&&since<=to);b.tabIndex=since>=from&&since<=to?0:-1
    })
    if(ended!==end.hidden)return void(ended&&stand(w,h))
    // The film's own button had the focus when it ended. Its place is here now.
    const held=document.activeElement===by('replay')
    show(end,ended)
    if(ended){stand(w,h);if(held)end.querySelector('a')!.focus({preventScroll:true})}
  }
  // The painting itself says where there is room, and the icons keep theirs.
  // First every row whole, then with broken rows, as a column, or with the long names on
  // two lines. A phone on its side has room for one narrow column beside the lamp, and the
  // first line stands beside the icons. Where there is no such place at all, the others run
  // along the foot of the picture. After the credits no way on is ever left out, but for the
  // code where it alone would send the others down there.
  function stand(w:number,h:number){
    const from=screen.getBoundingClientRect(),places:Room[]=(part==='credits'?morning:paper)(w,h)
    const [today,...rows]=[...end.children] as HTMLElement[],icons=()=>document.getElementById('modes')?.getBoundingClientRect()
    today.style.left=today.style.top=''
    end.dataset.on=part==='landing'&&upright(w,h)?'desk':'wall';end.dataset.part=part
    // The first line, left of the icons if they stand above.
    const first=()=>{
      const at=icons(),beside=at?.height&&at.bottom-from.top<h/2?at:undefined,right=beside?beside.left-from.left-14:w-24,middle=beside?(beside.top+beside.bottom)/2-from.top:h*.1
      Object.assign(today.style,{left:right-today.offsetWidth-end.offsetLeft+'px',top:middle-today.offsetHeight/2-end.offsetTop+'px'})
    }
    // Above the film's own bar, which has two rows on some phones, and from its left edge on.
    const bar=()=>{const all=[...rail.parentElement!.querySelectorAll('*')].map(c=>c.getBoundingClientRect()).filter(b=>b.width);return {edge:Math.min(...all.map(b=>b.left))-from.left,floor:Math.max(54,from.top+h-Math.min(...all.map(b=>b.top))+2)}}
    const fits=(size:number,broken:boolean,kind='',side=kind.startsWith('side'))=>places.some(({x,y,width,height,middle,only}:Room)=>{
      if(side?only!=='side':only&&only!==kind)return false
      end.className=kind;end.style.setProperty('--size',String(size))
      let top=y*h,foot=(y+height)*h,left=x*w
      const at=icons()
      if(at?.height&&at.right-from.left>x*w&&at.left-from.left<(x+width)*w){
        const a=at.top-from.top,b=at.bottom-from.top
        if(b<h/2)top=Math.max(top,b+6);else foot=Math.min(foot,a-6)
      }
      if(side){const {edge,floor}=bar();left=Math.max(left,edge);foot=Math.min(foot,h-floor)}
      const wide=(x+width)*w-left
      Object.assign(end.style,{left:left+'px',top:top+'px',maxWidth:wide+'px'})
      const whole=rows.every(r=>r.offsetHeight<(r.lastElementChild as HTMLElement).offsetHeight*1.5)
      if(middle)end.style.top=Math.max(top,Math.min(foot-end.offsetHeight,middle*h-end.offsetHeight/2))+'px'
      // Beside the icons the first line takes no room here.
      const across=side?Math.max(...rows.map(r=>r.scrollWidth)):end.scrollWidth
      return end.offsetHeight<=foot-top+1&&across<=wide+1&&(broken||whole)
    })
    const all=part==='credits',high=upright(w,h),way=end.querySelector<HTMLElement>('[data-code]')
    const stands=()=>{
      for(const size of [1,.92,.85])if(fits(size,false))return true
      for(const size of [1,.92,.85,.8])if(size>.8&&fits(size,true)||all&&(size>.8&&fits(size,true,'column')||high&&fits(size,true,'tight')))return true
      if(!all)for(const size of [1,.92,.85])if(fits(size,true,'least'))return true
      if(all&&!high)for(const size of way&&!way.hidden?[1,.92,.85,.8]:[1,.92,.85])if(fits(size,true,'tight'))return true
      if(all&&!high)for(const size of [1,.92,.85])if((way&&!way.hidden?['side low','side']:['side','side low']).some(kind=>fits(size,true,kind))){first();return true}
      return false
    }
    if(way)way.hidden=false
    if(stands())return
    if(way){way.hidden=true;if(stands())return;way.hidden=false}
    end.className='foot';end.style.setProperty('--size',w<1000?'.85':'1')
    const {edge,floor}=bar()
    end.style.setProperty('--edge',edge+'px');end.style.setProperty('--floor',floor+'px')
    Object.assign(end.style,{left:'0',top:'0',maxWidth:'none'})
    if(rows[0].getBoundingClientRect().right+14>rows[1].getBoundingClientRect().left)end.className=all?'foot double':'foot least'
    first()
  }
  function tick(now:number){
    const state=page.dataset.state??'poster'
    place(state==='end'?length:Number(rail.value),state)
    // The last picture goes on by itself, as long as somebody looks at it.
    if(state==='end'&&film.linger&&!quiet()&&!document.hidden&&!document.querySelector('dialog[open]')){
      if(last)over+=Math.min(.1,(now-last)/1000)
      last=now
      // After a jump the morning may still be on its way. Its place is dark until then.
      const there=film.linger(over)!==false
      if(!there)over=0
      end.classList.toggle('early',!there)
    }else{last=0;if(state!=='end')over=0}
    if(state==='playing'||state==='end')requestAnimationFrame(tick)
    else setTimeout(()=>requestAnimationFrame(tick),90)
  }
  requestAnimationFrame(tick)
}
