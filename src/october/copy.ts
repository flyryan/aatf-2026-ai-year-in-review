import cards from '../../art/october/captions.json' with {type:'json'}
import {descriptions as previous} from '../september/copy.ts'
import {start,cuts,ids} from './timing.ts'

export type Card={stamp:string,lines:string[],action:string,quiet?:boolean,creditLine?:string,detail?:string[],detailAt?:number}
export const titles=ids.map(id=>(cards as Record<string,Card>)[id])
export const descriptions:[number,string][]=[...previous,...titles.map((card,i)=>{
  const {stamp,lines,action,detail=[]}=card
  return [start+cuts[i],[
    stamp.replace('  ·  ','. ')+'.',[...lines,...detail].map(s=>s.replace(/^[*+]/,'')).join(' '),action
  ].filter(Boolean).join(' ')] as [number,string]
})]
