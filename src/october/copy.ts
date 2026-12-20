import cards from '../../art/october/captions.json' with {type:'json'}
import {descriptions as previous} from '../september/copy.ts'
import {start,cuts,ids} from './timing.ts'

export type Card={stamp:string,lines:string[],action:string,quiet?:boolean,creditLine?:string,sourceLine?:string,lead?:string,detail?:string[],detailAt?:number}
export const titles=ids.map(id=>(cards as Record<string,Card>)[id])
export const descriptions:[number,string][]=[...previous,...titles.map((card,i)=>{
  const {stamp,lines,action,lead,creditLine,sourceLine,detail=[]}=card
  const credit=sourceLine?`${creditLine}, ${sourceLine.replace('  ·  ', ', ')}.`:undefined
  return [start+cuts[i],[
    stamp.replace('  ·  ','. ')+'.',lead,[...lines,...detail].map(s=>s.replace(/^[*+]/,'')).join(' '),credit,action
  ].filter(Boolean).join(' ')] as [number,string]
})]
