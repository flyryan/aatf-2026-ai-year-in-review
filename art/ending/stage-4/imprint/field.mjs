// The pressed word as heights, and the print on the page, out of the film's own drawing code, without a browser:
// node field.mjs OUT   writes OUT/word-wide.f32 (and tall), OUT/print-wide.png, OUT/field.json. Needs @napi-rs/canvas.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const need=createRequire(resolve(process.env.CANVAS??'package.json')),{createCanvas,GlobalFonts}=need('@napi-rs/canvas'),esbuild=createRequire(resolve('package.json'))('esbuild')
const [out,relief='src/ending/landing/relief.ts']=process.argv.slice(2);mkdirSync(out,{recursive:true})
GlobalFonts.registerFromPath(resolve('public/fonts/Gotham-Black.otf'),'Gotham')
globalThis.document={createElement:()=>createCanvas(1,1)}
globalThis.ImageData??=class{constructor(w,h){this.width=w;this.height=h;this.data=new Uint8ClampedArray(w*h*4)}}
let src=readFileSync(relief,'utf8')
const last='return yield* slopes({w:W,h:H,v:total},q)'
if(!src.includes(last))throw 'relief.ts has changed'
src=src.replace(last,'globalThis.field={w:W,h:H,v:total,q,box};'+last)
// Only what the word needs of the other files: size and place of the line.
src=src.replace(/import .*overture\/paint\.ts'/,`const mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
const spot=(c,x,y,r,s,a,b)=>{c.save();c.translate(x,y);c.scale(1,s/r);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()}
type C=any;type Point=number[]`)
 .replace(/import .*'\.\/page\.ts'/,`const size=p=>p?[410,560]:[710,431],pressed=p=>p?{x:38,y:406,size:93}:{x:81,y:350,size:127},dots=0,dotSize=0`)
 .replace(/import type .*shaders\.ts'/,'type Step=string|void')
const got=await esbuild.build({stdin:{contents:src,loader:'ts',resolveDir:resolve('src/ending/landing')},bundle:true,format:'esm',write:false})
const m=await import('data:text/javascript;base64,'+Buffer.from(got.outputFiles[0].text).toString('base64'))
const J={}
for(const phone of [false,true]){
  const name=phone?'tall':'wide',g=m.word(phone)
  while(!g.next().done);
  const f=globalThis.field
  writeFileSync(`${out}/word-${name}.f32`,Buffer.from(f.v.buffer,f.v.byteOffset,f.v.byteLength))
  J[name]={w:f.w,h:f.h,texels:f.q,box:f.box,most:f.v.reduce((a,b)=>Math.max(a,b),0)}
  const [W,H]=phone?[410,560]:[710,431],k=5,c=createCanvas(W*k,H*k).getContext('2d')
  c.scale(k,k);c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#232028'
  const type=(txt,x,y,z,limit)=>{c.font='900 '+z+'px Gotham';if(limit&&c.measureText(txt).width>limit)c.fillText(txt,x,y,limit);else c.fillText(txt,x,y)}
  if(phone){type('“2027',26,230,86);type('will be',38,313,83)}else type('“2027 will be',48,234,90,W-110)
  const {x,y,size}=phone?{x:38,y:406,size:93}:{x:81,y:350,size:127},n=size/127
  c.fillStyle='#c22a24'
  for(const [a,b] of [[27,12],[82,11.2],[138.5,12.4]]){c.beginPath();c.arc(x+a*n,y+26-b*n,phone?10.4:12.4,0,7);c.fill()}
  writeFileSync(`${out}/print-${name}.png`,c.canvas.toBuffer('image/png'))
}
writeFileSync(`${out}/field.json`,JSON.stringify(J));console.log(JSON.stringify(J))
