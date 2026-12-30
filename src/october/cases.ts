import {type C,type Point,type Ink,sheet,spot,tint,paint,oval,TAU} from '../overture/paint.ts'
import {alpha,edge,source,rand} from '../september/stage.ts'
import {type Mark,point} from './cupola.ts'
import {facet} from './studio.ts'
import {panel,halves} from './stacks.ts'
import {center} from './ribbons.ts'
import {type Orbit,type Volume,axis,interval,pitch,leave,original,rows,response} from './bindings.ts'
import {early} from '../overture/early.ts'

// Sample only the leather faces, never the painted shelves or shadows.
// Atlas bounds in the 1000 × 750 illustration.
const spines=[
  [34,208,35,152],[74,189,33,171],[150,221,40,139],[196,193,36,167],
  [239,217,28,143],[273,211,31,149],[308,185,40,175],[408,192,30,168],
  [472,194,25,166],[592,185,36,175],[634,201,34,159],[715,186,44,174],
  [813,191,36,169],[931,188,33,172],[155,453,41,144],[203,426,34,171],
  [510,427,29,170],[373,442,31,155],[734,426,30,171],[700,445,26,152]
]
const gloss=['#331819','#966038','#ce974f','#58301e','#1a1218']
const leather=['#382023','#51251e','#612b22','#14272a','#553119','#43251e','#532b1d',
  '#4e2719','#412821','#152331','#12302e','#591f1f','#4f2a20','#152526','#511c23',
  '#13262a','#521f1f','#542714','#172424','#29191d']
// The first ribbon belongs to a later paper. Give that binding the same
// tooling as its cover at the desk, with no date or ETH title on the spine.
const edition=spines.length
export const jacket=(v:Volume)=>v.index===center?edition:v.skin
function cloth(){
  const c=sheet(136,704)
  c.scale(4,4)
  c.fillStyle=tint(c,0,0,34,0,'#2c101b','#67211c','#a73720','#80241a','#3a1121')
  c.fillRect(0,0,34,176)
  for(let i=0;i<670;i++){
    const x=34*rand(i+18),y=176*rand(i+245)
    edge(c,[x,y],[x+.39+rand(i+42),y-.2],.25,i%2?'#ffe5a53e':'#2a08154f')
  }
  const gold=tint(c,1,0,34,0,'#bc7830','#ffef9f','#e9a440','#ffcd77','#954427')
  for(const y of [9,19,132,151,161]){
    edge(c,[0,y+1],[34,y+1],4.6,'#30101a')
    edge(c,[0,y],[34,y],2.6,'#a04622')
    edge(c,[0,y-.6],[34,y-.6],1.04,gold)
  }
  paint(c,'M5 26H29V126H5Z',null,.69,gold)
  c.translate(17,104)
  for(let i=0;i<8;i++){
    c.rotate(TAU/8)
    paint(c,'M0 0Q-4.5 -3 0 -8Q4.5 -3 0 0Z',null,.42,'#ffd574')
  }
  oval(c,0,0,1.8,1.8,'#ffefbc')
  return c.canvas
}
// The spines, each with its two halves for the panels, one a picture before the wall comes on.
export const skins=early(function*(pic:HTMLImageElement){
  const src=source(pic),s=src.width/1000,all:HTMLCanvasElement[]=[]
  for(const [i,[x,y,w,h]] of spines.entries()){
    const c=sheet(92,400)
    c.drawImage(src,x*s,y*s,w*s,h*s,0,0,92,400)
    c.fillStyle=tint(c,0,0,92,0,'#1a0b1094','#ffeea715','#f5ae5a15','#150e161a','#140a0fb6')
    c.fillRect(0,0,92,400)
    c.fillStyle=tint(c,0,0,0,400,'#fff0bc32','#29131a00','#08112400','#1a111469')
    c.fillRect(0,0,92,400)
    c.lineWidth=3.4;c.strokeStyle='#120a12';c.strokeRect(0,0,92,400)
    if(i===11||i===16)edge(c,[8,9],[83,9],2.5,'#ffdba6cf')
    all.push(c.canvas);halves(c.canvas)
    yield
  }
  all.push(cloth())
  return all
},undefined,'october')
const skin=(pic:HTMLImageElement)=>skins.get('',pic)
export function marked(pic:HTMLImageElement){
  return skin(pic)[edition]
}
export type Visible={v:Volume,k:number,anchor:Mark,dt:number,z:number,lean:number,stress:number,face:[Mark,Mark,Mark,Mark]}
// Upright cuts between neighbours, and the boards between shelves, divide
// the wall. Nothing on the camera’s side of a cut can be hidden by what
// stands beyond it, so paint from both ends towards the camera.
export function inwards<T>(row:T[],eye:number,middle:(item:T)=>number,width:(item:T)=>number){
  const out:T[]=[]
  let i=0,j=row.length-1
  while(i<=j){
    const a=row[i],b=row[j]
    out.push(eye-middle(a)-width(a)/2>middle(b)-width(b)/2-eye?row[i++]:row[j--])
  }
  return out
}
export function register(c:Orbit){
  const list:Visible[]=[],shelves:{y:number,volumes:Visible[]}[]=[]
  for(const {sections,shelf} of rows){
    const volumes:Visible[]=[]
    for(const section of sections){
      for(const v of section){
        if(v.index===original||(v.index===center&&c.t>=leave))continue
        const value=response(v,c.t)
        const anchor=c.arc(v.x+value.lean*.56,v.top+(v.base-v.top)*.44,value.z)
        if(anchor.depth<20)continue
        const k=c.focal/anchor.depth,x=anchor.x,y=anchor.y
        if(x<-168*k||x>c.w+168*k||y<-193*k||y>c.h+193*k)continue
        const x1=v.x-v.width/2,x2=v.x+v.width/2,{lean,z}=value
        volumes.push({v,k,anchor,dt:value.dt,z,lean,stress:value.stress,
          face:[c.arc(x1+lean,v.top,z),c.arc(x2+lean,v.top,z),c.arc(x2,v.base,z),c.arc(x1,v.base,z)]})
      }
    }
    list.push(...volumes)
    if(volumes.length)shelves.push({y:shelf-pitch/2,volumes})
  }
  const bodies=inwards(shelves,c.eyeY,s=>s.y,()=>pitch)
    .flatMap(s=>inwards(s.volumes,c.eyeX,b=>b.v.x,b=>b.v.width))
  return {list:list.sort((a,b)=>b.anchor.depth-a.anchor.depth),bodies}
}
function binding(c:C,cam:Orbit,item:Visible,textures?:HTMLCanvasElement[]){
  const {v,z,lean,k,stress,face:[a,b,d,e]}=item
  const x1=v.x-v.width/2,x2=v.x+v.width/2
  if(!textures){
    const A=cam.arc(x1+lean,v.top,z-128),B=cam.arc(x2+lean,v.top,z-128)
    const body=v.index===center?'#71241c':leather[v.skin]
    // Top and side ink are occluded by the next volume towards the camera.
    if(cam.eyeY<v.top){
      facet(c,[point(A),point(B),point(b),point(a)],'#805331',k*1.24,'#271319')
      const off=Math.min(3.2*k,.18*(b.x-a.x))
      const right=([x,y]:Point):Point=>[x+off,y],left=([x,y]:Point):Point=>[x-off,y]
      facet(c,[right(point(A)),left(point(B)),left(point(b)),right(point(a))],
        k>.62?tint(c,A.x,A.y,a.x,a.y,'#21131a','#72462d','#e0b77d'):'#a97a51')
    }
    const left=A.x<a.x
    const p=left?a:b,q=left?e:d,top=left?A:B
    const rear=cam.arc(left?x1:x2,v.base,z-128)
    facet(c,[point(p),point(q),point(rear),point(top)],body,1.22*k,'#251218')
    return
  }
  const index=jacket(v)
  if(k>.76||v.index===center){
    panel(c,textures[index],a,b,d,e)
  }else{
    c.save()
    c.transform((b.x-a.x+d.x-e.x)*.5,(b.y-a.y+d.y-e.y)*.5,e.x-a.x,e.y-a.y,a.x,a.y)
    c.drawImage(textures[index],0,0,1,1)
    c.restore()
  }
  if(stress>.018){
    alpha(c,stress*.79,()=>{
      c.globalCompositeOperation='screen'
      facet(c,[point(a),point(b),point(d),point(e)],'#ffb334')
      edge(c,point(a),point(b),3*k,'#fffac3')
    })
  }
}

// Split each course into short spans so both rows of brass stay tangent
// to the wall. A raised lip occludes the feet of the volumes above.
function moulding(c:C,cam:Orbit){
  const rail=(x:number,y:number,z:number)=>point(cam.arc(x,y,z))
  const side=(p:Point,q:Point,...colors:string[])=>tint(c,...p,...q,...colors)
  for(const {sections,shelf} of rows){
    for(const section of sections){
      const x0=axis+Math.round((section[0].x-axis)/interval)*interval-interval/2
      for(let j=0;j<8;j++){
        const x=x0+j*interval/8,X=x+interval/8+.6
        const y=shelf-2,Y=shelf+26,z=19
        const p=cam.arc(x,y,z),q=cam.arc(X,y,z)
        if(p.depth<10||q.depth<10)continue
        const k=cam.focal/p.depth,margin=188*k
        if((p.x<0&&q.x<0)||(p.x>cam.w&&q.x>cam.w)||Math.min(p.y,q.y)>cam.h+margin||Math.max(p.y,q.y)<-margin)continue
        const a=point(p),b=point(q),d=rail(X,Y,z),e=rail(x,Y,z)
        if(cam.eyeY<y)facet(c,[a,b,rail(X,y,-7),rail(x,y,-7)],'#6c4229')
        if(cam.eyeY>Y)facet(c,[e,d,rail(X,Y,-135),rail(x,Y,-135)],'#20141a')
        facet(c,[a,b,d,e],side(a,e,'#88522e','#52291d','#40221c','#5a3023','#29151c'))
        edge(c,a,b,k*1.24,'#e8aa63')
        const from=rail(x,y+6.2,z),to=rail(X,y+6.2,z)
        edge(c,from,to,k*4,'#301521')
        edge(c,from,to,k*1.7,'#b67736')
        edge(c,e,d,k*1.5,'#130d14')
      }
      // Stiles project further than the spines. Their capitals and striped
      // edges make the dolly move easy to read at the widest end of the shot.
      const p=cam.arc(x0,shelf,23)
      if(p.depth<10)continue
      const k=cam.focal/p.depth
      if(p.x<-42*k||p.x>cam.w+42*k||p.y<0||p.y>cam.h+280*k)continue
      const inset=(w:number,top:number,bottom:number,fill?:Ink)=>{
        const a=rail(x0-w,top,23),b=rail(x0+w,top,23)
        facet(c,[a,b,rail(x0+w,bottom,23),rail(x0-w,bottom,23)],fill??side(a,b,...gloss),1.5*k,'#160f1a')
      }
      const top=shelf-pitch+26
      inset(12.8,top,shelf-3)
      inset(7,top+14,shelf-19,'#45251b')
      inset(4.9,top+18,shelf-22)
      inset(19.5,top,top+10)
      inset(14.5,top+10,top+15)
      inset(19,shelf-15,shelf-3)
    }
  }
}
export function cases(c:C,cam:Orbit,pic:HTMLImageElement){
  const textures=skin(pic),{list,bodies}=register(cam)
  const {w,h,cx,cy}=cam
  c.fillStyle='#140d14';c.fillRect(0,0,w,h)
  spot(c,cx,cy,h*1.18,h*.84,'#67352a','#33171b91','#1a101900')
  for(const item of bodies)binding(c,cam,item)
  for(const item of list)binding(c,cam,item,textures)
  moulding(c,cam)
  c.fillStyle='#110c232f';c.fillRect(0,0,w,h)
  spot(c,cx,cy,h*.88,h*.87,'#f4ab4b13','#ff9c3d07','#941c2200')
  return list
}
