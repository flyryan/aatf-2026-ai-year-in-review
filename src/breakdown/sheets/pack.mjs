// Lays each building out on its page, as large as it goes, and writes
// places.json. Run it from the repo root after a change to net.ts or words.ts:
// node --experimental-strip-types src/breakdown/sheets/pack.mjs [id ...]
import {createServer} from 'vite'
import {MeshBasicMaterial} from 'three'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/breakdown/sheets/'+p)
const {stand}=await load('skin.ts'),{net}=await load('net.ts'),{block,widths}=await load('words.ts'),{papers,margin,letters,numbers,disc}=await load('page.ts')
const plain=()=>new MeshBasicMaterial(),ink={home:plain,roof:plain,tree:plain,moon:plain,plain}
const cell=1,gap=1.5,round=2.1
const file=new URL('./places.json',import.meta.url),out=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
const ids=process.argv.slice(2).length?process.argv.slice(2):['home','school','bakery','cottage0','cottage1','cottage2','cottage3','cottage4','cottage5']
// How far a place is from a face, and nothing if it is inside.
const away=(f,p)=>{
  let inside=false,d=1e9
  f.forEach((a,k)=>{
    const b=f[(k+1)%f.length],u=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2)))
    d=Math.min(d,Math.hypot(a[0]+u[0]*t-p[0],a[1]+u[1]*t-p[1]))
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside
  })
  return inside?0:d
}
const spin=(q,r)=>{for(let i=0;i<r;i++)q=[-q[1],q[0]];return q}

for(const id of ids)for(const paper of ['letter','a4']){
  const plan=net(id,stand(ink,id).house.shape),names=letters(plan),[W,H]=papers[paper]
  const w=Math.floor((W-2*margin)/cell),h=Math.floor((H-2*margin)/cell)
  // Which cells a piece needs, y down, with room for the scissors around it.
  const kept=new Map()
  const mask=(piece,scale,turn)=>{
    const key=[piece.id,scale,turn].join();if(!kept.has(key))kept.set(key,draw(piece,scale,turn))
    return kept.get(key)
  }
  const draw=(piece,scale,turn)=>{
    const faces=piece.faces.map(f=>f.outline.map(q=>spin([q[0]*scale,-q[1]*scale],turn)))
    const dots=numbers(plan,scale,()=>turn).filter(l=>l.piece===piece.id&&l.outside).map(l=>spin([l.at[0]*scale,-l.at[1]*scale],turn))
    const all=faces.flat(),ends=(k,q,r)=>[Math.min(...all.map(p=>p[k]),...dots.map(p=>p[k]-round),q?q[k]-r:1e9),Math.max(...all.map(p=>p[k]),...dots.map(p=>p[k]+round),q?q[k]+r:-1e9)]
    // The letter goes close to its own piece, in a corner of its outline if
    // there is one, so that nothing else is ever nearer to it.
    const [a0,a1]=ends(0),[b0,b1]=ends(1),room=disc+.7;let tag,least=1e9
    for(let y=b0-room;y<=b1+room;y+=.5)for(let x=a0-room;x<=a1+room;x+=.5){
      const grow=Math.max(0,a0-x+room)+Math.max(0,x+room-a1)+Math.max(0,b0-y+room)+Math.max(0,y+room-b1),cost=grow*3+(x-a0)*.02+(y-b0)*.03
      if(cost>=least||dots.some(q=>Math.hypot(q[0]-x,q[1]-y)<room+round))continue
      const d=Math.min(...faces.map(f=>away(f,[x,y])))
      if(d>=disc+.9&&d<disc+2){least=cost;tag=[x,y]}
    }
    const [x0,x1]=ends(0,tag,room),[y0,y1]=ends(1,tag,room)
    const nx=Math.ceil((x1-x0)/cell),ny=Math.ceil((y1-y0)/cell),cells=[],reach=gap+cell*.71
    for(let j=-2;j<ny+2;j++)for(let i=-2;i<nx+2;i++){
      const p=[x0+(i+.5)*cell,y0+(j+.5)*cell]
      if(dots.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<round+.4)||Math.hypot(tag[0]-p[0],tag[1]-p[1])<room+.4||faces.some(f=>away(f,p)<reach))cells.push([i,j])
    }
    return {cells,nx,ny,x0,y0,tag}
  }
  // The words keep their distance too: a glue number is not a step number.
  const box=(x,y,pad)=>{
    const nx=Math.ceil(x),ny=Math.ceil(y),cells=[]
    for(let j=-pad;j<ny+pad;j++)for(let i=-pad;i<nx+pad;i++)cells.push([i,j])
    return {cells,nx,ny,x0:0,y0:0}
  }
  const why={}
  const fail=k=>{why[k]=(why[k]??0)+1}
  const attempt=(scale,words,where)=>{
    const used=new Uint8Array(w*h),places={},main=mask(plan.pieces[0],scale,0)
    const free=(m,x,y)=>{
      // The cell that was in the way last time is most likely in the way again.
      const hit=n=>{const X=x+m.cells[n][0],Y=y+m.cells[n][1];return X>=0&&Y>=0&&X<w&&Y<h&&used[Y*w+X]}
      if(hit(m.last??0))return false
      for(let n=0;n<m.cells.length;n++)if(hit(n)){m.last=n;return false}
      return true
    }
    const put=(m,x,y)=>{for(const [i,j] of m.cells){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<w&&Y<h)used[Y*w+X]=1}}
    // The cheapest free place, trying the cheapest first.
    const best=(options,cost)=>{
      const tries=options.flatMap(m=>{
        const l=[]
        for(let y=0;y<=h-m.ny;y++)for(let x=0;x<=w-m.nx;x++)l.push({m,x,y,c:cost(x+m.nx/2,y+m.ny/2)+(m.extra??0)})
        return l
      }).sort((a,b)=>a.c-b.c)
      const found=tries.find(t=>free(t.m,t.x,t.y))
      if(found)put(found.m,found.x,found.y)
      return found
    }
    if(main.nx>w||main.ny>h)return fail('main')
    const x=Math.round((w-main.nx)*where[0]),y=Math.round((h-main.ny)*where[1])
    put(main,x,y);places.house=[x*cell-main.x0,y*cell-main.y0,0]
    const text=best([box(words.w,words.h,3)],(x,y)=>x*.4+(h-y));if(!text)return fail('words')
    const tags={},tag=(id,x,y,m)=>{tags[id]=[x*cell-m.x0+m.tag[0],y*cell-m.y0+m.tag[1]]},order=plan.pieces.slice(1).map(p=>({p,m:mask(p,scale,0)})).sort((a,b)=>b.m.cells.length-a.m.cells.length)
    for(const {p,m} of order){
      const f=best([m,...[1,3].map(r=>({...mask(p,scale,r),turn:r,extra:30}))],(x,y)=>(h-y)*.8+Math.abs(x-w*.62)*.35);if(!f)return fail(p.id)
      places[p.id]=[f.x*cell-f.m.x0,f.y*cell-f.m.y0,f.m.turn??0];tag(p.id,f.x,f.y,f.m)
    }
    tag('house',x,y,main)
    return {scale:+scale.toFixed(4),words:[text.x*cell,text.y*cell,words.w],pieces:places,tags}
  }
  const all=plan.pieces[0].faces.flatMap(f=>f.outline),span=k=>Math.max(...all.map(q=>q[k]))-Math.min(...all.map(q=>q[k]))
  const top=Math.min((W-2*margin)/span(0),(H-2*margin)/span(1))
  let found
  for(let scale=top;!found&&scale>top*.5;scale*=.985)for(const wide of widths){
    for(const where of [[.5,0],[0,0],[1,0],[.5,.5]]){found=attempt(scale,block(id,wide,names),where);if(found)break}
    if(found)break
  }
  const round3=v=>v.map(n=>+n.toFixed(3))
  for(const k of ['pieces','tags'])for(const n in found[k])found[k][n]=round3(found[k][n])
  ;(out[id]??={})[paper]=found
  console.log(id,paper,'1 unit =',found.scale.toFixed(1),'mm, front wall',(plan.shape.w*found.scale).toFixed(0),'mm, words',found.words[2],JSON.stringify(why))
}
writeFileSync(file,'{\n'+Object.entries(out).map(([id,v])=>`"${id}":{\n${Object.entries(v).map(([p,o])=>`  "${p}":${JSON.stringify(o)}`).join(',\n')}}`).join(',\n')+'\n}\n')
await server.close()
