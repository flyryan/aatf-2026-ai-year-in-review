import times from './times.json' with {type:'json'}
import {says} from './byline.ts'

// The full review carries the rewind. Archived chapter studies keep their
// own score, cover, notebook and local clock for frame-by-frame comparisons.
export const rewind=typeof document!=='undefined'&&!!document.querySelector('meta[name="film-rewind"]')
export const notebook=rewind?times.notebook:undefined
// Nothing moves on the screen here: before the page scrolls, on its last line, and when
// that line is marked. The sound goes on.
export const still=(time:number)=>[[times.title+.6,times.startScroll],[times.endScroll,times.zoom],[times.marked,times.exit]].some(([from,to])=>time>=from&&time<to)
export function withRewind(cues:[number,string][],tells=false){
  const lines:[number,string][]=[
    [0,'The last digit in the fireworks rolls back from 2027 to 2026.'+(tells?' '+says.join(' '):'')],
    [2.53,'Previously.'],
    [times.title,'AATF’s 2025 AI Year in Review scrolls from January to December.'],
    [times.endScroll,'The last line reads “2026 will be faster.”'],
    [times.look,'Skunky looks from the computer screen to his notebook.'],
    [times.write,'He finishes the sentence in red pencil.'],
    [times.lead+times.notebook.lift,'Skunky turns the page from the 2025 prediction to his January notes.']
  ]
  for(const [time,line] of cues)lines.push([time+times.lead,line])
  return lines.sort(([a],[b])=>a-b)
}
