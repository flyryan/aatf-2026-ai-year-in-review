import {descriptions as previous} from '../october/copy.ts'
import {track} from './cards.ts'
import {voices} from './feature.ts'
import {start} from './timing.ts'

// The accessible track follows the feature's internal cuts, including
// the words of the interview. Never read the result over the opening pub.
export const descriptions:[number,string][]=[...previous]
for(const {start:s,id,card} of track){
  if(id==='riemann'){
    descriptions.push(...voices)
    continue
  }
  const {stamp,lines,action,detail=[]}=card
  descriptions.push([start+s,[
    stamp.replaceAll('  ·  ','. ')+'.',
    lines.map(s=>s.replace(/^[*+]/,'')).join(' '),...detail,action
  ].join(' ')])
}
