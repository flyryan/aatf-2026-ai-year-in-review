import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The station of the two films, without a graphics card.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())

test('road and river lie on the rising hill as the town’s own code lays them',async()=>{
  const {ribbon,road,river,drape,Land}=await load('/src/opus/land.ts'),{stock}=await load('/src/opus/kit.ts'),{Strip}=await load('/src/ending/films/strip.ts')
  const land=new Land(stock(0x8fbb7c,0x2f6244)),paper=stock(1,1)
  for(const [path,width] of [[road,.95],[river,s=>1.7+.35*Math.sin(s*.5)]]){
    const mesh={geometry:ribbon(path,width,.04,paper).geometry()},own=ribbon(path,width,.04,paper).geometry(),strip=new Strip(mesh)
    for(const beat of [9.55,10.3,11,12.7,16]){
      land.pose(beat);drape(own,land.field);strip.lay(land.field,beat)
      for(const [name,most] of [['position',1e-5],['normal',1e-4]]){
        const a=mesh.geometry.attributes[name].array,b=own.attributes[name].array
        assert(a.every((v,i)=>Math.abs(v-b[i])<most),name+' at beat '+beat)
      }
    }
  }
})
test('the hill rests until it rises, and rests again',async()=>{
  const {Land}=await load('/src/opus/land.ts'),{stock}=await load('/src/opus/kit.ts'),land=new Land(stock(1,1))
  land.pose(9.55);const flat=land.field.slice();land.pose(3)
  assert.deepEqual(land.field,flat)
})
test('both films stand on the same clock as the score',async()=>{
  const {lasts,at}=await load('/src/ending/timing.ts'),{heard,taps,town,whale}=await load('/src/ending/films/clock.ts'),{camera}=await load('/src/ending/films/view.ts')
  assert.ok(Math.abs(at.films-150.4)<1e-9);assert.ok(Math.abs(lasts.films-38.4)<1e-9)
  assert.equal(taps.length,5)
  const {arrives}=await load('/src/ending/films/place.ts');assert.ok(arrives.wide+1<taps[0].at&&arrives.tall+1<taps[0].at,'the picture is lit before he taps')
  assert(whale.dive<=town.write[0]&&town.rise<lasts.films)
  for(let t=-1.6;t<16;t+=.05)assert(Number.isFinite(heard(t)))
  for(const [w,h] of [[1280,720],[1680,720],[590,1280]])for(let t=-1.6;t<=lasts.films+3;t+=.1){
    const v=camera({t,lasts:lasts.films,time:at.films+t,w,h,phone:w<h,low:false})
    assert([...v.position,...v.target,v.fov].every(Number.isFinite),'camera at '+t)
  }
})

test('every version in Look around has its picture, and no picture is left over',async()=>{
  const {stories}=await load('/src/ending/after/stories.ts'),{readdirSync}=await import('node:fs')
  const wanted=stories.flatMap(s=>s.says.map((_,i)=>`${s.id}-${i+1}.webp`))
  // The four sheets hold the pages that open beside both films.
  const pages=['score-phone.webp','score-wide.webp','town-phone.webp','town-wide.webp']
  assert.deepEqual(readdirSync('public/ending/films').filter(f=>f.endsWith('.webp')).sort(),[...wanted,...pages].sort())
})

test('In Look around the glass stands clear of the button in the corner and of the words, on every shape',async()=>{
  const {standing}=await load('/src/ending/after/walk.ts')
  // Pixels: where Back ends (right and foot), and how high title, time, caption and slider are together.
  for(const [w,h,right,below,words] of [[1280,720,152,64,178],[1920,1080,176,64,190],[1024,768,140,64,176],[844,390,145,64,138],[844,390,190,64,160],[932,430,150,64,138],[1194,834,150,64,180],[390,844,118,64,250],[390,664,118,64,250],[960,1280,140,64,230]]){
    const phone=w<h,{high,middle}=standing(w/h,phone,{left:(right+10)/w,top:(below+10)/h,foot:(h-words-10)/h}),wide=high*h*16/9
    const box={left:(w-wide)/2,top:(middle-high/2)*h,foot:(middle+high/2)*h},here=`${w}x${h}: `+JSON.stringify(box)
    assert.ok(box.foot<=h-words-9.9&&box.top>=0&&box.left>=0,here)
    assert.ok(box.left>=right||box.top>=below,here+' under Back')
    assert.ok(phone?wide>w*.9:high>=.52,here+' too small')
  }
  // Where there is room it stands as it always did.
  assert.deepEqual(standing(16/9,false,{left:.12,top:.1,foot:.74}),{high:.6,middle:.365})
})

test('the credits name what the licences ask for, and every logged recording',async()=>{
  const {credits}=await load('/src/ending/after/sources.ts'),{readFileSync,readdirSync}=await import('node:fs')
  for(const part of ['Wilkins, Seetharaman, Wahl and Pardo (2018)','https://doi.org/10.5281/zenodo.1442513','https://creativecommons.org/licenses/by/4.0/','Modified:','https://github.com/thepok/epic-choir','three.js authors','SIL Open Font License 1.1'])assert.ok(credits.includes(part),part)
  const link=/https:\/\/(?:freesound\.org\/people\/[^/ ]+\/sounds\/\d+\/|bigsoundbank\.com\/[a-z0-9-]+\.html)/g
  const logs=readdirSync('art',{recursive:true}).filter(f=>/\.(md|json|txt)$/.test(f)).map(f=>readFileSync('art/'+f,'utf8')).join('\n')
  const missing=[...new Set(logs.match(link))].filter(url=>!credits.includes(url))
  assert.deepEqual(missing,[],'run python3 art/ending/films/recordings.py')
})

test('both pages are laid out for a wide picture and an upright one, and what works on them stays on them',async()=>{
  const {layouts,measure,raised,townPage}=await load('/src/ending/films/layout.ts'),{head}=await load('/src/ending/films/scored.ts'),{heard,windows,fold,scene,town}=await load('/src/ending/films/clock.ts')
  const inside=([x,y,w,h],[W,H],top=0)=>x>=-1&&y>=-top-1&&x+w<=W+1&&y+h<=H+1
  for(const [name,p] of Object.entries(layouts)){
    for(const [id,{at,cut}] of Object.entries(p.parts)){
      assert.ok(cut[0]>=0&&cut[1]>=0&&cut[0]+cut[2]<=p.sheet[0]&&cut[1]+cut[3]<=p.sheet[1],name+' '+id+' lies on its sheet')
      assert.ok(Math.abs(cut[2]/at[2]-cut[3]/at[3])<.05,name+' '+id+' keeps its shape')
    }
    for(const b of name.startsWith('score')?[p.picture,p.staves,...p.clock,p.list]:[p.beat,...p.one,...p.two,p.amount])assert.ok(inside(b,p.size),name)
  }
  for(const high of [false,true]){
    const m=measure(high),[l,t,r,b]=townPage(high).clear
    assert.ok(m.right>0&&m.left<0&&m.top>m.height&&raised(windows[0]-.3,high)===0&&raised(12,high)>0);assert.ok(r>l&&b>t)
  }
  // The playhead never runs backwards, and is where the film is, but for the one pull of the hand.
  for(let t=windows[0];t<16;t+=.02){assert.ok(head(t+.02)>=head(t)-1e-6,'at '+t);if(t<10.5||t>=11.2)assert.equal(head(t),heard(t))}
  assert.ok(town.moon[1]<=fold.lift&&fold.stands-fold.lift>=2.4&&fold.down-fold.lift>=3.2-1e-9)
  scene.moves.forEach((from,i)=>assert.ok(from>=(i?scene.moves[i-1]+scene.takes:scene.set)+.3,'the paper camera rests before move '+(i+1)))
  assert.ok(scene.become[0]>=scene.moves[2]+scene.takes+.3)
})

test('the paper camera is where its picture is taken from, and its field of view points there too',async()=>{
  const {shot}=await load('/src/ending/films/marks.ts'),{scene}=await load('/src/ending/films/clock.ts'),{camera}=await load('/src/ending/films/view.ts'),{desk}=await load('/src/ending/films/place.ts'),{Vector3}=await import('three')
  for(const high of [false,true]){
    let was
    for(let t=scene.from;t<=scene.become[1];t+=1/60){
      const v=shot(t,high);if(was)assert.ok(v.eye.distanceTo(was)<.45,'no jump at '+t);was=v.eye.clone()
    }
    // At the end our own camera stands where the paper one stood.
    const [w,h]=high?[590,1280]:[1280,720],own=camera({t:31.4,w,h}),end=shot(31.4,high)
    assert.ok(new Vector3(...own.position).distanceTo(end.eye.clone().applyMatrix4(desk))<.02)
  }
})

test('pieces that are drawn together stand where each of them stands',async()=>{
  const {Bundle}=await load('/src/ending/films/bundle.ts'),{caster}=await load('/src/opus/paper.ts'),{BufferAttribute,BufferGeometry,Group,Matrix4,Mesh,ShaderMaterial,Vector3}=await import('three')
  const geometry=k=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array([0,0,0,k,0,0,0,k,0]),3));return g}
  const paper=()=>new ShaderMaterial({vertexShader:'void main(){mat4 stand=modelMatrix;gl_Position=projectionMatrix*viewMatrix*stand*vec4(position,1.);}'})
  const root=new Group(),house=new Group(),one=paper(),other=paper(),pieces=[1,2,3].map(k=>new Mesh(geometry(k),one)),alone=new Mesh(geometry(4),other),part=new Mesh(geometry(5),paper())
  part.geometry.setDrawRange(0,0);house.add(pieces[1],pieces[2]);root.add(pieces[0],house,alone,part);for(const m of [...pieces,alone])m.layers.enable(5)
  const bundle=new Bundle(root);for(const _ of bundle.build(()=>true,caster(),5));
  pieces[0].position.set(1,2,3);house.position.set(0,5,0);house.rotation.y=.7;pieces[2].scale.setScalar(2);root.updateMatrixWorld(true);bundle.lay()
  const drawn=root.children.filter(o=>o.geometry?.attributes.piece),colour=drawn.find(o=>o.material===one),shade=bundle.shade
  assert.equal(drawn.length,2);assert.equal(colour.geometry.attributes.position.count,9);assert.equal(shade.geometry.attributes.position.count,12)
  assert.ok(part.layers.isEnabled(0)&&alone.layers.isEnabled(0)&&!alone.layers.isEnabled(5)&&pieces.every(m=>m.layers.mask===0))
  const table=one.uniforms.stands.value.image.data,at=(mesh,i)=>{const g=mesh.geometry.attributes;return new Vector3().fromBufferAttribute(g.position,i).applyMatrix4(new Matrix4().fromArray(table,16*g.piece.getX(i)))}
  pieces.forEach((m,k)=>{for(let i=0;i<3;i++)assert.ok(at(colour,k*3+i).distanceTo(new Vector3().fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(m.matrixWorld))<1e-5)})
  // What cannot be seen draws nothing, and comes back.
  house.visible=false;bundle.lay();assert.equal(at(colour,4).length(),0);assert.ok(at(colour,1).length()>1&&colour.visible)
  pieces[0].visible=false;bundle.lay();assert.ok(!colour.visible&&shade.visible);house.visible=true;bundle.lay();assert.ok(at(colour,4).length()>1)
  bundle.dispose()
})

// Two scenes, part by part: the same lists, to the last number.
const alike=(a,b,what)=>{
  const all=s=>{const l=[];s.traverse(o=>{if(o.geometry)l.push(o)});return l},x=all(a),y=all(b);assert.equal(x.length,y.length,what)
  x.forEach((o,i)=>{
    const g=o.geometry,h=y[i].geometry,name=what+' '+i;assert.deepEqual(Object.keys(g.attributes).sort(),Object.keys(h.attributes).sort(),name)
    for(const k of [...Object.keys(g.attributes),'index']){
      const p=k==='index'?g.index:g.attributes[k],q=k==='index'?h.index:h.attributes[k]
      if(!p&&!q)continue
      assert.equal(p.array.constructor,q.array.constructor,name+' '+k);assert.equal(p.itemSize,q.itemSize);assert.equal(p.array.length,q.array.length,name+' '+k)
      assert(p.array.every((v,j)=>Object.is(v,q.array[j])),name+' '+k)
    }
    assert.deepEqual(g.boundingSphere,h.boundingSphere,name)
  })
}
const three=()=>load('three')
async function stage(part){
  const {Scene,Mesh}=await three(),scene=new Scene()
  return {scene,uniforms:{},part:(b,parent=scene)=>{const m=new Mesh();parent.add(m);part(b,m);return m}}
}
test('sets whose strokes are only noted at first come out as Astra’s own code draws them',async()=>{
  const {noted,carry,whole}=await load('/src/december/strokes.ts'),{Build}=await load('/src/astra/build.ts'),{town,viaduct}=await load('/src/astra/town.ts'),before=Object.getOwnPropertyDescriptors(Build.prototype)
  const makers=[]
  for(const [file,name,rest] of [['mallet','Mallet'],['carillon','Carillon','cast'],['express','Express','couple'],['keys','Keyboard','lay'],['harp','Harp','string']])makers.push([name,(await load('/src/astra/'+file+'.ts'))[name],rest])
  const {harbour}=await load('/src/astra/launch.ts')
  const run=async slowly=>{
    const drawn=[],s=await stage((b,m)=>{
      if(!slowly){m.geometry=b.geometry();return}
      Object.defineProperty(m,'geometry',{configurable:true,get(){const value=whole(b).geometry();Object.defineProperty(m,'geometry',{value,writable:true});return value}});drawn.push([b,m])
    })
    const does=slowly?noted:f=>f();let most=0
    const finish=()=>{for(const [b,m] of drawn.splice(0)){let had;for(const _ of carry(b)){const n=b.xyz.length/3;most=Math.max(most,n-(had??n));had=n}m.geometry}}
    for(const it of [town(),viaduct()])for(;;){const d=does(()=>it.next());if(d.done)break;s.part(d.value);finish()}
    for(const [,Set,rest] of makers){
      const set=does(()=>new Set(s));finish()
      if(rest)for(const it=set[rest](s);!does(()=>it.next()).done;)finish()
      finish()
    }
    does(()=>harbour(s));finish()
    return [s.scene,most]
  }
  const [a]=await run(false),[b,most]=await run(true);alike(a,b,'set')
  assert(most>6000&&most<12000,'a portion of '+most+' corners');assert.deepEqual(Object.getOwnPropertyDescriptors(Build.prototype),before)
})
test('the whale, its stars and its spray are the ones that Astra’s own code makes in one go',async()=>{
  const {Singer}=await load('/src/astra/singer.ts'),{dress}=await load('/src/december/body.ts'),{singer}=await load('/src/astra/body.ts')
  const run=async slowly=>{
    const s=await stage(()=>{}),night={},own=function*(){night.singer=new Singer(s);yield;yield* night.singer.dress(s)}();let body
    if(slowly){const it=dress(()=>own.next(),()=>night.singer);for(;;){const n=it.next();if(n.done){body=n.value;break}}}
    for(const _ of own);
    return [s.scene,night.singer,body]
  }
  const [a]=await run(false),[b,whale,body]=await run(true);alike(a,b,'part of the whale')
  assert.equal(whale.mesh.geometry,body);assert.equal(singer().attributes.position.count,body.attributes.position.count)
})
