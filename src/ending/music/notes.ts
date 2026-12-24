import list from '../../../art/ending/score/music-notes.json' with {type:'json'}
export interface Note{version:number,part:string,t:number,hold:number,midi:number,level:number}
// Lane `score` writes this file: what is really played, on this station's
// clock, and when each recording begins. Everything here follows it.
export const notes:readonly Note[]=(list.notes as Note[]).slice().sort((a,b)=>a.t-b.t)
export const {first,second,third,thin,beat}=list.cues
export const isDrum=(n:Note)=>/drum|kick|snare|hat|tom|timpani|cymbal|shaker/.test(n.part)
export const isLow=(n:Note)=>/kick|timpani|tom/.test(n.part)
// Who has the tune
export const isLead=(n:Note)=>/^(lead|violins|piano|flute)$/.test(n.part)&&n.midi>58
// The highest note of the third version. The picture is at its widest there.
export const summit=notes.filter(n=>n.version===3&&n.part==='violins').reduce((a,b)=>b.midi>a.midi?b:a).t
// The five wires, from the top: who plays them.
const strings:readonly RegExp[]=[/flute|harp|bell/,/violin|lead/,/viola|piano|keys|marimba|arpeggio/,/cello|horn/,/bass/]
export const stringOf=(n:Note)=>Math.max(0,strings.findIndex(r=>r.test(n.part)))
// One coach of the train for each family of the third version.
export const coaches:readonly RegExp[]=[/violin/,/viola|cello|bass/,/horn/,/flute|bell|marimba/,/harp|piano/]
