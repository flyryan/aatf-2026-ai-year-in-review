import {BufferAttribute,BufferGeometry,type Group,Matrix4,type Mesh,type Object3D,Vector3} from 'three'
import {Sheets,pierced,stock,type Stock,type V2,type V3} from '../../opus/kit.ts'
import {House,School,Bakery,cottages,type Inks} from '../../opus/town.ts'
import {type BuildingId} from '../api.ts'
import {net,folded,home,over,lap,type Net} from './net.ts'

// What is printed on each face. Nothing is drawn again here: these are the
// town's own sheets, taken off the standing building and laid flat by undoing
// its folds. So the folded sheet is the building, down to the last letter.
const names=['position','normal','paper','ink','place','rim'] as const
const sizes=[3,3,4,4,2,4],width=20
type Corner=number[]
export type Skin=Corner[][]
// film is there when it stands. more is the paper that only shows once the
// sheet opens: tabs, floor, the doubled eave, the backs of small pieces.
// up is the back wall with its writing the right way up.
export type Skins={film:Map<string,Skin>,more:Map<string,Skin>,up:Skin}
export type Standing={house:House,flag?:Object3D,sign?:Object3D,bell?:Object3D}

const cream=stock(0xfff3da,0xc08a55),dark=stock(0x33241f,0x120c0c),red=stock(0xdc4a30,0x74160f),gold=stock(0xe9ab3e,0x8a4f12)
export const blank=stock(0xfffaf0,0xfffaf0)

export function stand(ink:Inks,id:BuildingId):Standing{
  if(id==='school'){const s=new School(ink);return {house:s.house,flag:s.flag,bell:s.bell}}
  if(id==='bakery'){const b=new Bakery(ink);return {house:b.house,sign:b.sign}}
  return {house:new House(ink,id==='home'?home:cottages[Number(id.slice(7))])}
}

function corners(g:BufferGeometry,m=new Matrix4()):Skin{
  const from=names.map(n=>g.getAttribute(n)),out:Skin=[],turn=new Matrix4().extractRotation(m),v=new Vector3()
  for(let i=0;i<from[0].count;i+=3)out.push([0,1,2].map(j=>{
    const c=from.flatMap((a,k)=>Array.from({length:sizes[k]},(_,n)=>a.array[(i+j)*sizes[k]+n]))
    return place(c,m,turn,v)
  }))
  return out
}
function place(c:Corner,m:Matrix4,turn:Matrix4,v:Vector3){
  const o=[...c]
  v.set(c[0],c[1],c[2]).applyMatrix4(m).toArray(o,0);v.set(c[3],c[4],c[5]).applyMatrix4(turn).toArray(o,3)
  return o
}
export function geometry(skin:Skin){
  const g=new BufferGeometry(),all=skin.flat()
  let at=0
  names.forEach((n,k)=>{
    const a=new Float32Array(all.length*sizes[k])
    all.forEach((c,i)=>{for(let j=0;j<sizes[k];j++)a[i*sizes[k]+j]=c[at+j]})
    g.setAttribute(n,new BufferAttribute(a,sizes[k]));at+=sizes[k]
  })
  g.computeBoundingSphere()
  return g
}
// Keep what is in front of a plane: a·x+b·y+c·z>=d.
function clip(skin:Skin,[a,b,c,d]:number[]):Skin{
  return skin.flatMap(tri=>{
    const far=tri.map(p=>a*p[0]+b*p[1]+c*p[2]-d),keep:Corner[]=[]
    tri.forEach((p,i)=>{
      const j=(i+1)%3,q=tri[j]
      if(far[i]>=0)keep.push(p)
      if(far[i]*far[j]<0){const k=far[i]/(far[i]-far[j]);keep.push(p.map((v,n)=>v+(q[n]-v)*k))}
    })
    return keep.slice(2).map((p,i)=>[keep[0],keep[i+1],p])
  })
}

export function skins(id:BuildingId,standing:Standing):{net:Net}&Skins{
  const {house}=standing,{shape}=house,plan=net(id,shape),{w,d,h,peak,chimney}=shape
  const warm:Stock={...(shape.wall??cream),glow:.32},eps=1e-4
  const film=new Map<string,Skin>(),more=new Map<string,Skin>()
  const undo=new Map<string,[Matrix4,Matrix4]>()
  for(const p of plan.pieces)for(const [face,m] of folded(p)){
    const back=p.base.clone().multiply(m).invert()
    undo.set(p.id+'/'+face,[back,new Matrix4().extractRotation(back)])
  }
  const push=(map:Map<string,Skin>,key:string,tris:Skin)=>{const l=map.get(key);if(l)l.push(...tris);else map.set(key,[...tris])}
  // One triangle, from where it stands to where it lies on its face.
  const v=new Vector3()
  const give=(key:string,tri:Corner[])=>{const [m,turn]=undo.get(key)!;push(film,key,[tri.map(c=>place(c,m,turn,v))])}
  const take=(o:Object3D,to:(tri:Corner[])=>string|undefined,cut?:number[][])=>{
    o.updateWorldMatrix(true,false)
    let list=corners((o as Mesh).geometry,o.matrixWorld)
    for(const plane of cut??[])list=clip(list,plane)
    for(const tri of list){const key=to(tri);if(key)give(key,tri)}
  }
  const all=(tri:Corner[],f:(c:Corner)=>boolean)=>tri.every(f)
  const mid=(tri:Corner[],i:number)=>(tri[0][i]+tri[1][i]+tri[2][i])/3

  const [front,walls,tiles,...extra]=house.body.children
  for(const o of front.children)if((o as Mesh).geometry)take(o,()=>'house/front')
  take(house.door.children[0],()=>'door/front')
  const slant=peak/(w/2),above=(x:number)=>[Math.sign(x)*slant,1,0,plan.roofAt(0)-.012]
  const smoke=(c:Corner)=>!!chimney&&Math.abs(c[0]-chimney[0])<.24&&Math.abs(c[2]-chimney[1])<.24&&c[1]>h
  const side=(tri:Corner[])=>{
    const [x,,z]=[tri[0][3],tri[0][4],tri[0][5]]
    return z>.7?'front':x>.7?'right':z<-.7?'back':x<-.7?'left':undefined
  }
  take(walls,tri=>all(tri,smoke)?undefined:all(tri,c=>c[2]<=-d/2+.07+eps)&&!(Math.abs(tri[0][5])>.9&&all(tri,c=>Math.abs(c[0])>=w/2-.07-eps))?'house/back':mid(tri,0)>0?'house/right':'house/left')
  if(chimney)take(walls,tri=>{
    if(!all(tri,smoke))return undefined
    const top=tri[0][4]>.7
    if(tri.some(c=>Math.abs(c[0]-chimney[0])>.2))return 'cap/'+(top||tri[0][4]<-.7?'top':side(tri))
    const s=side(tri);return s&&'chimney/'+s
  },[above(chimney[0])])
  take(tiles,tri=>mid(tri,0)>0?'house/right-roof':'house/left-roof')

  if(id==='school'){
    const y=2.05,[posts,spire,,]=(extra[0] as Group).children
    for(const x of [-1,1])take(posts,tri=>{
      if(!all(tri,c=>c[0]*x>=-eps)||all(tri,c=>c[1]<=y+.02+eps))return undefined
      if(!all(tri,c=>Math.abs(c[0])<.42&&Math.abs(c[2])<.42)||mid(tri,1)>y+1.5)return undefined
      // Each side of a post belongs to the wall it is parallel to.
      const n=tri[0]
      if(Math.abs(n[4])>.7||all(tri,c=>Math.abs(c[0])<.2))return undefined
      return 'tower/'+(Math.abs(n[5])>.7?n[2]>0?'front':'back':n[0]>0?'right':'left')
    },[above(x),[0,-1,0,-y-1]])
    take(posts,tri=>{
      if(mid(tri,1)>y+1.5||tri.some(c=>c[1]>y+1.5))return 'pole/front'
      if(!all(tri,c=>c[1]>=y+1-eps&&Math.abs(c[0])>.5&&Math.abs(c[2])>.5))return undefined
      return 'lid/'+(Math.abs(tri[0][4])>.7?'top':side(tri))
    })
    take(spire,tri=>'spire/'+(Math.abs(tri[0][5])>Math.abs(tri[0][3])?tri[0][5]>0?'front':'back':tri[0][3]>0?'right':'left'))
    take(standing.bell!.children[0],()=>'bell/front');take(standing.flag!,()=>'flag/front')
  }
  if(id==='bakery'){
    take(extra[0],tri=>all(tri,c=>c[0]<-1.5)?'arm/front':all(tri,c=>c[1]<.9)?'house/front':all(tri,c=>c[1]<1.1801)?'awning/edge':'awning/front')
    take(standing.sign!.children[0],()=>'sign/front')
  }

  // Paper that no camera has seen yet.
  const sheet=(piece:string,face:string,draw:(s:Sheets)=>void)=>{const s=new Sheets();draw(s);push(more,piece+'/'+face,corners(s.geometry()))}
  const card=(piece:string,face:string,points:V3[],s:Stock,origin:V2=[0,0],open:number[]=[],depth=.02)=>
    sheet(piece,face,o=>{o.origin=origin;o.board(points,depth,s,open,{...s,ink:s.paper})})
  const flat=(l:number,b:number,r:number,t:number):V3[]=>[[l,b,0],[r,b,0],[r,t,0],[l,t,0]]
  const half=w/2,right=half+d,eave=h+over
  const [door]=[shape.doorAt],wide=(shape.doorSize??[.5,.92])[0]
  card('house','front',flat(-half,0,door,.07),warm,[0,0],[1,2],.07)
  card('house','front',flat(door+wide,0,half,.07),warm,[door+wide+half,0],[2,3],.07)
  card('house','floor',flat(-half,-d,half,0),warm)
  card('house','left-eave',flat(-right,h,-half,eave),shape.roof,[lap,-over])
  card('house','right-eave',flat(half,h,right,eave),shape.roof,[lap,-over])
  for(const p of plan.pieces)for(const f of p.faces)if(f.tab&&f.id!=='neck')card(p.id,f.id,f.outline.map(([x,y]):V3=>[x,y,0]),blank)
  if(chimney)for(const [i,f] of ['front','right','back','left'].entries()){
    const top=plan.pieces[1].faces[0].outline[2][1]
    card('chimney',f,flat((2*i-1)*.17,top-.08,(2*i+1)*.17,top),red,[0,.95],[0])
  }
  if(id==='school'){
    for(const [i,f] of ['front','right','back','left'].entries())card('tower',f,flat(.83*i-.415,3.05,.83*i+.415,3.15),cream,[0,1],[0])
    const o=plan.pieces.find(p=>p.id==='bell')!.faces[2].outline,n=o.length
    card('bell','neck',flat(-.05,0,.05,.12),gold)
    for(let i=0;i<n/2-1;i++){
      const q:V2[]=[o[n-1-i],o[i],o[i+1],o[n-2-i]]
      if(Math.abs(q[0][1]-q[3][1])>eps)card('bell','rear',q.map(([x,y]):V3=>[x,y,0]),{...gold,ink:gold.paper},[0,-q[3][1]],[0,2])
    }
    card('pole','rear',flat(.03,0,.09,1),dark)
  }
  if(id==='bakery'){
    const o=plan.pieces.find(p=>p.id==='sign')!.faces[1].outline
    card('sign','rear',[o[0],o[1],o[2],o[5]].map(([x,y]):V3=>[x,y,0]),gold)
    card('sign','rear',[o[2],o[3],o[4],o[5]].map(([x,y]):V3=>[x,y,0]),gold)
    card('arm','rear',flat(-.4,.03,.4,.09),dark)
  }
  // Boards in the town are written on both sides. A printed sheet is not.
  for(const list of film.values())for(const tri of list)if(tri[0][5]<-.7)for(const c of tri)for(let i=0;i<3;i++)c[10+i]=c[6+i]
  // The wall goes on down to the floor, so its lower edge is no edge.
  for(const tri of film.get('house/front')!)if(tri[0][5]>.9&&all(tri,c=>Math.abs(c[2])<eps)&&tri.some(c=>Math.abs(c[1]-.07)<eps))for(const c of tri)c[16]=9
  const s=new Sheets(),far:Stock={...warm,ink:warm.paper},up:Skin=[]
  pierced(s,w,h,[],warm,0,.07);s.board([[-half,h,0],[half,h,0],[0,h+peak,0]],.07,warm,[0],far)
  up.push(...corners(s.geometry(),new Matrix4().makeTranslation(right+half,0,0)))
  for(const tri of up)if(tri[0][5]<-.7)for(const c of tri)for(let i=0;i<3;i++)c[10+i]=c[6+i]
  return {net:plan,film,more,up}
}
export {width}
