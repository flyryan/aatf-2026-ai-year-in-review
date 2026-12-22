import {descriptions as previous} from '../november/copy.ts'
import {cues} from '../astra/cues.ts'
import {start,track} from './timing.ts'

export const descriptions:[number,string][]=[...previous]
for(const {id,start:s,card} of track){
  if(id==='astra'){
    for(const [at,line] of cues)descriptions.push([start+s+at,line])
  }else{
    const {stamp,lines,detail=[],action}=card
    descriptions.push([start+s,[stamp.replaceAll('  ·  ','. ')+'.',
      lines.map(s=>s.replace(/^[*+]/,'')).join(' '),...detail,action].join(' ')])
  }
}
