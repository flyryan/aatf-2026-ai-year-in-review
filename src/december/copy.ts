import {descriptions as previous} from '../november/copy.ts'
import {cues} from '../astra/cues.ts'
import {cues as sonnet} from '../opus/cues.ts'
import {start,track,poem} from './timing.ts'

export const descriptions:[number,string][]=[...previous]
for(const {id,start:s,card} of track){
  const film=id==='astra'?cues:id==='opus'?sonnet:null
  if(film){
    // Claude's film counts from its first beat, one bar into the shot.
    for(const [at,line] of film)descriptions.push([start+(id==='opus'?poem:s)+at,line])
  }else{
    const {stamp,lines,detail=[],action}=card
    descriptions.push([start+s,[stamp.replaceAll('  ·  ','. ')+'.',
      lines.map(s=>s.replace(/^[*+]/,'')).join(' '),...detail,action].join(' ')])
  }
}
