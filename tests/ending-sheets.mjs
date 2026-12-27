import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import sharp from 'sharp'

// Every part of him lies on a sheet beside others. Where he is small in the picture the card
// reads a small copy of the sheet, and a light line of the neighbour stood under his stool.
globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}ellipse(){}arc(){}rect(){}addPath(){}}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {stays,Nets,gutter}=await server.ssrLoadModule('/src/ending/landing/nets.ts')
const of='public/ending/landing/',stays1=stays&&new Function('at','one','a','b','floor','return '+stays.replaceAll('&&',' && '))
const head=name=>{const raw=gunzipSync(readFileSync(of+name+'.bin'));return JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)).toString())}
// How opaque a sheet is without this one piece, and its small copies.
async function without(name,[x,y,w,h]){
  const {data,info}=await sharp(of+name+'.webp').ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true})
  const all=[{a:Float32Array.from(data),w:info.width,h:info.height}]
  for(let j=y;j<y+h;j++)all[0].a.fill(0,j*info.width+x,j*info.width+x+w)
  while(all.length<6){
    const {a,w,h}=all.at(-1),W=w>>1,H=h>>1,b=new Float32Array(W*H)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=2*y*w+2*x;b[y*W+x]=(a[i]+a[i+1]+a[i+w]+a[i+w+1])/4}
    all.push({a:b,w:W,h:H})
  }
  return all
}
const read=({a,w,h},one,x,y)=>{
  const X=x/one-.5,Y=y/one-.5,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,at=(p,q)=>a[Math.max(0,Math.min(h-1,q))*w+Math.max(0,Math.min(w-1,p))]
  return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
}

// Where one saw a neighbour: the stool by lamp and by night, and his body where it sits on it, twice.
const seen=[['slides',3,656,677],['pulls',89,656,677],['pulls',343,614,909],['pulls',383,614,909]]

test('under the stool and at its seat nothing of the next piece on the sheet is read, however small he is',async()=>{
  for(const [name,i,wide,high] of seen){
    const {box,page}=head(name).pieces[i],[x,y,w,h]=box,sheet=await without(name+(page?'-2':''),box);let was=0
    assert.deepEqual([w,h],[wide,high],name+' '+i+' is still that part')
    for(let copy=5;copy>1;copy--)for(let u=.5;u<w;u+=3){
      let c=copy;was=Math.max(was,read(sheet[c],2**c,x+u,y+h))
      if(stays1)while(c>1&&!(stays1(x+u,2**c,x,x+w,Math.floor)&&stays1(y+h,2**c,y,y+h,Math.floor)))c--
      const there=read(sheet[c],2**c,x+u,y+h);assert(there===0,name+' '+i+', copy '+copy+' at '+u+': '+there.toFixed(1)+' of 255')
    }
    assert(was>40,name+' '+i+': without looking there would be something')
  }
})

test('only these parts look where they read, and all that they read lies within their own margin',async()=>{
  const {apart}=await server.ssrLoadModule('/src/ending/landing/him.ts')
  assert.deepEqual(Object.entries(apart??{}).flatMap(([name,all])=>all.map(i=>[name,i])),seen.map(s=>s.slice(0,2)))
  for(const [name,i] of seen){const {box}=head(name).pieces[i];for(const [a,n] of [[box[0],box[2]],[box[1],box[3]]])for(let copy=0;copy<6;copy++)for(let at=a-.5;at<=a+n+.5;at+=.25){
    let one=2**copy;while(one>2&&!stays1(at,one,a,a+n,Math.floor))one/=2
    const from=Math.floor(at/one-.5)*one,until=from+2*one
    assert(from>=a-gutter&&until<=a+n+gutter,name+' '+i+' at '+at+': '+from+' to '+until)
  }}
})

test('the shader asks for the size of its step before it decides anything, and leaves the usual way only for those parts',()=>{
  let text='';Nets.compile({compile:(name,s)=>{if(name==='piece')text=s}})
  assert(text.includes('return '+stays+';'),'the same line as here')
  const main=text.slice(text.lastIndexOf('void main()')),step=main.indexOf('dFdx(')
  assert(step>0&&main.indexOf('texture(paints,uv)')<step&&step<main.indexOf('for(')&&!/\b(if|for)\b/.test(main.slice(0,step)))
  assert(main.includes('if(apart>0.)for(')&&main.includes('if(copy<least)c=textureLod('))
})

test('the window over the painting never takes from the glass that lies below it in the same file, so no line crosses the sky',async()=>{
  const {ends}=await server.ssrLoadModule('/src/ending/landing/long.ts'),rows=(await sharp(of+'above.webp').metadata()).height/2
  const until=ends?new Function('copy','rows','min','exp2','return '+ends):()=>.999
  assert(rows%8===0,'three times half of it is still a whole number of rows')
  for(let copy=0;copy<=3;copy++){
    const own=rows/2**copy,at=until(copy,rows,Math.min,n=>2**n)*own-.5,next=Math.floor(at)+1
    assert(next<own||at-Math.floor(at)<1e-6,'copy '+copy+': '+(at-Math.floor(at)).toFixed(2)+' of the glass')
  }
  assert(until(0,rows,Math.min,n=>2**n)===.999,'where the room is large it is as it was')
})
