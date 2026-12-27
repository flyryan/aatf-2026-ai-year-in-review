// The film as a list: every month and every story in it, each with its own small picture.
import style from './guide.css?inline'
import {wear} from '../wear.ts'
import type {Host} from '../controls.ts'
import type {Story} from '../places.ts'

let dressed=false
const dress=()=>{if(!dressed){dressed=true;wear(style)}}
const cross='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19 M5 19L19 5" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>'
// Escapes nothing: every text goes in as text.
function node<K extends keyof HTMLElementTagNameMap>(tag:K,name='',text=''){
  const el=document.createElement(tag)
  if(name)el.className=name
  if(text)el.textContent=text
  return el
}

export function guide(host:Host){
  dress()
  const {months,stories,emptied}=host
  const el=node('section');el.id='guide';el.hidden=true;el.tabIndex=-1
  el.setAttribute('role','dialog');el.setAttribute('aria-label','Chapters')
  const head=node('div','head'),field=node('input'),shut=node('button','shut'),index=node('nav','index'),count=node('p','count'),list=node('div','list'),foot=node('div','foot')
  field.type='search';field.placeholder='Find a story';field.enterKeyHint='go';field.autocomplete='off';field.spellcheck=false
  field.setAttribute('aria-label','Find a story')
  shut.innerHTML=cross;shut.title='Close (Esc)';shut.setAttribute('aria-label','Close chapters')
  shut.onclick=()=>host.close()
  head.append(field,shut)
  index.setAttribute('aria-label','Months')
  count.setAttribute('role','status')
  el.append(head,index,count,list,foot)

  // ---- a row for each story
  interface Row{story:Story,button:HTMLButtonElement,canvas:HTMLCanvasElement,extra:HTMLElement,bar:HTMLElement}
  const rows:Row[]=[]
  // Most stories run for some seconds. A longer one says so.
  const long=(story:Story)=>(stories[stories.indexOf(story)+1]?.at??host.length)-story.at
  const parts=months.map(({at,name},i)=>{
    const part=node('section','part'),title=node('h3','',name),to=node('button','',i?name.slice(0,3):'Start')
    part.setAttribute('aria-label',name)
    part.append(title)
    // The short form is part of what it is called, for whoever speaks to the page.
    to.setAttribute('aria-label',i?name:'Start, '+name)
    to.onclick=()=>{leap=true;bring(part,true)}
    index.append(to)
    const end=months[i+1]?.at??Infinity
    for(const story of stories.filter(s=>s.at>=at-1e-3&&s.at<end-1e-3)){
      const button=node('button','story'),shot=node('span','shot'),canvas=node('canvas'),bar=node('i'),words=node('span','words'),extra=node('span',story.film?'extra film':'extra',story.film)
      canvas.width=224;canvas.height=126
      shot.append(canvas,bar)
      shot.setAttribute('aria-hidden','true')
      const when=node('span','when',host.clock(story.at)+(story.when?' · '+story.when:''))
      // Where a line is too narrow, the length goes to the next one in one piece.
      if(long(story)>=45)when.append(' · ',node('span','long',host.lasting(long(story))))
      words.append(when,node('span','title',story.title),extra)
      button.append(shot,words)
      button.onclick=()=>host.play(story.at)
      part.append(button)
      rows.push({story,button,canvas,extra,bar})
    }
    list.append(part)
    return {part,to}
  })
  const none=node('p','none');none.hidden=true
  list.append(none)

  // On a low screen all of the panel scrolls, elsewhere only the list.
  const scroller=()=>getComputedStyle(list).overflowY==='visible'?el:list
  function bring(to:HTMLElement,top=false){
    const box=scroller(),a=box.getBoundingClientRect(),b=to.getBoundingClientRect(),under=box===el?head.offsetHeight:0
    // A story comes to the middle, a month to the top.
    box.scrollTop+=top?b.top-a.top-under:b.top-a.top-under-(a.height-under-b.height)/2
  }

  // ---- the place in the list when a phone is turned
  // Upright the list scrolls, turned round all of the panel does, and either begins at its top. So
  // the story that somebody has before them is noted whenever the list comes to rest.
  let before:HTMLElement|undefined,opened:HTMLElement|undefined,resting=0,placed=-1
  const view=()=>{const a=scroller().getBoundingClientRect(),top=scroller()===el?head.getBoundingClientRect().bottom:a.top;return [top,a.bottom]}
  const within=(b:HTMLElement|undefined)=>{
    if(!b||b.hidden)return false
    const [top,bottom]=view(),r=b.getBoundingClientRect()
    return r.top>=top-1&&r.bottom<=bottom+1
  }
  function note(){
    clearTimeout(resting)
    if(el.hidden)return
    // The row that the keys have gone to, the current one or the one in the middle: the first of them
    // that is in view. At the very top it is the top itself, unless the current one is there.
    before=undefined;placed=-1
    const focused=rows.find(r=>r.button===document.activeElement)?.button,now=rows[here]?.button
    if(!scroller().scrollTop){if(!field.value.trim()&&within(now))before=now;return}
    if(focused!==opened&&within(focused))before=focused
    else if(within(now))before=now
    else{
      const [top,bottom]=view(),middle=(top+bottom)/2,from=(b:HTMLElement)=>{const r=b.getBoundingClientRect();return Math.abs((r.top+r.bottom)/2-middle)}
      before=visible().reduce<HTMLElement|undefined>((a,b)=>!a||from(b)<from(a)?b:a,undefined)
    }
  }
  el.addEventListener('scroll',()=>{clearTimeout(resting);resting=window.setTimeout(()=>{if(scroller().scrollTop!==placed)note()},120)},{capture:true,passive:true})
  new ResizeObserver(()=>{
    if(el.hidden)return
    if(before&&!within(before))bring(before)
    else if(!before)scroller().scrollTop=0
    // Nobody has scrolled here. A size on the way of a turn must not become the place.
    placed=scroller().scrollTop
  }).observe(el)

  // A story often begins with the end of the one before it, so its picture is from a little later.
  const inside=(story:Story)=>story.at+Math.min(3,((stories[stories.indexOf(story)+1]?.at??Infinity)-story.at)*.6)
  // Pictures come for the rows that somebody sees.
  let leap=false
  const seen=new IntersectionObserver(entries=>{
    const fresh=entries.filter(e=>e.isIntersecting).map(e=>rows.find(r=>r.button===e.target)!)
    if(!fresh.length)return
    for(const r of fresh)seen.unobserve(r.button)
    host.picture(fresh.map(r=>({at:inside(r.story),canvas:r.canvas})),leap)
    leap=false
  },{root:el,rootMargin:'120px 0px'})
  const look=()=>{for(const r of rows){r.canvas.classList.remove('there');seen.unobserve(r.button);seen.observe(r.button)}}
  look()
  // Safari can empty every canvas. The pictures are drawn anew then.
  emptied(()=>{if(rows.length)look()})

  // ---- where the film is
  let here=-1,there=-1
  function second(t:number){
    const i=host.indexAt(stories,t),m=host.indexAt(months,t),row=rows[i]
    if(i!==here){
      rows[here]?.button.removeAttribute('aria-current')
      row.button.setAttribute('aria-current','true')
      here=i
      note()
    }
    if(m!==there){
      parts[there]?.to.removeAttribute('aria-current')
      parts[m].to.setAttribute('aria-current','true')
      there=m
    }
    const until=stories[i+1]?.at??host.length
    row.bar.style.transform=`scaleX(${Math.min(1,Math.max(0,(t-row.story.at)/(until-row.story.at)))})`
  }

  // ---- finding one
  const month=(t:number)=>months[host.indexAt(months,t)].name
  function sift(){
    const asked=field.value.trim(),found=host.find(stories,asked,month),on=new Map(found.map((f,i)=>[f.story,{...f,i}]))
    el.classList.toggle('sifted',!!asked)
    for(const r of rows){
      const hit=on.get(r.story)
      r.button.hidden=!!asked&&!hit
      r.extra.textContent=hit?.excerpt??r.story.film??''
    }
    parts.forEach(({part},i)=>{part.hidden=!!asked&&!found.some(f=>month(f.story.at)===months[i].name)})
    none.hidden=!asked||!!found.length
    none.textContent=found.length?'':`Nothing found for “${asked}”. Try a name, a company or a date.`
    count.textContent=!asked||!found.length?'':found.length===1?'1 story':found.length+' stories'
    if(asked)scroller().scrollTop=0
    else if(here>=0)bring(rows[here].button)
    note()
  }
  field.oninput=sift
  const visible=()=>rows.filter(r=>!r.button.hidden).map(r=>r.button)

  el.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    const typing=e.target===field,all=visible(),i=all.indexOf(document.activeElement as HTMLButtonElement)
    const go=(to:HTMLElement|undefined)=>{if(!to)return;to.focus({preventScroll:true});to.scrollIntoView({block:'nearest'})}
    if(e.key==='Escape')host.close()
    else if(e.key==='ArrowDown')go(all[i<0&&!typing?Math.max(0,here):i+1])
    else if(e.key==='ArrowUp'){if(!typing)go(i<=0?field:all[i-1])}
    else if(typing&&e.key==='Enter')all[0]?.click()
    else if(!typing&&i>=0&&e.key==='Home')go(all[0])
    else if(!typing&&i>=0&&e.key==='End')go(all.at(-1))
    else{
      // Letters belong to the field. Elsewhere the film still hears its keys.
      if(typing)e.stopPropagation()
      return
    }
    e.preventDefault();e.stopPropagation()
  })

  // ---- below the list
  const link=node('button','','Copy link to this moment'),keyboard=node('button','keyboard','Keyboard shortcuts')
  // The single file has no address that would work for anybody else.
  if(!/^https?:$/.test(location.protocol)||!navigator.clipboard)link.hidden=true
  let told=0
  link.onclick=async()=>{
    const t=Math.floor(host.time())
    let says='Link to '+host.clock(t)+' copied'
    try{await navigator.clipboard.writeText(location.origin+location.pathname+'#t='+t)}catch{says='The browser didn’t allow it'}
    link.textContent=says
    clearTimeout(told)
    told=window.setTimeout(()=>{link.textContent='Copy link to this moment'},2600)
  }
  link.setAttribute('aria-live','polite')
  keyboard.onclick=()=>keys(el.parentElement!)
  foot.append(link,keyboard)

  return {
    el,second,
    open(search:boolean){
      el.hidden=false
      if(field.value){field.value='';sift()}
      second(host.time())
      bring(rows[here].button)
      // A phone would push its keyboard over the list.
      opened=rows[here].button
      if(search)field.focus({preventScroll:true})
      else opened.focus({preventScroll:true})
      note()
    },
    search(){field.focus();field.select()},
    close(){el.hidden=true}
  }
}

const all:[string,string[]][]=[
  ['Play or pause',['Space','K']],
  ['Back or forward 5 seconds',['Left','Right']],
  ['Back or forward 10 seconds',['J','L']],
  ['Previous or next story',['P','N']],
  ['Previous or next month',['Shift P','Shift N']],
  ['Slower or faster',['<','>']],
  ['Back or forward one step, while paused',[',','.']],
  ['Start or end of the film',['Home','End']],
  ['Play from the start',['R']],
  ['Chapters',['C']],
  ['Find a story',['/']],
  ['Sources',['S']],
  ['Mute',['M']],
  ['Fullscreen',['F']],
]
export function keys(home:HTMLElement){
  dress()
  const box=node('dialog'),title=node('h2','','Keyboard shortcuts'),shut=node('button','shut'),list=node('dl')
  box.id='keys';title.id='keysHead';box.setAttribute('aria-labelledby','keysHead')
  shut.innerHTML=cross;shut.setAttribute('aria-label','Close keyboard shortcuts');shut.title='Close (Esc)'
  shut.onclick=()=>box.close()
  for(const [what,names] of all){
    const row=node('div'),value=node('dd')
    for(const name of names){
      const one=node('span')
      for(const key of name.split(' '))one.append(node('kbd','',key))
      value.append(one)
    }
    row.append(node('dt','',what),value);list.append(row)
  }
  box.append(title,shut,list)
  box.onclick=e=>{if(e.target===box){const b=box.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)box.close()}}
  box.onkeydown=e=>{if(e.key==='?'){if(!e.repeat)box.close();e.preventDefault()}}
  box.onclose=()=>box.remove()
  home.append(box)
  box.showModal()
}
