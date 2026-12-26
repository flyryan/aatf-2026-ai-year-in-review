import * as T from 'three'
import {Portal,surface,whole} from './portal.ts'
import {bays,ceiling,floorHeight,levels,libraryCamera,radius} from './camera.ts'
import {boothVertex,brass,bookcase,cupola,libraryFloor} from './light.ts'
import {stations,routes} from './signals.ts'
import {TAU} from '../stage/math.ts'

// Cross-sections swept around the central shaft. Three draws for every
// gallery edge, brass cap and guard rail, independent of the floor count.
type Profile=[number,number][]
function* revolve(profiles:Profile[],steps=200){
  const g=new T.BufferGeometry()
  const xyz:number[]=[],uv:number[]=[],ids:number[]=[]
  const parts:[point:number,index:number][]=[]
  for(const [n,section] of profiles.entries()){
    const base=xyz.length/3
    if(n%6===0){parts.push([base,ids.length]);yield}
    section.forEach(([r,y],i)=>{
      for(let j=0;j<=steps;j++){
        const a=j/steps*TAU
        xyz.push(Math.sin(a)*r,y,Math.cos(a)*r)
        uv.push(j/steps,i/section.length)
        if(i&&j){
          const v=base+i*(steps+1)+j
          ids.push(v-steps-2,v-steps-1,v-1,v-1,v-steps-1,v)
        }
      }
    })
  }
  yield
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ids)
  // No two profiles share a point, so their normals can be worked out apart.
  const all=g.attributes.position,normal=new Float32Array(all.array.length)
  for(const [i,[from,start]] of parts.entries()){
    yield
    const [to,end]=parts[i+1]??[all.count,ids.length],part=new T.BufferGeometry()
    part.setAttribute('position',new T.BufferAttribute(all.array.subarray(from*3,to*3),3))
    part.setIndex(ids.slice(start,end).map(v=>v-from))
    part.computeVertexNormals()
    normal.set(part.attributes.normal.array,from*3)
  }
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  yield
  return g
}

function section(r:number,y:number,width:number,height=width,n=10):Profile{
  return Array.from({length:n+1},(_,j)=>[r+Math.cos(j*TAU/n)*width,y+Math.sin(j*TAU/n)*height])
}

// Share projection and lens shift with the Canvas path, including the
// straight-down view where a fixed camera up vector would flip.
export function align(c:T.PerspectiveCamera,t:number,w:number,h:number){
  const p=libraryCamera(t,w/h)
  c.position.set(...p.position)
  // A fixed up vector becomes ambiguous when looking straight down.
  // Use the direction perpendicular to the lens throughout the dive.
  c.up.set(-Math.sin(p.pitch)*Math.cos(p.heading),Math.cos(p.pitch),Math.sin(p.pitch)*Math.sin(p.heading))
  c.lookAt(...p.target)
  c.rotateZ(p.roll)
  c.fov=p.fov
  c.setViewOffset(w,h,-w*p.shiftX,-h*p.shiftY,w,h)
  c.updateProjectionMatrix()
}

// The building, a piece at a time.
export function* building(book:HTMLImageElement){
  const world=new T.Scene()
  const portal=new Portal(world,yield* surface())
  const uniforms={seconds:{value:0},viewport:{value:new T.Vector2()}}
  yield
  const tex=new T.Texture(book)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4;tex.needsUpdate=true
  const mat=(frag:string,patina?:number[])=>new T.ShaderMaterial({
    vertexShader:boothVertex,fragmentShader:frag,side:T.DoubleSide,
    uniforms:{...uniforms,books:{value:tex},
      patina:{value:new T.Vector3(...(patina??[0,0,0]))}}
  })
  const bronze=mat(brass,[.476,.255,.106])
  const gold=mat(brass,[.73,.478,.167])
  const iron=mat(brass,[.094,.098,.096])
  const add=(shape:T.BufferGeometry,m:T.Material)=>{
    const mesh=new T.Mesh(shape,m)
    world.add(mesh)
    return mesh
  }
  // Five rows in each hand-painted bay. The books and the lamp sockets
  // both repeat exactly fifty times at the same longitude.
  const cylinder=new T.CylinderGeometry(radius,radius,ceiling,bays*4,1,true)
  add(cylinder,mat(bookcase)).position.y=ceiling*.5
  const arches:Profile[]=[],decks:Profile[]=[],rims:Profile[]=[]
  for(let i=0;i<=levels;i++){
    const y=i*floorHeight
    decks.push([[radius+.05,y-.48],[21.36,y-.41],[21.26,y-.33],[20.98,y-.269],[20.84,y-.12],[20.92,y+.035],[22.05,y+.035]])
    arches.push(section(20.903,y-.096,.055,.091,8),section(21.344,y-.382,.084,.067,8))
    rims.push(section(20.912,y+.023,.044,.05,6))
    if(i>0&&i<levels){
      arches.push(section(20.951,y+.841,.065))
      decks.push(section(20.959,y+.346,.025,.043,6))
      rims.push(section(20.94,y+.899,.03,.015,6),section(20.958,y+.204,.022,.022,6))
    }
  }
  // Windowed clerestory under a skylight, with a lip around the pool.
  arches.push(section(15.38,.058,.165,.11),section(16.02,.046,.056))
  rims.push(section(15.224,.034,.04),section(15.66,.04,.026))
  for(let j=1;j<=6;j++){
    const a=1.412*j/6
    arches.push(section(radius*Math.cos(a)-.025,ceiling+11.9*Math.sin(a),.1,.112))
  }
  add(yield* revolve(decks),iron)
  add(yield* revolve(arches),bronze)
  add(yield* revolve(rims),gold)
  const base=new T.CircleGeometry(22.01,180)
  add(base,mat(libraryFloor)).rotation.x=-Math.PI*.5
  const roof=new T.SphereGeometry(radius,160,48,0,TAU,0,Math.PI/2)
  const cap=add(roof,mat(cupola))
  cap.scale.y=12/radius;cap.position.y=ceiling
  yield
  function bar(count:number,g:T.BufferGeometry,m:T.Material){
    const inst=new T.InstancedMesh(g,m,count)
    inst.frustumCulled=false
    return inst
  }
  const n=bays*3
  const pillar=bar(bays,new T.CylinderGeometry(.124,.124,ceiling,12),bronze)
  const rails=bar(n*(levels-1),new T.CylinderGeometry(.025,.04,.834,7),bronze)
  const bead=bar(n*(levels-1),new T.SphereGeometry(.055,7,5),gold)
  const capstone=bar(bays*levels,new T.CylinderGeometry(.18,.26,.287,10),gold)
  yield
  const off=new T.Matrix4()
  const place=(r:number,a:number,y:number)=>off.makeTranslation(r*Math.sin(a),y,r*Math.cos(a))
  for(let k=0;k<bays;k++){
    const a=k*TAU/bays
    pillar.setMatrixAt(k,place(21.925,a,ceiling*.5))
    for(let j=0;j<levels;j++)capstone.setMatrixAt(k*levels+j,place(21.933,a,j*floorHeight+.148))
  }
  for(let k=0;k<n;k++){
    if(k%50===0)yield
    const a=k*TAU/n
    for(let j=1;j<levels;j++){
      const idx=k*(levels-1)+j-1
      rails.setMatrixAt(idx,place(20.951,a,j*floorHeight+.425))
      bead.setMatrixAt(idx,place(20.951,a,j*floorHeight+.675))
    }
  }
  yield
  const lamps=stations(uniforms)
  yield
  const messages=routes(uniforms)
  world.add(pillar,rails,bead,capstone,lamps,messages)
  // Three.js measures each shape when it first draws it. None of these changes any more.
  for(const shape of world.children as T.Mesh[]){
    if(shape instanceof T.InstancedMesh)shape.computeBoundingSphere()
    else shape.geometry.computeBoundingSphere()
    yield
  }
  return {world,portal,book:tex,uniforms}
}
type Building=ReturnType<typeof building> extends Generator<void,infer T>?T:never
export class Library{
  private world:T.Scene
  portal:Portal
  private eye=new T.PerspectiveCamera(61,16/9,.05,135)
  private book:T.Texture
  private uniforms:Building['uniforms']
  constructor(book:HTMLImageElement,parts=whole(building(book))){
    this.world=parts.world;this.portal=parts.portal
    this.book=parts.book;this.uniforms=parts.uniforms
  }
  get views(){return [[this.world,this.eye],this.portal.view] as const}
  draw(renderer:T.WebGLRenderer,t:number,w:number,h:number){
    const c=this.eye
    align(c,t,w,h)
    this.portal.prepare(t,h)
    this.uniforms.viewport.value.set(w,h)
    this.uniforms.seconds.value=t
    renderer.render(this.world,c)
  }
  dispose(){
    const materials=new Set<T.Material>()
    this.world.children.forEach(child=>{
      const mesh=child as T.Mesh<T.BufferGeometry,T.Material>
      mesh.geometry.dispose()
      materials.add(mesh.material)
      if(mesh instanceof T.InstancedMesh)mesh.dispose()
    })
    materials.forEach(m=>m.dispose())
    this.book.dispose()
  }
}
