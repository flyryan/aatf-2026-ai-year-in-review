import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

// GLSL leaves pow undefined below zero. NVIDIA's cards then drew black lines over Astra's
// splash where Apple's drew nothing (December 28). `1.-v` is enough: at the rim of a triangle
// v comes out a hair over 1. So the base of every pow has to say by itself that it can't fall
// below zero, or the value taken from 1 has to be held at 1 where it is made. A square of
// something that may be negative is x*x.
const src=new URL('../src/',import.meta.url)
const files=readdirSync(src,{recursive:true}).filter(f=>f.endsWith('.ts')).map(f=>[f,readFileSync(new URL(f,src),'utf8')])
// The arguments of the call whose bracket opens at i.
function inside(s,i){
  const parts=[''];let deep=0
  for(let j=i;j<s.length;j++){
    const c=s[j]
    if('([{'.includes(c)&&deep++===0)continue
    if(')]}'.includes(c)&&--deep===0)return parts
    if(c===','&&deep===1)parts.push('');else parts[parts.length-1]+=c
  }
}
// Is there a minus that isn't within a function which can't give anything negative?
const safe=/\b(abs|max|clamp|length|fract|exp|hash\w*|rand|step|smoothstep|distance|sqrt)\(/
export function doubtful(base,before){
  let s=base.replace(/\s+/g,''),m
  if(/^1\.-min\(1\.,/.test(s)&&inside(s,6).join(',').length+8===s.length)return false
  while((m=safe.exec(s))){
    const open=m.index+m[0].length-1,args=inside(s,open),end=open+args.join(',').length+2
    // max helps with a floor that isn't negative. The rest may stay.
    const holds=!/^(max)$/.test(m[1])||args.some(a=>/^[\d.]+$/.test(a))
    if(m[1]==='clamp'&&/^-/.test(args[1]))return true
    s=s.slice(0,m.index)+(holds?'P':'P-P')+s.slice(end)
  }
  // A wave between nought and one.
  s=s.replace(/^\.5\+\.5\*(cos|sin)\(.*\)$/,'P')
  if(!s.includes('-'))return false
  const one=/^1\.-(\w+)(\/[\d.]+)?$/.exec(s)
  if(!one)return true
  if(one[1]==='P')return !/^1\.-(clamp\(.*,0\.,1\.\)|smoothstep\(.*\)|step\(.*\)|fract\(.*\)|min\(1\..*\))$/.test(base.replace(/\s+/g,''))
  // The last place that sets this name has to hold it at 1.
  const sets=[...before.matchAll(new RegExp(`(?<![\\w.])${one[1]}\\s*=(?!=)\\s*([^;]*)`,'g'))].at(-1)?.[1]??''
  return !/^(clamp\(|min\(1\.|fract\(|smoothstep\(|step\()/.test(sets.replace(/\s+/g,''))
}
// Each of these was looked at: [file, base, why it can't be negative].
const known=[
  ['gallery.ts','1.-tone','the old gallery, which is no part of the film'],
  ['astra/sparks.ts','1.-l','whatever lies further out than 1 is discarded first'],
  ['may/rosette.ts','1.-v','stands under if(v<1.)'],
  ['ending/films/glow.ts','1.-k','a corner of the trail, 0 to 1, still in the vertex shader'],
  ['ending/swirl/lights.ts','1.-along','a corner of the trail, 0 to 1, still in the vertex shader'],
  ['ending/year/threads.ts','1.-position.x','a corner of the thread, 0 to 1, still in the vertex shader'],
  ['ending/music/world.ts','1.-p','the part of a puff that has passed, a fract, still in the vertex shader']
]
test('No shader raises something to a power that may be negative',()=>{
  const bad=[],used=new Set()
  for(const [f,s] of files)for(const {index:i} of s.matchAll(/(?<![\w.])pow\(/g)){
    const [base]=inside(s,i+3)
    if(!doubtful(base,s.slice(0,i)))continue
    const why=known.find(([file,b])=>file===f&&b===base)
    if(why)used.add(why);else bad.push(`${f}:${s.slice(0,i).split('\n').length} pow(${base},…)`)
  }
  assert.deepEqual(bad,[])
  assert.deepEqual(known.filter(k=>!used.has(k)),[])
})
// NVIDIA's Vulkan driver folds the +1 of the next cell into the hash and rounds it otherwise than the
// cell itself does. The noise then breaks off along a straight line. floor(i+1.5) keeps it whole.
const locked=[
  ['ending/landing/macro.ts','the closing stays as it is, and no break was seen there'],
  ['ending/landing/long.ts','the closing stays as it is'],
  ['ending/landing/window.ts','the closing stays as it is'],
  ['ending/world/glsl.ts','the hall of the credits comes in within the closing, and no break was seen there'],
  ['ending/open/fibres.ts','line for line the paper of landing/macro.ts'],
  ['riemann/dawnlight.ts','not cured yet, see working/polish-4/shaders/NOTES.md']
]
test('Noise asks for its next cell by a whole number',()=>{
  const bad=new Set()
  for(const [f,s] of files)for(const m of s.matchAll(/=\s*floor\(p\)[\s\S]{0,400}?\b(?:hash|noise|fleck)\w*\((\w)\+(?:vec[23]\([01.,]+\)|1\.)\)/g))if(m[1])bad.add(f)
  assert.deepEqual([...bad].sort(),locked.map(([f])=>f).sort())
})
