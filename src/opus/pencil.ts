import {Group,Mesh} from 'three'
import {Sheets,stock} from './kit.ts'
import {type Paper} from './paper.ts'

// The film's yellow pencil, at the size it has beside a sheet of paper.
export const long=21
export function pencil(paint:Paper){
  const s=new Sheets(),r=.46
  s.tube([0,0,0],[0,.55,0],.012,.1,8,stock(0x2b2524,0x2b2524),0,false)
  s.tube([0,.55,0],[0,2.35,0],.1,r,12,stock(0xe9bd86,0xe9bd86),0,false)
  s.tube([0,2.3,0],[0,long-2.3,0],r,r,6,stock(0xf0a832,0xf0a832),0,false)
  for(let i=0;i<5;i++)s.tube([0,long-2.3+i*.3,0],[0,long-2.06+i*.3,0],r*1.04,r*1.04,12,stock(i%2?0xb58a45:0xe6c47c,0x000000),0,false)
  s.tube([0,long-.85,0],[0,long,0],r*.98,r*.86,12,stock(0xf08a78,0xf08a78),0,true)
  const g=new Group(),m=new Mesh(s.geometry(),paint)
  m.layers.enable(2);g.add(m)
  return g
}
