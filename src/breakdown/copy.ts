import sonnet from '../../art/opus/sonnet.json' with {type:'json'}
import type {Tool,WordId} from './api.ts'

// Every word the desk says, and the poem cut into words. Nothing here draws,
// so the tests can read it in Node.
export const beats=sonnet.syllables
// The plane comes in on the bar before the poem. Play from the start has it too.
export const lead=Math.round(sonnet.prelude*sonnet.bpm/60)
export const words:WordId[]=['hill','house','light','rain','stop','road','bridge','school','shop','tree','moon','snow']

export type Word={text:string,tail:string,from:number,to:number,id?:WordId}
export type Line={voice:'you'|'claude',words:Word[]}
const flat=sonnet.lines.map(l=>l.rows.flat())
const starts=flat.flat().map(w=>w.beats[0])
const seen=new Set<WordId>()
let n=0
export const poem:Line[]=sonnet.lines.map(({voice},i)=>({
  voice:voice as Line['voice'],
  words:flat[i].map(w=>{
    const [,text,tail]=w.text.match(/^(.*?)([.,?!]*)$/)!
    // The first time the person says a word is where its switch goes.
    const id=voice==='you'?words.find(id=>id===text.toLowerCase()&&!seen.has(id)):undefined
    if(id)seen.add(id)
    n++
    return {text,tail,from:w.beats[0],to:Math.min(starts[n]??beats,w.beats[w.beats.length-1]+2),id}
  })
}))

export const tools:{id:Tool,name:string,help:string}[]=[
  {id:'build',name:'Build',help:'Tap a marked word to fold it away.'},
  {id:'read',name:'Read',help:'Tap a line to see its source.'},
  {id:'set',name:'Set',help:'Follow the film’s camera round the set.'},
  {id:'fold',name:'Fold',help:'Tap a building to unfold it.'}
]
// Off first, then on.
export const said:Record<WordId,[string,string]>={
  hill:['The hill lies flat.','The hill rises.'],
  house:['The house folds away.','The house folds up.'],
  light:['The lights go out.','The lights come on.'],
  rain:['The rain is gone.','Rain falls.'],
  stop:['The rain won’t stop on “stop”.','The rain stops on “stop”.'],
  road:['The road rolls up.','The road rolls out.'],
  bridge:['The bridge folds away.','The bridge folds up.'],
  school:['The school folds away.','The school folds up.'],
  shop:['The bakery folds away.','The bakery folds up.'],
  tree:['The tall tree folds away.','The tall tree folds up.'],
  moon:['The moon is pulled up out of sight.','The moon comes down on its string.'],
  snow:['The snow is gone.','Snow falls.']
}
// The same names the printed sheets carry.
export {titles as buildings} from './sheets/words.ts'
// One name reads well alone, and a list reads as a list.
const list=(all:string[])=>all.length<2?all.join(''):all.slice(0,-1).join(', ')+' and '+all[all.length-1]
export function reply(text:string,known:string[]){
  if(!text.trim())return ''
  const each=[...new Set(known.map(w=>w.toLowerCase()))]
  return each.length?'Folds up: '+list(each)+'.':'Stays on the page as handwriting.'
}
