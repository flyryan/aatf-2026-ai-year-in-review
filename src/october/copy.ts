import cards from '../../art/october/captions.json' with {type:'json'}
import {descriptions as previous} from '../september/copy.ts'
import {start,cuts,ids} from './timing.ts'

export type Card={stamp:string,lines:string[],action:string,quiet?:boolean,creditLine?:string,detail?:string[]}
export const titles=ids.map(id=>(cards as Record<string,Card>)[id])
export const descriptions:[number,string][]=[...previous,...titles.map((card,i)=>{
  const {stamp,lines,action}=card
  return [start+cuts[i],[
    stamp.replace('  ·  ','. ')+'.',lines.map(s=>s.replace(/^[*+]/,'')).join(' '),action
  ].join(' ')] as [number,string]
})]
