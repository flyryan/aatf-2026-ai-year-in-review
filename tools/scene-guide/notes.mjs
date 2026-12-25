// Shared by the offline guide, the optional local receiver and the tests.
// Milliseconds are relative to the cut being watched, never to the player UI.
export function clock(ms, precise=false){
  const sec=Math.floor(ms/1000)
  const fraction='.'+String(ms%1000).padStart(3,'0')
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+
    (precise?fraction:fraction.replace(/\.?0+$/,''))
}
export const number=n=>String(n).padStart(2,'0')
export function sceneAt(scenes,ms){
  return scenes.findLast(s=>s.start<=ms)??scenes[0]
}
// Chrome's media clock can round a fractional seek a few microseconds
// down. Keep the inspector and saved note on the same side of the cut.
export const milliseconds=seconds=>Math.floor(seconds*1000+.005)
export function pin(guide,seconds){
  const time=Math.max(0,Math.min(guide.duration,milliseconds(seconds)))
  const s=sceneAt(guide.scenes,time)
  return {cut:guide.cut,scene:s.id,number:s.number,title:s.title,time,offset:time-s.start}
}
// Recut and merged scenes change the playback target only. The note keeps
// the original scene, title, time and offset for editing and feedback.
export function position(guide,mark){
  const direct=guide.scenes.find(s=>s.id===mark.scene)
  if(direct&&guide.cut===mark.cut)return mark.time
  const s=direct??guide.scenes.find(s=>s.merged&&s.merged.id===mark.scene)
  if(!s)return null
  const origin=direct?s.start:s.start+Math.round(s.merged.offsetSeconds*1000)
  return Math.min(origin+mark.offset,s.end-1)
}
export function cleanNote(n){
  const int=x=>Number.isSafeInteger(x)&&x>=0
  const key=x=>typeof x==='string'&&/^[a-z0-9_-]{1,100}$/i.test(x)
  if(!n||!key(n.id)||!key(n.scene)||!key(n.cut)||!int(n.number)||n.number<1||
    !int(n.time)||!int(n.offset)||n.offset>n.time||!int(n.updated)||
    typeof n.title!=='string'||!n.title||n.title.length>200||
    typeof n.text!=='string'||n.text.length>12000||(!n.deleted&&!n.text.trim()))
    throw Error('Invalid review note')
  const {id,cut,scene,number,title,time,offset,text,updated}=n
  return {id,cut,scene,number,title,time,offset,text:n.deleted?'':text.trim(),updated,deleted:!!n.deleted}
}
// Keep deletion records so a stale browser tab cannot restore a deleted note.
// Two edits from the same millisecond end alike in every tab, whichever came first.
export function merge(...sets){
  const rows=new Map()
  for(const group of sets)for(const item of group){
    const n=cleanNote(item), before=rows.get(n.id)
    if(!before||n.updated>before.updated||n.updated===before.updated&&(n.deleted||!before.deleted&&n.text>before.text))rows.set(n.id,n)
  }
  return [...rows.values()].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id))
}
export function feedback(guide,rows){
  const lines=[guide.title+' · '+guide.format+' · '+clock(guide.duration)+' · Cut '+guide.cut,'']
  for(const n of rows){
    if(n.deleted)continue
    const at=clock(n.time,true)
    const revision=n.cut===guide.cut?'':' · Earlier cut '+n.cut
    lines.push(`[${at}] Scene ${number(n.number)} · ${n.title} · +${clock(n.offset,true)}${revision}`,n.text,'')
  }
  return lines.join('\n').trim()
}
