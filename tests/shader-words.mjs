import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import ts from 'typescript'

// Safari and Chrome refuse a whole shader if one name in it is a word that GLSL
// keeps for itself, and then the scene never starts. Nothing before the browser
// notices, so this reads every shader text of the film and of its ending.

// Words no shader may contain at all, in GLSL ES 3.00 or in 1.00. Chrome's own
// compiler refused each of them as a name in at least one of the two.
const kept=new Set(`active asm atomic_uint cast class coherent common double dvec2 dvec3 dvec4 enum extern external filter
  fixed fvec2 fvec3 fvec4 goto half hvec2 hvec3 hvec4 iimage1D iimage2D iimage3D iimageBuffer iimageCube image1D image2D image3D
  imageBuffer imageCube inline input interface isampler1D isampler2DMS isampler2DRect isamplerBuffer long namespace noinline
  noperspective output packed partition patch public readonly resource restrict sample sampler1D sampler1DArray sampler1DShadow
  sampler2DMS sampler2DRect sampler2DRectShadow sampler3DRect samplerBuffer short sizeof static subroutine superp template this
  typedef uimage1D uimage2D uimage3D union unsigned usampler1D usamplerBuffer using volatile writeonly`.split(/\s+/))
// Words that have their place in a shader, but never as a name.
const types=`bool int uint float void vec2 vec3 vec4 bvec2 bvec3 bvec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 mat2 mat3 mat4
  mat2x2 mat2x3 mat2x4 mat3x2 mat3x3 mat3x4 mat4x2 mat4x3 mat4x4 sampler2D sampler3D samplerCube sampler2DArray sampler2DShadow
  samplerCubeShadow sampler2DArrayShadow isampler2D isampler3D isamplerCube isampler2DArray usampler2D usampler3D usamplerCube
  usampler2DArray`.split(/\s+/)
const others=`attribute break case centroid const continue default discard do else false flat for highp if in inout invariant layout
  lowp mediump out precision return smooth struct switch true uniform varying while`.split(/\s+/)
const type='(?:'+types.join('|')+')',any='('+[...types,...others].join('|')+')'
// `float flat`, and `vec2 a,flat` as well.
const named=new RegExp('\\b'+type+'\\s+'+any+'\\s*(?=[,;=()\\[])','g'),next=new RegExp('\\b'+type+'\\s+[A-Za-z_]\\w*(?:\\[\\w*\\])?(?:\\s*=[^;,(]*)?((?:\\s*,\\s*[A-Za-z_]\\w*(?:\\[\\w*\\])?(?:\\s*=[^;,(]*)?)+)\\s*;','g')
const used=/(?<![\w.])(flat|smooth|centroid|layout|switch|case|default|in|out|inout|const|uniform|varying|attribute|struct)\s*(?=[+*\/.)\]=]|-(?!-))/g

function faults(shader){
  const text=shader.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,' ').replace(/^[ \t]*#[ \t]*(?:include|version|extension|pragma)[^\n]*/gm,' '),found=new Set()
  for(const [word] of text.matchAll(/(?<![\w.])[A-Za-z_]\w*/g))if(kept.has(word))found.add(word)
  for(const [,word] of text.matchAll(named))found.add(word)
  for(const [,list] of text.matchAll(next))for(const word of list.split(',').map(s=>/\w+/.exec(s)?.[0]))if(word&&new RegExp('^'+any+'$').test(word))found.add(word)
  for(const [,word] of text.matchAll(used))found.add(word)
  return [...found]
}
const isShader=s=>/[;{}]/.test(s)&&/\bvoid\s+main\b|\bgl_(?:Position|FragColor|FragCoord|InstanceID|VertexID|PointSize)\b|\btexture(?:2D|Lod|Grad)?\s*\(|\b(?:uniform|varying|attribute|precision)\s+\w+|\b(?:vec[234]|mat[234]|float|sampler2D|int)\s+\w+\s*[(=;,]/.test(s)
// Every text in a file, with the parts that are put in only later left blank.
function *texts(path){
  const file=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true),all=[]
  const visit=node=>{
    let text
    if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))text=node.text
    else if(ts.isTemplateExpression(node))text=node.head.text+node.templateSpans.map(s=>'0'+s.literal.text).join('')
    if(text!==undefined&&isShader(text))all.push({at:path+':'+(file.getLineAndCharacterOfPosition(node.getStart()).line+1),text})
    ts.forEachChild(node,visit)
  }
  visit(file);yield* all
}
const files=readdirSync('src',{recursive:true}).map(f=>'src/'+String(f).replaceAll('\\','/')).filter(f=>/\.(?:ts|tsx|js|mjs)$/.test(f))
const shaders=files.flatMap(f=>[...texts(f)])

test('No shader uses a word as a name that GLSL keeps for itself',()=>{
  // Film, ending and what both share: all of them are read.
  for(const place of ['src/overture/','src/astra/','src/ending/landing/','src/ending/dawn/','src/ending/swirl/','src/ending/pool/','src/glass/'])
    assert(shaders.some(s=>s.at.startsWith(place))||!files.some(f=>f.startsWith(place)&&/void main/.test(readFileSync(f,'utf8'))),'none read in '+place)
  assert(shaders.length>150,shaders.length+' texts')
  assert.deepEqual(shaders.flatMap(({at,text})=>faults(text).map(word=>at+': '+word)),[])
})

test('The words that would stop a scene are noticed, and good shaders pass',()=>{
  // The room of the landing, once with the name that stopped the ending in Safari.
  const room=shaders.filter(s=>s.at.startsWith('src/ending/landing/long.ts')&&/\bcoloured\b/.test(s.text))
  assert.equal(room.length,1)
  assert.deepEqual(faults(room[0].text),[])
  assert.deepEqual(faults(room[0].text.replace(/\bcoloured\b/g,'cast')),['cast'])
  assert.deepEqual(faults('void main(){float flat=1.;}'),['flat'])
  assert.deepEqual(faults('uniform sampler2D day,night,smooth;'),['smooth'])
  assert.deepEqual(faults('vec3 light(vec3 input){return input;}'),['input'])
  assert.deepEqual(faults('void main(){float half=.5,a=half*2.;}'),['half'])
  assert.deepEqual(faults('#version 300 es\nprecision highp float;flat in int id;layout(location=0) out vec4 color;uniform vec2 a[3];void main(){for(int i=0;i<3;i++){if(i==2)continue;switch(id){case 0:break;default:discard;}}color=vec4(a[0],float[2](1.,2.)[1],1.);// a sample\n}'),[])
  assert.deepEqual(faults('#include <common>\nattribute vec3 at;varying vec2 uv2;void main(){gl_Position=vec4(at,1.);}'),[])
})
