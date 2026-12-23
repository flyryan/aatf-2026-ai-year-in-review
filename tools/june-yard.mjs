// Cut the layers of June's railway yard from their approved paintings.
// This never calls a model. It checks every painting against its record.
//   node --experimental-strip-types tools/june-yard.mjs [masters] [output]
//   node --experimental-strip-types tools/june-yard.mjs --guides [masters] [output]
// The guides are the plans in perspective that the paintings were made over.
import {readFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import sharp from 'sharp'
import {depth,own,pitch,project,trackAt} from '../src/june/yard.ts'
import record from '../art/june/yard-usage.json' with {type:'json'}

const guides=process.argv.includes('--guides')
const [from='working/masters',to=guides?'working/reference':'public/june']=process.argv.slice(2).filter(a=>a!=='--guides')
await mkdir(to,{recursive:true})
const open=async name=>{
  const bytes=await readFile(join(from,name+'.png'))
  const {sha256}=record.masters.find(m=>m.name===name)
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+name)
  return sharp(bytes)
}
const pixels=async name=>(await open(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const image=(data,{width,height})=>sharp(data,{raw:{width,height,channels:4}})
const clamp=(v,low=0,high=1)=>Math.max(low,Math.min(high,v))
const save=async(picture,name,options)=>{
  const {width,height,size}=await picture.webp(options).toFile(join(to,name+'.webp'))
  console.log(name,width+' × '+height,Math.round(size/1024)+' KB')
}

// The paintings share the camera in src/june/yard.ts.
const W=2560,H=1440,horizon=232,focal=2000,eye=9,S=depth(1,0),K=depth(0,1)
const tracks=Array.from({length:58},(_,i)=>trackAt(i-14))
const ground=(u,v)=>{
  const d=focal*eye/(v-horizon),q=(u-W/2)*d/focal
  return [K*q+S*d,-S*q+K*d]
}
const near=12.6

async function drawGuides(){
  const line=points=>points.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(1)).join(' ')).join('')
  const draw=(body,background)=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${background}${body}</svg>`)).png()
  const flat=ink=>`<rect width="${W}" height="${H}" fill="${ink}"/>`
  // Rails and sleepers for one gauge, on every track.
  const yard=(gauge,rail,tie,half)=>{
    let body=''
    const bar=(x0,x1,z0,z1,ink)=>{body+=`<path d="${line([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>project(x,0,z)))}Z" fill="${ink}" />`}
    for(const x of tracks){
      const start=(focal*eye/(H-horizon+60)-x*S)/K
      for(let k=Math.floor(start/.78);k*.78<150;k++){
        const z=k*.78
        if(depth(x,z)>=5&&(z<=75||!(k%2)))bar(x-gauge*.5-.42,x+gauge*.5+.42,z,z+.27,tie)
      }
      for(const side of [-1,1])bar(x+side*gauge/2-half,x+side*gauge/2+half,Math.max(start,-20),900,rail)
    }
    return draw(body,flat('#00ff00')+`<rect y="${horizon}" width="${W}" height="${H-horizon}" fill="#6f6a60"/>`)
  }
  await yard(1,'#4a3f3a','#54443a',.05).toFile(join(to,'june-yard-guide-iron.png'))
  await yard(1.62,'#f0c060','#8a6038',.065).toFile(join(to,'june-yard-guide-brass.png'))
  // A box of the car's size on its own track, with circles for the wheels.
  const car=(length,height,wheels)=>{
    const a=own-1.45,b=own+1.45,y=.95,z=near,end=near+length
    const face=(points,ink)=>`<path d="${line(points.map(p=>project(...p)))}Z" fill="${ink}" stroke="#ffffff" stroke-width="4"/>`
    const wheel=([along,r])=>`<path d="${line(Array.from({length:40},(_,i)=>project(own-1.46,r+r*Math.sin(i/40*Math.PI*2),near+along+r*Math.cos(i/40*Math.PI*2))))}Z" fill="#6b4a2e" stroke="#ffd080" stroke-width="5"/>`
    return draw(face([[a,height,z],[b,height,z],[b,height,end],[a,height,end]],'#4d8f98')+
      face([[a,y,z],[a,height,z],[a,height,end],[a,y,end]],'#1f5b63')+
      face([[a,y,z],[b,y,z],[b,height,z],[a,height,z]],'#2d7480')+wheels.map(wheel).join(''),flat('#ff00ff'))
  }
  await car(18,4.1,[[6.4,.96],[8.5,.96],[10.6,.96],[2.3,.5],[3.6,.5],[13.4,.5],[14.6,.5],[15.8,.5]]).toFile(join(to,'june-yard-guide-engine.png'))
  await car(20,4,[2.2,4.3,15.7,17.8].map(along=>[along,.5])).toFile(join(to,'june-yard-guide-coach.png'))
  // Bring the first engine's skirt down to the rails for the second pass.
  const {data,info}=await pixels('june-yard-engine-first')
  for(let i=0;i<data.length;i+=4)if(Math.max(data[i],data[i+1],data[i+2])<6||data[i+3]<8)data.set([255,0,255,255],i)
  const a=own-1.4,b=own+1.45,z=near
  const skirt=[[a,1.05,z+2.4],[a,1.05,z+.2],[b,1.05,z],[b,.18,z],[a,.18,z+.1],[a,.18,z+2.2]].map(p=>project(...p))
  await image(data,info).composite([{input:await draw(`<path d="${line(skirt)}Z" fill="#1f6b74"/>`,'').toBuffer()}])
    .png().toFile(join(to,'june-yard-guide-skirt.png'))
}

// ---- The ground. Two paintings of one yard, before and after the change.
const sample=(b,x,y,o)=>{
  x=clamp(x,0,W-1.01);y=clamp(y,0,H-1.01)
  const i=x|0,j=y|0,a=x-i,c=y-j,q=(j*W+i)*3
  for(let k=0;k<3;k++)o[k]=(b[q+k]*(1-a)+b[q+3+k]*a)*(1-c)+(b[q+W*3+k]*(1-a)+b[q+W*3+3+k]*a)*c
  return o
}
// Find the rails a painter drew, a slice at a time towards the lens. A
// pair of rails is brighter than the ballast on either side of each.
function follow(plate,gauge,score,low,high){
  const step=.03
  return tracks.map(track=>{
    const points=[],ink=[0,0,0]
    let last=null
    for(let z=70;z>=10&&depth(track,z)>=8;z*=.965){
      const profile=[]
      for(let x=track+low-1.6;x<=track+high+1.6;x+=step){
        let sum=0
        for(let k=-3;k<=3;k++){
          const [u,v]=project(x,0,z+k*.31)
          sum+=u<2||u>W-3||v>H-2?NaN:score(sample(plate,u,v,ink))
        }
        profile.push(sum/7)
      }
      const at=x=>profile[Math.round((x-(track+low-1.6))/step)]??0
      const start=last==null?track+low:Math.max(track+low,last-.35),stop=last==null?track+high:Math.min(track+high,last+.35)
      let best=-1e9,center=0
      for(let x=start;x<=stop;x+=step){
        const l=x-gauge/2,r=x+gauge/2
        const match=at(l)+at(r)-.9*(at(x)+.5*(at(l-.25)+at(r+.25))+.5*(at(l+.25)+at(r-.25)))
        if(match>best){best=match;center=x}
      }
      if(best<-1e8)continue
      points.push([1/z,center-track]);last=z<50?center:null
    }
    return points
  })
}
// How far a painted track strays from its plan at each distance. The fit
// weighs down slices where a puddle or a building hid the rails.
function drift(points){
  if(points.length<6)return null
  let weight=points.map(()=>1),k=[0,0,0]
  for(let pass=0;pass<25;pass++){
    const M=[[0,0,0,0],[0,0,0,0],[0,0,0,0]]
    points.forEach(([q,y],i)=>{
      const e=[1,q*20,q*q*400]
      for(let a=0;a<3;a++){for(let b=0;b<3;b++)M[a][b]+=weight[i]*e[a]*e[b];M[a][3]+=weight[i]*e[a]*y}
    })
    for(let a=0;a<3;a++)M[a][a]+=1e-3
    for(let a=0;a<3;a++)for(let r=a+1;r<3;r++){
      const m=M[r][a]/M[a][a]
      for(let c=a;c<4;c++)M[r][c]-=m*M[a][c]
    }
    for(let a=2;a>=0;a--)k[a]=(M[a][3]-M[a].slice(a+1,3).reduce((s,v,j)=>s+v*k[a+1+j],0))/M[a][a]
    weight=points.map(([q,y])=>1/Math.max(.02,Math.abs(y-(k[0]+k[1]*q*20+k[2]*q*q*400))))
  }
  const close=Math.max(...points.map(p=>p[0])),far=Math.min(...points.map(p=>p[0]))
  return z=>{const q=clamp(1/Math.max(z,1),far*.6,close*1.03);return k[0]+k[1]*q*20+k[2]*q*q*400}
}
// A track without enough rail in the picture borrows from its neighbour.
const complete=fits=>{
  let last=null
  return fits.map((fit,i)=>last=fit??last??fits.slice(i).find(Boolean))
}

async function groundLayers(){
  const [brass,iron]=await Promise.all(['june-yard','june-yard-iron'].map(async name=>(await open(name)).removeAlpha().raw().toBuffer()))
  const brassAt=complete(follow(brass,1.62,([r,,b])=>r-b,-1,1).map(drift))
  const ironAt=complete(follow(iron,1.22,([r,g,b])=>(r-b)*1.2-(r+g+b)/3*.8,-2.4,.8).map(drift))
  const yard=Buffer.alloc(W*H*4),rails=Buffer.alloc(W*H*4),ink=[0,0,0]
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){
    const o=(v*W+u)*4
    let x=u,y=v
    if(v>horizon+26){
      // Move both sets of rails onto the plan that the train and lamps use.
      const [across,z]=ground(u,v),q=(across-tracks[0])/pitch,ease=Math.min(1,(v-horizon-26)/40)
      const i=clamp(Math.floor(q),0,tracks.length-2),k=clamp(q-i)
      ;[x,y]=project(across+ease*(brassAt[i](z)*(1-k)+brassAt[i+1](z)*k),0,z)
      const j=clamp(Math.round(q),0,tracks.length-1),off=across-tracks[j],band=clamp((1.42-Math.abs(off))/.1)
      if(band){
        sample(iron,...project(tracks[j]+ease*ironAt[j](z)+off,0,z),ink)
        for(let c=0;c<3;c++)rails[o+c]=Math.round(ink[c])
        rails[o+3]=Math.round(255*band*Math.min(1,(v-horizon-26)/14))
      }
    }
    sample(brass,x,y,ink)
    // The sky was painted flat green, for the three real skies behind it.
    let alpha=1
    const spill=ink[1]-Math.max(ink[0],ink[2])
    if(v<300&&spill>24){
      alpha=1-Math.min(1,(spill-24)/150);ink[1]=Math.max(ink[0],ink[2])
      if(alpha<.98&&alpha>.02){
        ink[0]/=Math.max(alpha,.25);ink[2]/=Math.max(alpha,.25);ink[1]=(ink[0]+ink[2])*.47
      }
      if(alpha<.06)alpha=0
    }
    for(let c=0;c<3;c++)yard[o+c]=clamp(Math.round(ink[c]),0,255)
    if(v<248)yard[o+1]=Math.min(yard[o+1],(yard[o]+yard[o+2])*.5+4)
    yard[o+3]=Math.round(alpha*255)
  }
  const size={width:W,height:H}
  await save(image(yard,size).extract({left:0,top:150,width:W,height:H-150}),'yard',{quality:80,alphaQuality:90})
  await save(image(rails,size).extract({left:0,top:250,width:W,height:H-250}),'yard-iron',{quality:78,alphaQuality:85})
}

// ---- The train, cut from flat magenta.
function bounds(d,{width,height},least){
  let l=width,t=height,r=0,b=0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(d[(y*width+x)*4+3]>least){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const left=Math.max(0,l-3),top=Math.max(0,t-3)
  return {left,top,width:Math.min(width,r+4)-left,height:Math.min(height,b+4)-top}
}
async function car(name){
  const {data:d,info}=await pixels(name)
  for(let i=0;i<d.length;i+=4){
    let a=1-clamp((Math.min(d[i],d[i+2])-d[i+1]-26)/190)
    if(a<.05)a=0
    if(a<1&&a>0){
      // Take the magenta back out of each soft edge.
      d[i]=clamp((d[i]-(1-a)*255)/a,0,255);d[i+2]=clamp((d[i+2]-(1-a)*255)/a,0,255);d[i+1]=Math.min(255,d[i+1]/a)
      const most=d[i+1]+14
      d[i]=Math.min(d[i],most);d[i+2]=Math.min(d[i+2],most)
    }
    d[i+3]=Math.round(255*a)
  }
  const frame=bounds(d,info,40)
  console.log(name,'at',frame.left,frame.top)
  return image(d,info).extract(frame)
}
async function train(){
  await save(await car('june-yard-coach'),'yard-coach',{quality:88,alphaQuality:95})
  const soft=await (await car('june-yard-engine')).webp({quality:88,alphaQuality:95}).toBuffer()
  const {data:d,info}=await sharp(soft).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // Close the gaps under the running board. The film draws the wheels there.
  for(let y=600;y<735;y++)for(let x=625;x<1022;x++){
    const i=(y*info.width+x)*4,k=d[i+3]/255
    if(k<1){[46,26,18].forEach((v,j)=>d[i+j]=Math.round(d[i+j]*k+v*(1-k)));d[i+3]=255}
  }
  // The name lies along the painted plate, in its perspective.
  const [a,b,e]=[[285,223],[400,280.5],[285,264]],w=115,h=41
  const lean=[(b[0]-a[0])/w,(b[1]-a[1])/w,(e[0]-a[0])/h,(e[1]-a[1])/h,...a].join(' ')
  const plate=`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}"><g transform="matrix(${lean})" font-family="Georgia" font-weight="bold" font-size="25" text-anchor="middle"><text x="57" y="29.6" fill="#382b22">Fable 5</text><text x="57" y="28.2" fill="#ffe4a1">Fable 5</text></g></svg>`
  await save(image(d,info).composite([{input:Buffer.from(plate)}]),'yard-engine',{quality:90,alphaQuality:95})
}

// ---- Lamps. One pale lantern is painted. Its glass takes either light.
const red=[[30,3,6],[128,8,14],[232,28,16],[255,92,52],[255,226,190]]
const green=[[2,26,22],[4,92,72],[16,190,140],[82,255,208],[228,255,240]]
function lit(d,{width,height},glass,light){
  const out=Buffer.from(d)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(!glass(x,y))continue
    const i=(y*width+x)*4,level=(d[i]+d[i+1]+d[i+2])/765,k=clamp((level-.2)/.22)
    if(!k)continue
    const at=clamp((level-.28)/.72)*(light.length-1),step=Math.min(light.length-2,at|0),f=at-step
    for(let j=0;j<3;j++)out[i+j]=d[i+j]*(1-k)+(light[step][j]*(1-f)+light[step+1][j]*f)*k
  }
  return out
}
async function lamps(){
  const {data:d,info}=await pixels('june-yard-lamp'),b=bounds(d,info,8)
  const glass=(x,y)=>y>b.top+b.height*.27&&y<b.top+b.height*.6&&x>b.left+b.width*.07&&x<b.left+b.width*.93
  const height=420,width=Math.round(height*b.width/b.height)
  const pair=await Promise.all([red,green].map(async light=>
    sharp(await image(lit(d,info,glass,light),info).extract(b).png().toBuffer()).resize(width,height).toBuffer()))
  await save(sharp({create:{width:width*2,height,channels:4,background:'#0000'}})
    .composite(pair.map((input,i)=>({input,left:i*width,top:0}))),'yard-lamps',{quality:90,alphaQuality:95})
}
async function bridge(){
  const {data:d,info}=await pixels('june-yard-bridge'),{width,height}=info
  let l=width,t=height,r=0,b=0
  for(let y=560;y<height*.65;y++)for(let x=900;x<1090;x++){
    const i=(y*width+x)*4
    if(d[i+3]>200&&d[i]+d[i+1]+d[i+2]>420){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  }
  const glass=(x,y)=>x>=l-4&&x<=r+4&&y>=t-4&&y<=b+4
  const stop=lit(d,info,glass,red),clear=lit(d,info,glass,green)
  // The film fills the dark margin to the left of the post.
  for(const layer of [stop,clear])for(let y=0;y<height;y++)for(let x=0;x<668;x++)layer[(y*width+x)*4+3]=0
  await save(image(stop,info).extract({left:660,top:0,width:Math.min(720,width-660),height}),'yard-bridge',{quality:86,alphaQuality:95})
  await save(image(clear,info).extract({left:l-10,top:t-10,width:r-l+20,height:b-t+20}),'yard-clear',{quality:90,alphaQuality:95})
}

if(guides)await drawGuides()
else{
  await groundLayers()
  await train()
  await lamps()
  await bridge()
  const mast=await (await open('june-yard-mast')).trim({threshold:5}).toBuffer()
  await save(sharp(mast).resize({height:900}),'yard-mast',{quality:86,alphaQuality:92})
  for(const sky of ['dawn','noon','dusk'])await save((await open('june-yard-'+sky)).resize(1920),'yard-'+sky,{quality:82})
  await save((await open('june-yard-steam')).resize(960),'yard-steam',{quality:82,alphaQuality:90})
}
