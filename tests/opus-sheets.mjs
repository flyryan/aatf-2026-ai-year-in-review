import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// The cut and fold sheets: what is drawn on the page has to fold up into the
// building that stands in the town.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
const load=p=>server.ssrLoadModule(p)
const {folded,edge,home}=await load('/src/breakdown/sheets/net.ts'),{stand}=await load('/src/breakdown/sheets/skin.ts')
const {areas,around,parts,printable}=await load('/src/breakdown/sheets/print.ts'),{papers,margin}=await load('/src/breakdown/sheets/page.ts')
const {Matrix4,Vector3}=await load('three')
test.after(()=>server.close())
const ids=['home','school','bakery','cottage0','cottage1','cottage2','cottage3','cottage4','cottage5']
const all=new Map(ids.map(id=>[id,parts(id)]))
const long=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const each=f=>{for(const [id,s] of all)for(const p of s.net.pieces)f(p,s,id)}

// How deep a point is inside a polygon. Below zero it is outside.
function depth(p,shape){
  let inside=false,d=1e9
  shape.forEach((a,i)=>{
    const b=shape[(i+1)%shape.length],u=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2)))
    d=Math.min(d,long([a[0]+u[0]*t,a[1]+u[1]*t],p))
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside
  })
  return inside?d:-d
}
const dots=(s,step)=>s.flatMap((a,i)=>{const b=s[(i+1)%s.length],n=Math.max(1,Math.ceil(long(a,b)/step));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const apart=(a,b,step)=>-Math.max(...dots(a,step).map(p=>depth(p,b)),...dots(b,step).map(p=>depth(p,a)))

test('every fold is one edge of two faces, and every tab is as long as the edge it is glued to',()=>each((p,s,id)=>{
  for(const f of p.faces){
    if(f.on){
      const [a,b]=edge(f),on=p.faces.find(q=>q.id===f.on).outline
      assert(on.some((q,i)=>long(q,b)<1e-9&&long(on[(i+1)%on.length],a)<1e-9),`${id} ${p.id}/${f.id}`)
    }
    if(f.tab)assert(Math.abs(long(...edge(f))-long(...f.tab.edge))<1e-6,`${id} tab ${f.tab.n}`)
  }
}))
test('no two faces of a flat sheet overlap',()=>each((p,s,id)=>{
  p.faces.forEach((a,i)=>p.faces.slice(i+1).forEach(b=>{
    assert(apart(a.outline,b.outline,.02)>-1e-6,`${id} ${p.id}: ${a.id} over ${b.id}`)
  }))
}))
const meets=(p,s,slip)=>{
  const where=new Map(s.net.pieces.map(q=>[q.id,folded(q,()=>1,slip)]))
  return p.faces.filter(f=>f.tab).map(f=>{
    const [b,a]=edge(f),t=f.tab,q=s.net.pieces.find(x=>x.id===t.piece),at=(P,F,[x,y])=>new Vector3(x,y,0).applyMatrix4(where.get(P.id).get(F)).applyMatrix4(P.base)
    return {f,t,gap:Math.max(at(p,f.on,a).distanceTo(at(q,t.face,t.edge[0])),at(p,f.on,b).distanceTo(at(q,t.face,t.edge[1])))}
  })
}
test('folded, every tab meets its edge',()=>each((p,s,id)=>{
  for(const {f,t,gap} of meets(p,s,false))if(t.piece===p.id)assert(gap<1e-6,`${id} ${p.id}/${f.id} is ${gap} away`)
  // The town is built of thick card, and hangs its bell and its sign loosely.
  for(const {f,t,gap} of meets(p,s,true))assert(gap<(/bell|arm/.test(p.id)?.2:.1),`${id} ${p.id}/${f.id} is ${gap} away with card`)
}))
test('the home is the one that stands on the hill',()=>{
  const text=readFileSync(new URL('../src/opus/stage.ts',import.meta.url),'utf8').match(/this\.home=new House\(ink,(\{[\s\S]*?\})\)\n/)[1]
  const stock=(paper,ink,glow=0,tag=0)=>({paper,ink,glow,tag}),teal=stock(0x2f8792,0x0b3d4c)
  assert.deepEqual(new Function('stock','teal','return '+text)(stock,teal),home)
})
test('folded, the sheet has every surface of the building in its place',()=>{
  const ink=Object.fromEntries(['home','roof','tree','moon','plain'].map(k=>[k,()=>({})])),name=c=>c.map(v=>Math.round(v*500)).join(),v=new Vector3()
  for(const [id,s] of all){
    // Position and the place in the handwriting, for each corner.
    const there=new Set
    for(const p of s.net.pieces)for(const [face,m] of folded(p)){
      const to=p.base.clone().multiply(m)
      for(const tri of s.film.get(p.id+'/'+face)??[])there.add(tri.map(c=>name([...v.set(...c.slice(0,3)).applyMatrix4(to).toArray(),c[14],c[15]])).join(' '))
    }
    const {house}=stand(ink,id),{shape}=house,lost=[]
    let count=0
    house.root.updateMatrixWorld(true)
    house.root.traverse(o=>{
      if(!o.geometry)return
      const xyz=o.geometry.getAttribute('position'),place=o.geometry.getAttribute('place')
      for(let i=0;i<xyz.count;i+=3){
        const q=[0,1,2].map(j=>v.fromBufferAttribute(xyz,i+j).applyMatrix4(o.matrixWorld).toArray()),flat=q.map((c,j)=>name([...c,place.getX(i+j),place.getY(i+j)])).join(' ')
        count++
        if(!there.has(flat))lost.push(q)
      }
    })
    // Chimneys and tower posts are cut where they go into the roof, and steep
    // roofs lose a corner that would touch the gable. Nothing else is missing.
    const {w,d,h,peak,chimney}=shape,near=q=>q.every(([x,y,z])=>
      (chimney&&Math.abs(x-chimney[0])<.24&&Math.abs(z-chimney[1])<.24&&y>h)||
      (id==='school'&&Math.abs(x)<.47&&Math.abs(z)<.47&&y<3.11)||
      (Math.abs(z)>d/2-.01&&y<h+peak+.2&&y>h-.3))
    const odd=lost.filter(q=>!near(q))
    assert.equal(odd.length,0,`${id}: ${odd.length} of ${count} missing, first ${JSON.stringify(odd[0])}`)
  }
})

const pages=new Map
for(const id of ids)for(const paper of ['letter','a4'])pages.set(id+' '+paper,await printable(id,paper,f=>'/'+f))
const points=d=>d.split('Z').filter(Boolean).map(s=>s.slice(1).split('L').map(p=>p.split(' ').map(Number)))
const drawn=(svg,kind)=>[...svg.matchAll(new RegExp(`<path data-line="${kind}"(?: data-piece="(\\w+)")? d="([^"]+)"`,'g'))].map(m=>({piece:m[1],loops:points(m[2])}))
const numbers=(svg,kind)=>[...svg.matchAll(new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)" [^>]*?font-size="([\\d.]+)"[^>]*? data-${kind}="(\\d+)"`,'g'))].map(m=>({n:+m[4],at:[+m[1],+m[2]-m[3]*.35]}))

test('each page fits its paper with room for the printer, and prints under the site policy',()=>{
  for(const [name,svg] of pages){
    const [W,H]=papers[name.split(' ')[1]],cut=drawn(svg,'cut').map(c=>c.loops[0])
    assert.match(svg,name.endsWith('a4')?/^<svg [^>]*width="210mm" height="297mm" viewBox="0 0 210 297"/:/^<svg [^>]*width="8.5in" height="11in" viewBox="0 0 215.9 279.4"/)
    for(const loop of cut)for(const [x,y] of loop)assert(x>margin-.01&&y>margin-.01&&x<W-margin+.01&&y<H-margin+.01,`${name} at ${x} ${y}`)
    cut.forEach((a,i)=>cut.slice(i+1).forEach(b=>assert(apart(a,b,1)>1.5,name+': two pieces touch')))
    for(const t of svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)){
      const [x,y]=[+t[1],+t[2]]
      assert(x>=margin-1&&x<W-margin&&y>margin&&y<=H-margin+.6,`${name}: words at ${x} ${y}`)
    }
    assert.doesNotMatch(svg,/<style|style=|data:|blob:|<script|NaN|undefined/)
    // Each number is on a tab and at the place where it is glued.
    const tabs=new Set(numbers(svg,'tab').map(t=>t.n)),glue=new Set(numbers(svg,'glue').map(t=>t.n))
    for(const n of tabs)assert(glue.has(n),`${name}: nowhere to glue ${n}`)
    assert.equal((svg.match(/data-line="mountain"/g)??[]).length>8,true)
  }
})

test('every painted area covers its triangles, and every wall and roof keeps its handwriting',()=>{
  const size=l=>l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2
  for(const id of ids){
    const {film,more}=parts(id)
    for(const key of new Set([...film.keys(),...more.keys()])){
      const list=areas([...film.get(key)??[],...more.get(key)??[]])
      for(const a of list){
        const want=a.shapes.reduce((s,t)=>s+size(t),0),got=around(a.shapes).reduce((s,l)=>s+size(l),0)
        assert(Math.abs(want-got)<2e-3+want*.003,`${id} ${key}: ${got} of ${want}`)
      }
      // Nothing but a tab shows its blank side.
      const f=all.get(id).net.pieces.find(p=>p.id===key.split('/')[0]).faces.find(f=>f.id===key.split('/')[1])
      if(!f.tab)for(const t of [...film.get(key)??[],...more.get(key)??[]]){
        // The blank side is a card's thickness above the printed one.
        const blind=t[0][5]>.7&&t[0][13]<.2&&t[0][2]>.015&&[0,1,2].every(i=>t[0][6+i]===t[0][10+i])
        assert(!blind,`${id} ${key} lies face down`)
      }
      if(/^house\/(front|left|right|back)$|house\/.*-roof$/.test(key))assert(list.some(a=>a.map&&a.shapes.length),`${id} ${key} has no handwriting`)
    }
  }
})

test('the steps name the numbers they mean',()=>{
  const n=(piece,face)=>all.get('school').net.pieces.find(p=>p.id===piece).faces.find(f=>f.tab?.piece==='lid'&&f.on===face).tab.n
  assert.deepEqual([n('tower','front'),n('bell','front')],[12,16])
  assert.match(pages.get('school letter'),/12 and 16/)
})

test('every word, number and letter on the page stands clear and belongs to one piece',()=>{
  const off=([x,y],loop)=>Math.min(...loop.map((a,i)=>{
    const b=loop[(i+1)%loop.length],u=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((x-a[0])*u[0]+(y-a[1])*u[1])/(u[0]**2+u[1]**2)))
    return Math.hypot(a[0]+u[0]*t-x,a[1]+u[1]*t-y)
  }))
  for(const [name,svg] of pages){
    // As wide as Work Sans sets it, near enough, and as tall as its capitals.
    const texts=[...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" ([^>]*)>([^<]*)<\/text>/g)].map(([,x,y,more,text])=>{
      const big=+more.match(/font-size="([\d.]+)"/)[1],wide=text.length*big*(more.includes('Newsreader')?.44:/^\d+$/.test(text)?.62:.48),left=+x-(more.includes('middle')?wide/2:0)
      return {text,big,kind:more.match(/data-(tab|glue)/)?.[1]??(more.includes('fill="#fff"')?'letter':'words'),box:[left,+y-big*.7,left+wide,+y]}
    })
    const gap=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
    texts.forEach((a,i)=>texts.slice(i+1).forEach(b=>{
      const least=[a,b].some(t=>t.kind==='glue')&&[a,b].some(t=>t.kind==='words')?2:.25
      assert(gap(a.box,b.box)>least,`${name}: "${a.text}" and "${b.text}" are ${gap(a.box,b.box).toFixed(2)} mm apart`)
    }))
    for(const t of texts)assert(t.big>=1.6,`${name}: "${t.text}" is ${t.big} mm`)
    const cuts=drawn(svg,'cut'),tags=[...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#000" data-tag="(\w+)"/g)].map(m=>({at:[+m[1],+m[2]],r:+m[3],piece:m[4]}))
    assert.deepEqual(tags.map(t=>t.piece).sort(),cuts.map(c=>c.piece).sort())
    for(const {at,r,piece} of tags){
      const near=cuts.map(c=>({piece:c.piece,d:off(at,c.loops[0]),inside:depth(at,c.loops[0])>0})).sort((a,b)=>a.d-b.d)
      assert(near.every(c=>!c.inside)&&near[0].piece===piece&&near[0].d>r+.3,`${name}: the letter for ${piece} stands by ${near[0].piece}`)
      assert(!near[1]||near[1].d>near[0].d+.8,`${name}: the letter for ${piece} could be for ${near[1]?.piece}`)
      for(const t of texts)if(t.kind!=='letter')assert(Math.hypot(Math.max(0,t.box[0]-at[0],at[0]-t.box[2]),Math.max(0,t.box[1]-at[1],at[1]-t.box[3]))>r+.25,`${name}: "${t.text}" touches the letter for ${piece}`)
    }
  }
})

// From here on nothing is known but the page: solid lines, two kinds of fold
// line and the numbers. The faces come from cutting each piece along its
// folds. Then the folds are closed, a mountain one way and a valley the other,
// until edges that carry the same number meet. No angle is ever looked up.
const same=(a,b)=>long(a,b)<.004
function cutout(svg,piece){
  const cut=drawn(svg,'cut').find(c=>c.piece===piece).loops[0]
  let faces=[cut]
  const folds=[]
  const put=(face,p)=>{
    if(face.some(q=>same(q,p)))return face
    const i=face.findIndex((a,k)=>{const b=face[(k+1)%face.length];return Math.abs(long(a,p)+long(p,b)-long(a,b))<1e-4})
    return i<0?undefined:[...face.slice(0,i+1),p,...face.slice(i+1)]
  }
  for(const [kind,way] of [['mountain',1],['valley',-1]])for(const {loops:[[a,b]]} of drawn(svg,kind)){
    for(const [i,face] of faces.entries()){
      const f=put(face,a),g=f&&put(f,b)
      if(!g)continue
      const j=g.findIndex(q=>same(q,a)),k=g.findIndex(q=>same(q,b)),turn=[...g.slice(j),...g.slice(0,j)],at=(k-j+g.length)%g.length
      const one=turn.slice(0,at+1),two=[...turn.slice(at),turn[0]]
      if(one.length<3||two.length<3)continue
      faces.splice(i,1,one,two);folds.push({a,b,way});break
    }
  }
  const holds=(f,p)=>f.some(q=>same(q,p))
  for(const f of folds)f.faces=faces.flatMap((s,i)=>holds(s,f.a)&&holds(s,f.b)&&s.some((q,k)=>{const r=s[(k+1)%s.length];return same(q,f.a)&&same(r,f.b)||same(q,f.b)&&same(r,f.a)})?[i]:[])
  return {cut,faces,folds}
}
// Turn about the line from a to b by an angle, as twelve numbers.
const turned=(a,b,t)=>{
  const u=[b[0]-a[0],b[1]-a[1],0],l=Math.hypot(...u);u[0]/=l;u[1]/=l
  const m=new Matrix4().makeRotationAxis(new Vector3(...u),t)
  return new Matrix4().makeTranslation(a[0],a[1],0).multiply(m).multiply(new Matrix4().makeTranslation(-a[0],-a[1],0))
}
function close(svg,piece){
  const {faces,folds}=cutout(svg,piece),tabs=numbers(svg,'tab'),glue=numbers(svg,'glue')
  const isTab=faces.map(f=>tabs.find(t=>depth(t.at,f)>0)),root=faces.indexOf([...faces].sort((a,b)=>folds.filter(f=>f.faces.includes(faces.indexOf(b))).length-folds.filter(f=>f.faces.includes(faces.indexOf(a))).length)[0])
  // Which face hangs on which.
  const tree=[],seen=new Set([root])
  for(let grew=true;grew;){
    grew=false
    for(const f of folds){
      const [p,q]=f.faces,from=seen.has(p)&&!seen.has(q)?p:seen.has(q)&&!seen.has(p)?q:-1
      if(from<0)continue
      const to=from===p?q:p,s=faces[to],k=s.findIndex((v,i)=>same(v,f.a)&&same(s[(i+1)%s.length],f.b))
      // The page runs its y down, so its faces run the other way round too.
      tree.push({from,to,a:k<0?f.b:f.a,b:k<0?f.a:f.b,way:f.way});seen.add(to);grew=true
    }
  }
  assert.equal(seen.size,faces.length,piece+' falls apart')
  const free=tree.filter(t=>!isTab[t.to]),where=x=>{
    const m=[];m[root]=new Matrix4()
    for(const t of tree){const i=free.indexOf(t);m[t.to]=m[t.from].clone().multiply(turned(t.a,t.b,i<0?0:x[i]*t.way))}
    return m
  }
  const joins=[],used=new Set,middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
  for(const t of tree)if(isTab[t.to]){
    const own=middle(t.a,t.b),g=glue.filter(g=>g.n===isTab[t.to].n&&!used.has(g)).sort((a,b)=>long(a.at,own)-long(b.at,own))[0]
    if(!g)continue
    // The face the number stands beside, and its edge that the tab would fit.
    const [i,near]=faces.map((s,i)=>[i,isTab[i]?1e9:-depth(g.at,s)]).sort((a,b)=>a[1]-b[1])[0]
    if(near>2.9)continue
    const s=faces[i],fits=s.map((a,k)=>[a,s[(k+1)%s.length]]).filter(([a,b])=>Math.abs(long(a,b)-long(t.a,t.b))<.01&&!folds.some(f=>same(f.a,a)&&same(f.b,b)||same(f.a,b)&&same(f.b,a)))
    const [a,b]=fits.sort((p,q)=>long(middle(...p),g.at)-long(middle(...q),g.at))[0]??[]
    used.add(g);joins.push({t,i,a,b,exact:!!a})
  }
  const off=x=>{
    const m=where(x),r=[],p=new Vector3(),q=new Vector3()
    for(const {t,i,a,b,exact} of joins){
      if(exact)for(const [u,v] of [[t.a,a],[t.b,b]]){
        p.set(...u,0).applyMatrix4(m[t.from]);q.set(...v,0).applyMatrix4(m[i]);r.push(p.x-q.x,p.y-q.y,p.z-q.z)
      }else{
        // Too short to be the edge itself: the tab lies flat behind the face.
        const back=m[i].clone().invert()
        for(const u of [t.a,t.b])r.push(p.set(...u,0).applyMatrix4(m[t.from]).applyMatrix4(back).z)
      }
    }
    return r
  }
  // Close everything a little further each time, always towards less gap.
  // The page says that a strip between a valley and a mountain folds flat.
  let x=free.map(t=>t.way<0?2:free.some(o=>o.way<0&&o.to===t.from)?3:.7),r=off(x),damp=1
  const size=r=>r.reduce((s,v)=>s+v*v,0)
  for(let step=0;step<400&&size(r)>1e-14;step++){
    const J=x.map((_,i)=>{const h=1e-6,y=[...x];y[i]+=h;return off(y).map((v,k)=>(v-r[k])/h)})
    const A=J.map((a,i)=>J.map((b,j)=>a.reduce((s,v,k)=>s+v*b[k],0)+(i===j?damp:0))),g=J.map(a=>a.reduce((s,v,k)=>s+v*r[k],0))
    for(let i=0;i<g.length;i++)for(let k=i+1;k<g.length;k++){const f=A[k][i]/A[i][i];for(let j=i;j<g.length;j++)A[k][j]-=f*A[i][j];g[k]-=f*g[i]}
    for(let i=g.length-1;i>=0;i--){for(let j=i+1;j<g.length;j++)g[i]-=A[i][j]*g[j];g[i]/=A[i][i]}
    const y=x.map((v,i)=>Math.max(0,Math.min(Math.PI+.2,v-g[i]))),s=off(y)
    if(size(s)<size(r)){x=y;r=s;damp=Math.max(1e-9,damp*.4)}else damp*=5
  }
  return {gap:Math.max(...r.map(Math.abs)),joins,faces,where:where(x),angles:free.map((t,i)=>x[i]*t.way*180/Math.PI),isTab}
}
test('the printed page folds up into the building, by its lines and numbers alone',()=>{
  for(const [name,svg] of pages){
    const id=name.split(' ')[0],{net:{shape:{w,d,h,peak},pieces}}=all.get(id)
    for(const {piece} of drawn(svg,'cut')){
      const inside=pieces.find(p=>p.id===piece).faces.filter(f=>f.tab?.piece===piece).length
      if(!inside)continue
      const {gap,joins,faces,where,isTab}=close(svg,piece)
      assert.equal(joins.filter(j=>j.exact||piece==='house').length,inside,`${name} ${piece}: ${joins.length} of ${inside} tabs find their number`)
      assert(gap<.02,`${name} ${piece} stays ${gap.toFixed(3)} mm open`)
      if(piece!=='house')continue
      // A box as wide, deep and high as the building in the town.
      const p=faces.flatMap((f,i)=>isTab[i]?[]:f.map(q=>new Vector3(...q,0).applyMatrix4(where[i]))),most=(a,b)=>Math.max(...a.flatMap(u=>b.map(v=>u.distanceTo(v))))
      const c=Math.cos(Math.atan2(peak,w/2)),s=Math.sin(Math.atan2(peak,w/2))
      // Its longest line runs from an eave corner to the opposite one, or to
      // the floor. Compare against the same line of the real shape.
      const real=[];for(const x of [-1,1])for(const z of [-1,1])real.push([x*w/2,0,z*d/2],[x*(w/2+.2*c),h-.2*s,z*(d/2+.17)],[0,h+peak,z*(d/2+.17)])
      const k=JSON.parse(readFileSync(new URL('../src/breakdown/sheets/places.json',import.meta.url)))[id][name.split(' ')[1]].scale
      const want=most(real.map(v=>new Vector3(...v)),real.map(v=>new Vector3(...v)))*k
      assert(Math.abs(most(p,p)-want)<.05,`${name}: ${most(p,p)} mm across, not ${want}`)
    }
  }
})
