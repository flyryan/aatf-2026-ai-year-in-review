// The builder puts this in the same inline module as notes.mjs. No imports
// or hosted assets are needed when the reviewer opens the file directly.
const $=selector=>document.querySelector(selector)
const guide=JSON.parse($('#data').textContent), {scenes}=guide
const video=$('#film'), jump=$('#jump'), list=$('#scenes'), notes=$('#notes')
const editor=$('#editor'), body=$('#body'), save=$('#save'), add=$('#add')
const storage=$('#storage'), feedbackStatus=$('#feedback')
const key='aatf-review-v1:'+guide.id
let active, draft, undo, resume=false, visible=false, savedLocally=true, showingPoster=true
let returnToScenes=false
let rows=[], pending=false, busy=false, connected=false, toastTimer
const el=(type,text,css)=>{
  const node=document.createElement(type)
  if(text!==undefined)node.textContent=text
  if(css)node.className=css
  return node
}
function button(text,action,css){
  const b=el('button',text,css)
  b.type='button'
  b.onclick=action
  return b
}
const stamp=s=>'Scene '+number(s.number)
const current=()=>sceneAt(scenes,milliseconds(video.currentTime))
$('#total').textContent=' of '+scenes.length
$('#save kbd').textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ ↵':'Ctrl ↵'
$('#runtime').textContent=guide.format+' · '+clock(guide.duration)
$('#scenesTab span').textContent=scenes.length
const choices=scenes.map(s=>{
  const row=el('li')
  const choice=button(undefined,()=>go(s.start,true))
  choice.dataset.start=s.start/1000
  const image=el('img')
  image.src=s.thumb
  image.alt=''
  image.width=320
  image.height=180
  const caption=el('span'), label=el('span',number(s.number)+' · '+clock(s.start)+' · '+s.day,'label')
  caption.append(label,el('strong',s.title))
  choice.append(image,caption)
  const count=button('',()=>{go(s.start,false);panel(true);showEntry(s.id)},'count')
  row.append(choice,count)
  $('#scenes ol').append(row)
  jump.add(new Option(stamp(s)+' · '+clock(s.start),String(s.number-1)))
  choice.setAttribute('aria-label','Play scene '+s.number+' at '+clock(s.start)+', '+s.title)
  return {choice,count}
})
function showEntry(id){
  const match=[...$('#entries').children].find(row=>row.dataset.scene===id)
  match?.querySelector('button')?.focus({preventScroll:true})
  match?.scrollIntoView({block:'nearest'})
}
function refresh(s,follow=false){
  if(!s)return
  const choice=choices[s.number-1].choice
  if(active!==s){
    if(active)choices[active.number-1].choice.removeAttribute('aria-current')
    active=s
    choice.setAttribute('aria-current','true')
    $('#sceneNumber').textContent=stamp(s)
    $('#range').textContent=clock(s.start)+'–'+clock(s.end)
    $('#name').textContent=s.title
    $('#action').textContent=s.detail
    $('#source').href=s.ref
    jump.value=String(s.number-1)
  }
  if(follow&&!visible&&list.scrollHeight>list.clientHeight){
    const a=list.getBoundingClientRect(),b=choice.getBoundingClientRect()
    if(b.top<a.top||b.bottom>a.bottom)list.scrollTop+=b.top-a.top-list.clientHeight*.37
  }
}
function play(){
  video.play().catch(()=>{if(video.error)$('#err').hidden=false})
}
function go(ms,run=false){
  if(video.error)return
  video.pause()
  // Land just inside the requested frame, even when the browser rounds
  // a fractional chapter time towards the end of the previous frame.
  video.currentTime=ms?(ms+.1)/1000:0
  refresh(sceneAt(scenes,ms),true)
  if(video.getBoundingClientRect().top<0)$('figure').scrollIntoView()
  if(run)play()
}
// Give playback its shortcuts back after the reviewer picks a scene.
jump.onchange=()=>{
  go(scenes[Number(jump.value)].start,true)
  video.focus({preventScroll:true})
}
video.onplay=video.onseeking=()=>{showingPoster=false}
video.ontimeupdate=()=>{
  if(video.seeking)return
  const scene=current()
  if(scene!==active)refresh(scene,!list.matches(':hover'))
}
video.onseeked=()=>refresh(current(),!list.matches(':hover'))
video.onerror=()=>$('#err').hidden=false
if(video.error)video.onerror()
function panel(open){
  visible=open
  list.hidden=open
  notes.hidden=!open
  $('#scenesTab').setAttribute('aria-pressed',String(!open))
  $('#notesTab').setAttribute('aria-pressed',String(open))
  add.hidden=open&&!!draft
  if(!open)refresh(active,true)
}
$('#scenesTab').onclick=()=>panel(false)
$('#notesTab').onclick=()=>panel(true)

// Commit to the browser before making any optional project write. Never
// send drafts. Unavailable or closed receivers leave Copy and Download usable.
function readRows(stored=localStorage.getItem(key)){
  try{return merge(JSON.parse(stored??'[]'))}
  catch{savedLocally=false;return []}
}
function keep(records){
  rows=merge(rows,readRows(),records)
  if(savedLocally)try{localStorage.setItem(key,JSON.stringify(rows))}catch{savedLocally=false}
}
function state(){
  storage.textContent=!rows.some(n=>!n.deleted)?'':
    busy?'Saving to project…':
    connected?'Saved to project. Tell Codex when you’re ready for a review.':
    savedLocally?'Saved in this browser. Copy your notes into the chat to share them.':
    'Browser storage is unavailable. Copy or download your notes before closing this page.'
}
async function sync(){
  if(busy){pending=true;return}
  if(location.protocol!=='file:'){state();return}
  busy=true
  state()
  try{
    const response=await fetch(guide.target,{
      method:'POST',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(3500),
      headers:{'Content-Type':'application/json','X-Guide-Key':guide.key},body:JSON.stringify(rows)
    })
    if(!response.ok)throw Error('Receiver unavailable')
    const remote=merge(await response.json())
    const previous=JSON.stringify(rows)
    keep(remote)
    connected=JSON.stringify(rows)===JSON.stringify(remote)
    if(previous!==JSON.stringify(rows))draw()
  }catch{connected=false}
  finally{
    busy=false
    if(pending){pending=false;sync()}
    else state()
  }
}
window.addEventListener('storage',e=>{
  if(e.key!==key)return
  // When two tabs save at the same moment, the later one overwrites the list of the
  // other. This one still knows both, so it writes them down together.
  const previous=JSON.stringify(rows)
  keep(readRows(e.newValue))
  if(previous!==JSON.stringify(rows)){draw();sync()}
})
window.addEventListener('focus',()=>{if(!connected&&rows.length)sync()})
function flash(text){
  clearTimeout(toastTimer)
  feedbackStatus.textContent=text
  toastTimer=setTimeout(()=>feedbackStatus.textContent='',3500)
}
function commit(note){
  keep([note])
  draw()
  sync()
}

function draw(){
  const saved=rows.filter(n=>!n.deleted).map(note=>{
    const at=position(guide,note)
    return {note,at,scene:at===null?note.scene:sceneAt(scenes,at).id}
  })
  $('#notesTab span').textContent=saved.length
  $('#notesTab').classList.toggle('hasDraft',!!draft)
  $('#empty').hidden=!!saved.length||!!draft
  $('#handoff').hidden=!saved.length
  $('#undo').hidden=!undo
  for(const [i,s] of scenes.entries()){
    const n=saved.filter(note=>note.scene===s.id).length
    const b=choices[i].count
    b.hidden=!n
    if(!n)continue
    b.replaceChildren($('#comment').content.cloneNode(true),String(n))
    b.title=n+(n===1?' note':' notes')+' on '+s.title
    b.setAttribute('aria-label','Review '+b.title)
  }
  const target=$('#entries')
  target.replaceChildren()
  for(const {note,at,scene} of saved){
    const row=el('li'), head=el('div',undefined,'note-head')
    row.dataset.scene=scene
    const mark=button(clock(note.time,true),()=>go(at),'mark')
    mark.disabled=at===null
    mark.title=at===null?'Scene missing from this cut':'Pause at '+clock(at,true)
    head.append(mark,el('span',stamp(note)+' · '+note.title))
    row.append(head,el('p',note.text))
    const tools=el('div',undefined,'row-tools')
    if(note.cut!==guide.cut)tools.append(el('small',at===null?'Earlier cut':'Now at '+clock(at,true)))
    const edit=button('Edit',()=>begin(note))
    const remove=button('Delete',()=>{
      undo=note
      commit({...note,deleted:true,updated:Math.max(Date.now(),note.updated+1)})
      $('#undo button').focus()
    })
    edit.disabled=remove.disabled=!!draft
    tools.append(edit,remove)
    row.append(tools)
    target.append(row)
  }
  state()
}
$('#undo button').onclick=()=>{
  const note=undo
  undo=null
  commit({...note,updated:Math.max(Date.now(),rows.find(n=>n.id===note.id).updated+1)})
  flash('Note restored.')
}

function storeDraft(){
  try{
    if(draft)sessionStorage.setItem(key,JSON.stringify({...draft,text:body.value}))
    else sessionStorage.removeItem(key)
  }catch{/* The editor still works when private browsing blocks storage. */}
}
function begin(existing,restored=false){
  const wasPlaying=!video.paused&&!video.ended
  video.pause()
  if(!draft){
    returnToScenes=!visible
    resume=!existing&&wasPlaying
    // Before the first play, the image on screen is the guide's poster.
    const seconds=showingPoster&&video.currentTime===0?guide.posterTime/1000:video.currentTime
    draft=existing?{...existing}:{...pin(guide,seconds),text:''}
    body.value=draft.text
    storeDraft()
  }
  const at=position(guide,draft)
  if(at!==null&&Math.abs(video.currentTime*1000-at)>1)go(at)
  refresh(current())
  undo=null
  panel(true)
  editor.hidden=false
  $('#pin').textContent=clock(draft.time,true)+' · '+stamp(draft)+' · '+draft.title
  save.querySelector('span').textContent=draft.id?'Save changes':resume?'Save & resume':'Save note'
  save.disabled=!body.value.trim()
  add.querySelector('span').textContent='Back to note'
  add.title='Return to your draft (N)'
  draw()
  notes.scrollTop=0
  function focusEditor(){
    if(editor.hidden)return
    body.focus({preventScroll:true})
    const rect=editor.getBoundingClientRect()
    if(rect.top<0||rect.bottom>innerHeight)editor.scrollIntoView({block:'nearest'})
  }
  if(restored)return
  if(document.fullscreenElement===video)document.exitFullscreen().then(focusEditor,focusEditor)
  else focusEditor()
}
function finish(){
  draft=null
  editor.hidden=true
  body.value=''
  storeDraft()
  add.hidden=false
  add.title='Pause here and add a note (N)'
  add.querySelector('span').textContent='Add note'
  draw()
  add.focus({preventScroll:true})
  if(video.getBoundingClientRect().top<0)$('figure').scrollIntoView()
  if(resume)play()
  resume=false
}
add.onclick=()=>begin()
$('#cancel').onclick=()=>{
  finish()
  if(returnToScenes)panel(false)
}
body.oninput=()=>{save.disabled=!body.value.trim();storeDraft()}
editor.onsubmit=e=>{
  e.preventDefault()
  const text=body.value.trim()
  if(!draft||!text)return
  const prior=draft.id&&rows.find(n=>n.id===draft.id)
  // An edit in another tab must not get silently overwritten.
  const changed=prior&&prior.updated!==draft.updated
  const id=(!changed&&draft.id)||crypto.randomUUID()
  const updated=Math.max(Date.now(),(draft.updated??0)+1)
  commit({...draft,id,text,updated})
  finish()
  if(changed)flash('This note changed in another tab. Your edit was saved separately.')
}
document.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if(e.target===body&&(e.metaKey||e.ctrlKey)&&e.key==='Enter'){
    e.preventDefault()
    if(!save.disabled)editor.requestSubmit()
  }else if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.toLowerCase()==='n'&&
    !e.target.closest('textarea,input,select,dialog,[contenteditable]')){
    e.preventDefault()
    begin()
  }
})

$('#copy').onclick=async()=>{
  const text=feedback(guide,rows)
  try{
    await navigator.clipboard.writeText(text)
    flash('Copied. Paste the notes into this chat.')
  }catch{
    $('#plain').value=text
    $('#manual').showModal()
    $('#plain').select()
  }
}
$('#download').onclick=()=>{
  const url=URL.createObjectURL(new Blob([feedback(guide,rows)+'\n'],{type:'text/markdown;charset=utf-8'}))
  const link=el('a')
  link.href=url
  link.download='AATF-'+guide.title.replace(' ','-')+'-Notes.md'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

rows=readRows()
refresh(scenes[0])
draw()
try{
  const restored=JSON.parse(sessionStorage.getItem(key))
  if(restored?.text?.trim())begin(restored,true)
}catch{/* Leave saved notes available if there is no recoverable draft. */}
sync()
