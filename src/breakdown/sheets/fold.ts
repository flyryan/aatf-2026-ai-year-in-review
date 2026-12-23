import {Group,Matrix4,Mesh,Quaternion,Vector3,type BufferGeometry} from 'three'
import {mix,sat} from '../../stage/math.ts'
import {ramp} from '../../opus/clock.ts'
import {type Paper} from '../../opus/paper.ts'
import {type Bakery,type House,type Inks,type School} from '../../opus/town.ts'
import {type BuildingId} from '../api.ts'
import {folded,type Face,type Net,type Piece} from './net.ts'
import {geometry,skins,stand} from './skin.ts'
import {margin,papers,type Places} from './page.ts'
import places from './places.json' with {type:'json'}

// How far a fold is closed, from 1 to 0, while u goes from one mark to the
// next. Paper that is let go falls quickly, lands, and lifts a hair or two.
function lie(from:number,to:number,u:number){
  const x=(u-from)/(to-from)
  if(x<=0)return 1
  if(x>=1)return 0
  if(x<.68){const t=x/.68;return 1-t*t*(1.9-.9*t)}
  return x<.87?.05*Math.sin(Math.PI*(x-.68)/.19):.014*Math.sin(Math.PI*(x-.87)/.13)
}
// Paper that is pulled open in the air bends a little too far and comes back.
// On the table it has nowhere to go, and only arrives softly.
const lift=(from:number,to:number,u:number)=>{
  const x=sat((u-from)/(to-from))
  return 1-ramp(0,.78,x)-(x>.6?.03*Math.sin(Math.PI*(x-.6)/.4)**2:0)
}
const lower=(from:number,to:number,u:number)=>1-ramp(from,to,u)
// u runs from 0, standing, to 1, flat. The roof lifts first. The walls open
// one by one like a folding screen, and then the whole sheet lies down.
type When=[from:number,to:number,how:typeof lie]
const folds:Record<string,When>={
  'right-eave':[.05,.36,lift],'right-roof':[.05,.36,lift],'left-eave':[.1,.42,lift],'left-roof':[.1,.42,lift],
  left:[.28,.58,lie],right:[.33,.65,lie],back:[.44,.78,lie],floor:[.54,.88,lower]
}
const down:[number,number]=[.52,.95]
// Held up to be read there is no table, and it turns to us as it opens.
const across:[number,number]=[.06,.7]
// Each tab opens once the face it was glued behind has gone.
const tabs:Record<string,When>={'left-roof':[.14,.36,lift],front:[.24,.46,lift],back:[.5,.8,lift],left:[.36,.62,lift],right:[.42,.7,lift]}
// Small pieces come away in this order, and are down before the last wall.
const leaves:Record<string,number>={pole:0,flag:.01,cap:0,spire:.03,chimney:.03,lid:.06,bell:.09,tower:.1,sign:0,arm:.03,awning:.07,door:.16}

type Shown={face:Face,film?:Mesh,more?:Mesh}
type Part={piece:Piece,group:Group,flat:Matrix4,faces:Shown[],at:number}
export type Rest={position:Vector3,quaternion:Quaternion,scale:Vector3}

// A building of the town that comes apart into the sheet it was folded from.
export class Folding{
  // Put this where the building stands. pose() never moves it.
  readonly root=new Group()
  // Where the flat sheet comes to rest, in the coordinates of root's parent:
  // its middle, with the printed side along +y and the top of the page along
  // -z. Without it the sheet lies down where the building stood.
  settle?:Rest
  // How much room everything takes at k=0.
  readonly size:{width:number,height:number}
  readonly net:Net
  readonly paint:Paper
  readonly tiles:Paper
  private readonly plain:Paper
  private readonly snow:{value:number}
  private readonly clean={value:0}
  // The light of the town, and the light on this one sheet.
  private readonly town:{sky:{value:Vector3},bounce:{value:Vector3},lantern:{value:number}}
  private readonly sky={value:new Vector3()}
  private readonly bounce={value:new Vector3()}
  private readonly lantern={value:0}
  private readonly parts:Part[]
  private up!:Mesh
  private power=1
  private turns={door:0,flag:0,sign:0,bell:0}
  constructor(ink:Inks,readonly id:BuildingId){
    const standing=stand(ink,id),all=skins(id,standing)
    this.net=all.net;this.paint=standing.house.paint;this.tiles=standing.house.tiles;this.plain=ink.plain()
    // Snow stays behind on the town. The sheet that comes off it is clean.
    this.snow=this.paint.uniforms.snow as {value:number}
    const {sky,bounce,lantern}=this.paint.uniforms;this.town={sky,bounce,lantern} as typeof this.town
    for(const p of [this.paint,this.tiles,this.plain])Object.assign(p.uniforms,{snow:this.clean,sky:this.sky,bounce:this.bounce,lantern:this.lantern})
    const {scale,pieces}=(places as unknown as Places)[id].letter,[W,H]=papers.letter
    const low=[1e9,1e9],high=[-1e9,-1e9],v=new Vector3()
    this.parts=this.net.pieces.map(piece=>{
      const group=new Group(),[x,y,turn]=pieces[piece.id]
      group.matrixAutoUpdate=false;this.root.add(group)
      const faces=piece.faces.map((face):Shown=>{
        const key=piece.id+'/'+face.id,own=face.tab&&face.id!=='neck'?this.plain:/roof|eave|spire/.test(key)?this.tiles:this.paint
        const mesh=(g:BufferGeometry)=>{
          const m=new Mesh(g,own);m.matrixAutoUpdate=false;m.layers.enable(1);group.add(m);return m
        }
        const film=all.film.get(key),more=all.more.get(key)
        if(key==='house/back')this.up=mesh(geometry(all.up))
        return {face,film:film&&mesh(geometry(film)),more:more&&mesh(geometry(more))}
      })
      // The page's own layout, printed side up.
      const flat=new Matrix4().makeTranslation((margin-W/2+x)/scale,.02,(margin-H/2+y)/scale)
        .multiply(new Matrix4().makeRotationX(-Math.PI/2)).multiply(new Matrix4().makeRotationZ(-turn*Math.PI/2))
      for(const f of piece.faces)for(const [a,b] of f.outline)[v.set(a,b,0).applyMatrix4(flat).x,v.z].forEach((n,i)=>{
        low[i]=Math.min(low[i],n);high[i]=Math.max(high[i],n)
      })
      return {piece,group,flat,faces,at:leaves[piece.id]??0}
    })
    const centre=new Matrix4().makeTranslation(-(low[0]+high[0])/2,0,-(low[1]+high[1])/2)
    for(const p of this.parts)p.flat.premultiply(centre)
    this.size={width:high[0]-low[0],height:high[1]-low[1]}
    this.pose(1)
  }
  // Take over from the building in the town: its lamp, and how far its door,
  // flag, sign and bell have swung.
  match(b:House|School|Bakery){
    const h='house' in b?b.house:b,t=this.turns
    this.power=h.paint.uniforms.power.value;t.door=h.door.rotation.y
    if('flag' in b){t.flag=b.flag.rotation.y;t.bell=b.bell.rotation.z}
    if('sign' in b)t.sign=b.sign.rotation.z
  }
  // The lamp while it stands. It goes out as the walls come down.
  light(power:number){this.power=power}
  // 1 is the building in the town. 0 is the sheet, printed side up.
  pose(k:number){
    const u=1-sat(k),v=new Vector3()
    // The town is made of card. The sheet is as thin as paper.
    const thin=new Matrix4().makeScale(1,1,mix(1,.1,ramp(.02,.5,u)))
    this.clean.value=this.snow.value*(1-ramp(0,.2,u))
    // On the flat sheet a pane is yellow ink, as bright as the paper round it.
    const night=sat(this.town.lantern.value*2-1)
    this.paint.uniforms.power.value=mix(this.power,.3,ramp(.1,.6,u))
    this.reading(ramp(.35,.95,u),night)
    const rest=this.rest()
    for(const p of this.parts){
      const main=p.piece.id==='house',s=main?u:sat((u-p.at)/.74)
      const closed=(f:Face)=>this.closed(p.piece,f,s),where=folded(p.piece,closed),m=this.way(p,s,main,rest)
      // Whatever is lowest rests on the table.
      if(!rest&&(main||s>.5)){
        let low=1e9
        for(const {face} of p.faces)for(const [x,y] of face.outline)low=Math.min(low,v.set(x,y,0).applyMatrix4(where.get(face.id)!).applyMatrix4(m).y)
        m.elements[13]+=Math.max(0,.02*sat(u*12)-low)
      }
      p.group.matrix.copy(m)
      for(const {face,film,more} of p.faces){
        const at=where.get(face.id)!.multiply(thin)
        film?.matrix.copy(at);more?.matrix.copy(at)
        if(more)more.visible=u>0
        if(main&&face.id==='back'){
          // Its writing hangs upside down in the town, where nobody looks.
          // It is put right at the moment the wall is seen edge on.
          const over=closed(p.piece.faces.find(f=>f.id==='right')!)+closed(face)<1
          this.up.matrix.copy(at);this.up.visible=over;film!.visible=!over
        }
      }
    }
    this.root.updateMatrixWorld(true)
  }
  private closed(p:Piece,f:Face,s:number){
    if(p.id==='house'){const [a,b,how]=f.tab?tabs[f.on!]:folds[f.id];return how(a,b,s)}
    // A small piece opens one side after another.
    if(f.tab)return lower(.35,.7,s)
    const sides=p.faces.filter(q=>!q.tab),i=sides.indexOf(f)/sides.length*.18
    return lower(.3+i,.72+i,s)
  }
  // Out of the town's light and into one to read by. Under the lamp by day
  // the flat sheet would be orange on orange, and at night too dark, so what
  // is missing or too much is made up in each colour. The lit room adds a warm
  // haze of its own by day, so there the sheet itself gets less.
  private reading(k:number,night:number){
    const u=this.paint.uniforms,{sky,bounce,lantern}=this.town,up=new Vector3(0,1,0).applyQuaternion(this.settle?.quaternion??this.root.quaternion)
    const x=sat((up.dot(u.sun.value)+.02)/1.02),light=bounce.value.clone().lerp(sky.value,.5+.5*up.y).addScaledVector(u.sunlight.value,1.08*x*x*(3-2*x))
    const more=new Vector3(.77,.82,.92).lerp(new Vector3(.83,.9,1.1),night).sub(light).clampScalar(-.6,.6).multiplyScalar(k)
    this.sky.value.copy(sky.value).add(more);this.bounce.value.copy(bounce.value).add(more)
    this.lantern.value=mix(lantern.value,1,k)
  }
  // Where the sheet comes to rest, seen from where the building stands.
  private rest(){
    const to=this.settle
    if(!to)return undefined
    this.root.updateMatrix()
    return this.root.matrix.clone().invert().multiply(new Matrix4().compose(to.position,to.quaternion,to.scale))
  }
  // From where a piece stands to where it lies, in one turn, so that the
  // printed side of the front never looks away.
  private way({piece:p,flat}:Part,s:number,main:boolean,rest?:Matrix4){
    const from=p.base.clone(),t=this.turns,turn=new Matrix4()
    if(p.id==='door'||p.id==='flag')from.multiply(turn.makeRotationY(t[p.id]))
    if(p.id==='sign'||p.id==='bell')from.multiply(turn.makeRotationZ(t[p.id]))
    if(s<=0)return from
    const a=new Vector3(),b=new Vector3(),q=new Quaternion(),r=new Quaternion(),one=new Vector3(),size=new Vector3()
    from.decompose(a,q,one);(rest?rest.clone().multiply(flat):flat).decompose(b,r,size)
    if(main){
      const k=rest?ramp(...across,s):ramp(.3,down[1],s)
      if(rest)a.y+=.5*Math.sin(Math.PI*k)
      return turn.compose(a.lerp(b,k),q.slerp(r,rest?k:ramp(...down,s)),one.lerp(size,k))
    }
    // Up first and then across, clear of the walls, and down at the end.
    const k=rest?ramp(.05,.85,s):ramp(.15,.82,s),high=(1.2+.5*this.net.shape.d)*ramp(0,.4,s)*(1-ramp(.5,1,s))*mix(1,size.y,k)
    const y=(rest?mix(a.y,b.y,k):mix(a.y,b.y,ramp(.55,1,s)))+high
    a.lerp(b,k).y=y
    return turn.compose(a,q.slerp(r,k),one.lerp(size,k))
  }
  dispose(){
    this.root.removeFromParent()
    this.root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
    for(const m of [this.paint,this.tiles,this.plain])m.dispose()
  }
}
