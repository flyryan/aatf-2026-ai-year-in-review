import {BufferGeometry,Mesh,type ShaderMaterial} from 'three'
import type {Night} from '../astra/night.ts'
import type {Build} from '../astra/build.ts'
import type {Step} from '../overture/shaders.ts'
import {carry,noted,whole} from './strokes.ts'
import {dress} from './body.ts'

const none=new BufferGeometry()
// Astra's city by its own code, for a scene that plays something else meanwhile. That code
// draws up one building at a time and only notes the strokes. They are drawn afterwards, a
// portion a step, and what the card needs of each has a step of its own, unless that code
// looks at it first. Whoever has fewer pictures to spare lets some corners come together
// before each of them. It returns the body of the whale.
export function* raise(night:Pick<Night,'scene'|'build'>,portion=0):Generator<Step,BufferGeometry|undefined>{
  const drawn:[Mesh,Build][]=[],open=night as unknown as {part:Night['part'],paint:ShaderMaterial,current?:unknown,singer:unknown}
  open.part=(b:Build,parent=night.scene)=>{
    const m=new Mesh(none,open.paint),as={configurable:true,enumerable:true}
    Object.defineProperty(m,'geometry',{...as,get(){const value=whole(b).geometry();Object.defineProperty(m,'geometry',{...as,writable:true,value});return value}})
    parent.add(m);drawn.push([m,b]);return m
  }
  const next=()=>night.build()
  let corners=0
  const enough=(more=0)=>{corners+=more;if(corners<portion)return false;corners=0;return true}
  try{
    while(!open.current){
      if(!noted(next))return
      if(!drawn.length||enough())yield 'work'
      for(let one=drawn[0];one;drawn.shift(),one=drawn[0]){
        let before=0
        for(const step of carry(one[1])){const now=one[1].xyz.length/3;if(enough(now-before))yield step;before=now}
        if(one[0].geometry.index&&enough(before))yield 'work'
      }
    }
  // Somebody has jumped on: what is not drawn up yet never has to be.
  }finally{for(const [m] of drawn)Object.defineProperty(m,'geometry',{writable:true,value:none})}
  const body=yield* dress(next,()=>open.singer)
  while(next())yield 'work'
  return body
}
