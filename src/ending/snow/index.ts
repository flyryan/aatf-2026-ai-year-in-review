import {unpack} from '../../overture/plates.ts'
import {CatmullRomCurve3,Group,Matrix4,NoColorSpace,Vector3,type Texture} from 'three'
import type {Frame,Kit,Make,Point,Station,Step,View} from '../station.ts'
import {mix,sat,smooth} from '../../stage/math.ts'
import type {WinterArt} from '../../may/winter.ts'
import {weight,keyboard} from '../../may/keyboard.ts'
import {pane,type Pane} from '../world/pane.ts'
import type {Panel} from '../world/light.ts'
import {line,type Line} from '../world/line.ts'
import {note,writing,type Note} from '../world/note.ts'
import {clock,label,type Clock,type Label} from '../world/label.ts'
import {First} from './first.ts'
import {Prints,count,hung,line as rope,onArc,strands} from './prints.ts'
import {Strands} from './gold.ts'
import {Board,Bones} from './bones.ts'
import {Sheets,shot} from './layers.ts'
import {Live} from './live.ts'
import {Flakes} from './flakes.ts'
import {Space,pose,tall,wide} from './space.ts'
import {at,command,fur,hands,inner,minutes,more,quiet,tap,wished,wrote} from './times.ts'
import {moment} from '../world/moment.ts'
import {upright} from '../shape.ts'

// A movement to learn. The note, the first paws, ten pictures of a study, the
// bones, and then the shot itself, until it snows.
const said='His hands look weird, and it’s like two awkward sticks typing.'
// The one that led to the study: the clip was ordered a minute later.
const asked='You might want to do another video ... and ask for some typing.'
type Key=readonly [t:number,at:Point,to:Point,fov:number,set?:boolean]
const lead=.34

// Everything that depends on the shape of the picture: a phone sees an upright
// cut of the same painting.
class Shape{
  readonly space:Space
  readonly set=new Group()
  readonly room=new Group()
  private bones!:Bones
  private board!:Board
  private sheets!:Sheets
  private flight!:Strands
  private glass!:Pane
  private first!:Pane
  private note!:Note
  private ask!:Note
  private labels!:Label[]
  private clock!:Clock
  private readonly letters:{label:Label,at:Vector3,when:number}[]=[]
  private red!:Line[]
  private keys!:Key[]
  private flakes!:Flakes
  readonly middle:Vector3
  private circle!:[number,number,number]
  private light!:Panel
  private readonly kit:Kit
  readonly phone:boolean
  private readonly art:Art
  private readonly own:{dispose():void}[]=[]
  // In small steps. Whoever stops in the middle gets everything back. A phone
  // that is turned round in the middle of the film cannot wait: `now`.
  static *make(kit:Kit,phone:boolean,art:Art,ends:readonly Vector3[],now=false):Generator<Step,Shape>{
    const s=new Shape(kit,phone,art);let whole=false
    try{yield* s.build(ends,now);whole=true;return s}finally{if(!whole)s.dispose()}
  }
  private constructor(kit:Kit,phone:boolean,art:Art){
    this.kit=kit;this.phone=phone;this.art=art;this.space=new Space(phone?tall:wide)
    this.middle=phone?new Vector3(-1.05,1.52,-19.3):new Vector3(-1.9,1.55,-19.3)
    this.set.matrixAutoUpdate=false;this.room.add(this.set)
  }
  private *build(ends:readonly Vector3[],now:boolean):Generator<Step>{
    const {kit,phone,art,space:s}=this,{w,h,scale}=s.window,mine=<T extends {dispose():void}>(o:T)=>{this.own.push(o);return o}
    this.bones=mine(new Bones(kit,s,at.bones));yield 'work'
    this.board=mine(new Board(kit,s));yield 'work'
    this.sheets=mine(new Sheets(kit,s,shot(art,phone),1080));yield 'work'
    kit.renderer.initRenderTarget(this.sheets.map);yield 'work'
    this.set.add(this.bones.group,this.board.mesh,this.sheets.group)
    this.glass=mine(pane(kit,{picture:this.sheets.map.texture,raw:true,w:w*scale,h:h*scale,depth:.05,height:this.middle.y}))
    this.glass.root.position.z=.022;this.glass.set({show:0});this.set.add(this.glass.root)
    this.light={object:this.sheets.group,w:w*scale,h:h*scale,power:0,picture:this.sheets.glow.texture,raw:true}
    mine({dispose:kit.lights.add(this.light)})
    this.place(at.bones);yield 'work'
    // The first paws, and the note beside them.
    const size=phone?1.56:2.52,f=this.first=mine(pane(kit,{picture:art.first.texture,raw:true,w:size,h:size*731/1300,height:phone?1.12:1.50}))
    f.root.position.set(phone?0:.98,phone?1.12:1.50,-3.6);f.root.rotation.y=phone?0:-.16;this.room.add(f.root);f.root.updateMatrixWorld();yield 'work'
    const words=phone?{text:said,width:1.6,size:.20,rows:['His hands look','weird, and it’s like','two awkward sticks','typing.']}:
      {text:said,width:1.72,size:.225,rows:['His hands look','weird, and it’s like','two awkward sticks','typing.']}
    this.note=mine(now?note(kit,words):yield* writing(kit,words))
    this.note.root.position.set(phone?-.74:-2.16,phone?2.62:2.10,phone?-3.55:-3.55);this.note.root.rotation.y=phone?0:.12;this.room.add(this.note.root)
    this.note.root.updateMatrixWorld()
    const wish={text:asked,width:1.72,size:words.size,rows:['You might want to','do another video ...','and ask for some','typing.']}
    this.ask=mine(now?note(kit,wish):yield* writing(kit,wish))
    this.ask.root.position.copy(this.note.root.position);this.ask.root.rotation.copy(this.note.root.rotation);this.room.add(this.ask.root)
    this.ask.root.updateMatrixWorld()
    const small=phone?.074:.068
    this.labels=[]
    for(const o of [{text:'First paws',size:small},
      {text:phone?['{Study clip, Seedance 2.5}','Watched to learn','the movement']:['{Study clip, Seedance 2.5}','Watched to learn the movement'],size:phone?.052:.060},
      {text:'Bones and joints',size:phone?.052:.060},{text:'In the film, 90 minutes later',size:small*(phone?.95:1.15)}]){
      const l=mine(label(kit,o));this.labels.push(l);this.room.add(l.root);yield 'work'
    }
    // Each key gives its letter back as light.
    const sizes=phone?.060:.056
    for(const [i,c] of [...command].entries()){
      if(c===' ')continue
      const k=keyboard[i],l=mine(label(kit,{text:c,size:sizes,color:[1,.66,.26],align:'center'}));this.letters.push({label:l,at:s.over(k.x,k.y,6).clone(),when:at.type+i*tap});this.room.add(l.root);yield 'work'
    }
    this.clock=mine(clock(kit,{size:small*.95}));this.room.add(this.clock.root);yield 'work'
    const under=this.labels[0].root
    // It begins beside the rod, which would else run down through it.
    under.position.set(...f.root.localToWorld(new Vector3(-size*.36+.05,-size*731/2600-.13,.03)).toArray());under.rotation.y=f.root.rotation.y
    // Red: from the last word to the wrists, round them, and on to become the
    // line that the prints hang from.
    const end=this.ask.root.localToWorld(this.ask.tip(1).at.clone()),to:Vector3[]=[end.clone()]
    const spot=(x:number,y:number,z=.05)=>f.root.localToWorld(new Vector3(x*size,y*size,z))
    const [[ax,ay],[bx,by]]=First.wrists,b=spot(ax-.13,ay+.10,.08)
    to.push(end.clone().lerp(b,.35).add(new Vector3(0,phone?.02:-.16,.10)),end.clone().lerp(b,.75).add(new Vector3(0,.02,.08)))
    const loop=(cx:number,cy:number,rx:number,ry:number,from:number,turns:number)=>{
      const n=Math.ceil(turns*12)
      for(let i=0;i<=n;i++){const a=from-turns*Math.PI*2*i/n,g=1+.05*Math.sin(i*1.3)-.06*i/n;to.push(spot(cx+rx*g*Math.cos(a),cy+ry*g*Math.sin(a)))}
    }
    const a0=to.length;loop(ax,ay,.112,.074,2.7,1.4);loop(bx,by,.100,.070,3.1,1.4);const a1=to.length-1
    const hang=rope()
    to.push(spot(.36,-.12,.12),spot(.56,.10,-.25),onArc(-.05,.004,hang[0][1]+.03),new Vector3(...hang[0]))
    const p=(v:Vector3)=>v.toArray() as [number,number,number]
    const one=mine(line(kit,{points:to.map(p),width:.018,seed:2}));yield 'work'
    const two=mine(line(kit,{points:hang,width:.0145,unrest:.25,seed:5}));yield 'work'
    const three=mine(line(kit,{points:[hang[hang.length-1],[-.45,1.70,-15.2],[.35,.62,-15.05],[1.15,.012,-15.1],[1.95,.010,-16.4],[2.0,.010,-18.3],[1.45,.010,-20.3],[.62,.010,-22.3],[0,.012,-24.2]],width:.0165,seed:9}));yield 'work'
    this.red=[one,two,three];for(const l of this.red)this.room.add(l.root)
    const near=(v:Vector3,from=0)=>{let best=0,d=9;for(let m=from;m<one.length;m+=.02){const k=one.at(m).distanceTo(v);if(k<d){d=k;best=m}}return best}
    this.circle=[near(to[a0]),near(to[a1],one.length*.55),one.length];yield 'work'
    // The strands leave the last print and find the joints they stand for.
    const [l,r]=this.bones.limbs,goal=[l.wrist,l.digits[1].knuckle,l.digits[0].tip,r.wrist,r.digits[2].tip,r.digits[3].tip]
    this.bones.update(at.bones,hands(at.bones),0)
    const thick=[.0105,.0048,.0088,.0072,.0062,.0040]
    this.flight=mine(new Strands(kit,ends.map((e,j)=>{
      const g=this.set.localToWorld(goal[j].clone()),away=e.clone().sub(onArc(1-.04,.02,e.y)).normalize(),n=70
      const c=new CatmullRomCurve3([e,e.clone().addScaledVector(away,.45),e.clone().lerp(g,.38).add(new Vector3(-.10+.05*j,.34-.13*j,.52-.10*j)),
        e.clone().lerp(g,.76).add(new Vector3(.12*Math.cos(j*1.9),.20*Math.sin(j*1.9)+.12,.34)),g],false,'centripetal')
      const late=[0,.10,.05,.14,.2,.24][j]
      return {path:c.getSpacedPoints(n),when:Array.from({length:n+1},(_,i)=>at.last-lead+late+(i/n)*(.96+.12*j)),width:thick[j],power:j%2?.8:1}
    })));yield 'work'
    this.room.add(this.flight.mesh)
    this.flakes=mine(yield* Flakes.make(kit,s,new Matrix4().makeTranslation(this.middle.x,this.middle.y,this.middle.z),phone));this.room.add(this.flakes.root)
    this.keys=this.path()
  }
  // Where the camera stands and looks. `true` means: seen from the set itself.
  private path():Key[]{
    const {phone}=this,e=this.space.eye,k=this.space.keys,keys:Key[]=[]
    const arc=(t:number,f:number):Key=>{
      const u=(t-at.prints)/(at.apart*(count-1)),off=phone?1.95:1.72
      return [t,onArc(u-(phone?.055:.095),off,phone?1.58:1.60).toArray() as Point,onArc(u+(phone?.004:.030),0,phone?1.50:1.52).toArray() as Point,f]
    }
    if(phone)keys.push([-1.6,[0,1.75,1.1],[0,1.74,-3.6],52],[0,[0,1.75,.34],[0,1.76,-3.6],52],[4.4,[.0,1.72,.16],[0,1.71,-3.6],52],[5.3,[-.22,1.50,-1.15],[-.02,1.20,-3.6],52],[5.9,[-1.08,1.58,-3.0],[.1,1.5,-6.0],52],
      arc(6.4,52),arc(7.68,52),arc(8.96,52),arc(10.24,52),arc(11.52,52))
    else keys.push([-1.6,[.05,1.66,1.9],[.05,1.56,-3.6],36],[0,[.05,1.62,1.05],[.05,1.55,-3.6],36],[4.1,[.05,1.58,.78],[.06,1.53,-3.6],36],[5.1,[.30,1.40,-1.10],[.62,1.24,-3.6],36],[5.45,[-.10,1.42,-1.75],[.42,1.36,-4.2],37],[5.95,[-1.12,1.55,-3.25],[.22,1.50,-6.0],38],
      arc(6.4,38),arc(7.68,38),arc(8.96,38),arc(10.24,38),arc(11.52,38))
    const near=(t:number,x:number,y:number,z:number,tx:number,ty:number,tz:number,f:number):Key=>[t,[k.x+x,k.y+y,k.z+z],[k.x+tx,k.y+ty,k.z+tz],f,true]
    if(phone)keys.push(near(13.0,-.70,.62,2.7,.10,.12,0,52),near(14.2,-.75,.55,1.75,.10,.06,0,50),near(16.2,-.35,.62,1.55,.10,.02,0,50),near(17.4,.05,.68,2.1,.18,.20,.05,52),
      near(18.7,.34,.62,2.8,.26,.42,.1,54),near(19.7,.16,.60,2.85,.22,.42,.1,54),near(20.6,-.42,.56,2.85,.12,.42,0,56),near(21.5,-1.05,.55,2.95,.04,.42,0,58),near(22.6,-1.0,.55,3.05,.04,.44,0,59))
    else keys.push(near(13.0,-1.35,.62,2.35,.05,.10,0,38),near(14.2,-1.05,.44,1.42,.12,.04,.02,38),near(16.2,-.42,.50,1.18,.14,.0,.04,38),near(17.3,-.02,.60,1.80,.28,.18,.05,38),
      near(18.35,.34,.56,2.55,.34,.41,.1,38),near(19.7,.20,.54,2.60,.30,.41,.1,38),near(20.6,-.62,.54,2.70,.18,.44,0,38),near(21.5,-1.70,.62,2.95,.0,.46,-.1,38),near(22.6,-1.62,.66,3.10,-.04,.50,-.1,37))
    const f=phone?62:33.5,back=phone?1.12:1.02,low=phone?-.03:-.02
    keys.push([24.5,[e.x,e.y,e.z*back],[0,low,0],f,true],[27.0,[e.x-.05,e.y+.02,e.z*back-.10],[-.02,low,0],f,true])
    const m=this.middle
    // Back into the hall, until he is small on his glass and it snows around him.
    // Then past him, with the snow, to the strings on which it comes to rest.
    if(phone)keys.push([28.3,[m.x+.35,1.62,m.z+5.0],[m.x+.12,1.42,m.z],60],[29.6,[.30,1.70,-12.0],[-.62,1.62,-19.3],56],[30.7,[.95,1.66,-13.2],[-.15,2.5,-26],56],[32,[1.15,1.62,-16.4],[0,3.2,-36.6],56],[33.6,[.7,1.62,-20],[0,3.2,-36.6],56])
    else keys.push([28.3,[m.x+.55,1.60,m.z+5.1],[m.x+.30,1.45,m.z],36],[29.6,[.25,1.70,-11.9],[-.95,1.55,-19.3],40],[30.7,[1.0,1.66,-13.2],[-.25,2.15,-26],40],[32,[1.35,1.62,-17.4],[0,2.5,-36.6],40],[33.6,[.8,1.62,-21.4],[0,2.5,-36.6],40])
    return keys
  }
  place(t:number){
    const k=1-smooth(19.7,21.6,t),m=this.middle
    this.set.matrix.makeTranslation(m.x,m.y,m.z).multiply(this.space.tilt(k))
    this.set.updateMatrixWorld(true)
  }
  // `ratio` is the picture's width by its height. Between square and 16:9 more is seen
  // above and below, so that nothing is lost at the sides: as in `open` and `pool`.
  view(t:number,ratio:number):View{
    this.place(t)
    const {keys}=this,n=keys.length-1,p=(i:number,which:1|2)=>{const k=keys[Math.max(0,Math.min(n,i))],v=new Vector3(...k[which]);return k[4]?v.applyMatrix4(this.set.matrix):v}
    let i=0;while(i<n-1&&keys[i+1][0]<t)i++
    const a=keys[i][0],b=keys[i+1][0],h=b-a,x=sat((t-a)/h),x2=x*x,x3=x2*x
    const curve=(which:1|2)=>{
      const p0=p(i,which),p1=p(i+1,which)
      const slope=(j:number)=>{const u=Math.max(0,j-1),v=Math.min(n,j+1);return p(v,which).sub(p(u,which)).multiplyScalar(h/(keys[v][0]-keys[u][0]))}
      return p0.clone().multiplyScalar(2*x3-3*x2+1).addScaledVector(slope(i),x3-2*x2+x).addScaledVector(p1,3*x2-2*x3).addScaledVector(slope(i+1),x3-x2)
    }
    const s=x2*(3-2*x),eye=curve(1),to=curve(2),blur=this.blur(t)
    // The drawing of him stands nearer than the keys: the lens finds it, and goes back.
    const nearer=.42*smooth(16.6,17.6,t)*(1-smooth(20.8,22,t))
    return {position:eye.toArray() as [number,number,number],target:to.toArray() as [number,number,number],fov:Math.atan(Math.tan(mix(keys[i][3],keys[i+1][3],s)*Math.PI/360)*(this.phone?1:Math.max(1,16/9/ratio)))*360/Math.PI,focus:eye.distanceTo(to)-nearer,blur}
  }
  private blur(t:number){
    const [i,a]=[[-2,.4],[5.4,.45],[6.6,.7],[12.4,.7],[14.5,.55],[16.4,.5],[17.4,.26],[20.9,.26],[22.4,.35],[25,.22],[28,.25],[31,.5],[34,.5]].reduce((p,q,j,all)=>q[0]<=t?[j,mix(q[1],all[Math.min(all.length-1,j+1)][1],sat((t-q[0])/((all[j+1]?.[0]??q[0]+1)-q[0])))]:p,[0,.4])
    void i;return a
  }
  // `o` is the station's own clock, `f` counts without the time that the second note took.
  update(f:Frame,o:number){
    const {t,low}=f,{kit,space,red,labels}=this
    this.place(t)
    // The note, the circle and the line.
    const dim=smooth(5.6,6.4,t)
    // It is gone before the camera goes in past it, and the line follows.
    const away=this.phone?[4.35,4.85]:[4.6,5.2]
    this.note.root.visible=o<wished.over;if(o<wished.over)this.note.set(wrote(o),smooth(wished.gone,wished.over,o))
    const wish=o>=wished.from&&t<away[1]+.1;this.ask.root.visible=wish;if(wish)this.ask.set(low?1:sat((o-wished.from)/(wished.done-wished.from)),smooth(away[0],away[1],t))
    const [c0,c1,c2]=this.circle
    // A still shows both circles, with the note.
    const drawn=low&&t<5&&o>wished.over?c1:t<at.line?0:t<4.0?c0*smooth(at.line,4.0,t):t<at.circled?mix(c0,c1,sat((t-4.0)/1.45)):mix(c1,c2,smooth(at.circled,6.25,t))
    red[0].set(drawn,c0*.93*smooth(away[1]-.25,away[1]+.45,t),0,1);red[0].root.visible=drawn>0&&t<9.5
    const u=sat((t-hung(0)+.12)/(hung(count-1)-hung(0)));red[1].set(red[1].length*u,0,0,.9);red[1].root.visible=u>0&&t<17
    // It waits beside him, and runs on over the floor when the picture stands.
    const w=.60*smooth(12.0,15.2,t)+.40*smooth(24.6,28.6,t);red[2].set(red[2].length*w,red[2].length*(.36*smooth(15.4,17.0,t)+.64*smooth(32.1,33.3,t)),0,1);red[2].root.visible=w>0&&t<33.3
    // It warms up like a screen while the last station still ends: a light to walk to.
    const warm=.16*smooth(-1.15,-.55,t)+.84*smooth(-.6,.35,t)
    // It goes down again as we leave it, close to its bright keys.
    const left=1-.55*smooth(5.3,5.7,t)
    this.first.set({lit:.92*warm*(1-.9*dim)*left,edge:.25+.35*warm*(1-dim)*left,show:1});this.first.root.visible=t<9
    // One thing after the other: first the note is read, then what it is about.
    labels[0].set(sat((o-at.noted-.15)/.6)*(1-(this.phone?smooth(4.4,4.75,t):smooth(5.1,5.5,t))))
    // The strands go on to the joints and end in them.
    this.flight.set(t,mix(at.last-1.2,at.type+.2,smooth(at.bones-.1,at.type-.3,t)),t>at.last-lead?1-smooth(at.type-.9,at.type,t):0,.45,1-.62*quiet(t,this.phone))
    // Fur: one wave from the fingertips to the shoulders, and on over all of him.
    const film=hands(t),bare=1-smooth(20.75,21,t)
    this.bones.group.visible=t<21
    const {limbs}=this.bones,spine=(l:typeof limbs[0])=>{
      const lead1=l.digits[l.near?0:2]
      return ([[lead1.tip,13],[lead1.knuckle,22],[l.wrist,25],[l.elbow,34],[l.shoulder,42]] as const).map(([v,wide1])=>[...space.look(v),wide1] as [number,number,number,number])
    }
    const long=(s:readonly (readonly number[])[],n:number)=>{let d=0;for(let i=1;i<=n;i++)d+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);return d}
    if(t<24.3)pose(space,film,'left',limbs[0]),pose(space,film,'right',limbs[1])
    // The arm behind meets the chest long before its own shoulder. Its fur waits
    // until both arrive at him together.
    const front=spine(limbs[0]),behind=spine(limbs[1]),from=long(front,4),chest=long(behind,2)+Math.hypot(behind[2][0]-694,behind[2][1]-405),late=from-chest
    const wave=fur(t,from)
    if(t<22)this.bones.update(t,film,t<21?bare:0,wave,late)
    this.board.update(film,(t-at.bones-.15)/1.9,(t>at.bones-.2?1:0)*(1-smooth(20.75,21.15,t)))
    // Paint, layer by layer.
    const painting=t>at.draw,closed=smooth(22.55,24.2,t),whole=t>=24.2
    if(painting){
      // Close and at rest while the fur grows, then as large as the pane, then small in the hall.
      this.art.live.frame(film,t<at.paint?1:t<21.6?0:t<28.7?1:2,t>20)
      const {sheets}=this
      // Bones end in their joints, sleeves at his body.
      const at1=this.phone?.86:.80,sewn=(s:typeof front,n:number,d:number)=>s.map(([x,y,far,w],i)=>[x,y,i<n?far:at1+d,w] as [number,number,number,number])
      sheets.bones(5,sewn(behind,3,.022),{late,ends:chest+4});sheets.bones(9,sewn(front,4,.007),{late:0,ends:from-6})
      sheets.set({t,fur:wave,from,pencil:low?1:sat((t-at.draw)/(at.drawn-at.draw)),closed,show:!whole})
      if(t>20.3)sheets.flatten(whole?sheets.map:sheets.glow)
    }
    this.sheets.group.visible=painting
    this.light.power=painting&&!whole?mix(.75*smooth(20.8,at.painted,t),.87,closed):0
    const hit=Math.exp(-Math.max(0,t-at.enter)*2.6)*(t>=at.enter?1:0)
    // Once the sheets are closed the hall's own glass is there, first as plain as they
    // were. Only then does the stand come up from the floor behind it, and at the top it
    // takes hold: as long as the far sheets are still open, it would grow up through the
    // middle of them, and its clamps would come up through the picture.
    const own=smooth(24.2,25,t),[slab,stand]=this.glass.root.children
    this.glass.set({lit:mix(.87,1,own)+.10*hit,edge:mix(.14,.40,own)+1.5*hit,show:t>22.9?1:0})
    slab.visible=whole;if(!whole)this.glass.panel.power=0
    stand.visible=whole;stand.position.y=-2.75*(1-smooth(24.2,25.2,t));stand.position.z=-.09*(1-smooth(25.1,25.4,t))
    // Words and time.
    const phone=this.phone,ratio=f.w/f.h,v=this.view(t,ratio),eye=new Vector3(...v.position),look1=new Matrix4().lookAt(eye,new Vector3(...v.target),new Vector3(0,1,0))
    const far=Math.min(v.focus??2,2.2),half=far*Math.tan(v.fov*Math.PI/360)
    // Captions of the moving parts stay in front of the camera, at the lower left.
    const caption=(o:Label|Clock,x:number,y:number)=>{
      o.root.quaternion.setFromRotationMatrix(look1);o.root.scale.setScalar(far/2.2)
      o.root.position.set(x*half*Math.min(16/9,ratio),y*half,-far).applyQuaternion(o.root.quaternion).add(eye)
    }
    const cx=phone?-.84:-.88
    caption(labels[1],cx,phone?-.60:-.74);labels[1].set(sat((t-6.5)/.7)*(1-smooth(11.9,12.5,t)))
    caption(labels[2],cx,phone?.62:.74);labels[2].set(sat((t-13.6)/.7)*(1-smooth(18.8,19.4,t)))
    const {w:pw,h:ph,scale}=space.window,foot=-ph*scale/2-(phone?.10:.115)
    labels[3].root.position.copy(this.middle).add(new Vector3(-pw*scale/2,foot,.05));labels[3].set(sat((t-23.6)/.8)*(1-smooth(28.0,28.9,t)))
    const m=o<wished.gone+.3?29:Math.floor(minutes(t)),text=moment(17,19*60+m),c=this.clock.root
    if(t<at.prints-.2){c.position.copy(this.note.root.position).add(new Vector3(0,phone?.30:.30,0));c.scale.setScalar(1);c.rotation.set(0,this.note.root.rotation.y,0);this.clock.set(text,o<wished.gone+.3?sat((o-.7)/.6)*(1-smooth(wished.gone,wished.gone+.3,o)):sat((o-wished.gone-.3)/.4)*(1-(this.phone?smooth(4.2,4.6,t):smooth(4.4,4.9,t))))}
    else if(t<at.paint+.6){const late=t>12.9;caption(this.clock,cx,late?(phone?.685:.85):phone?-.525:-.62);this.clock.set(text,late?sat((t-13.3)/.5)*(1-smooth(18.8,19.4,t)):sat((t-6.5)/.5)*(1-smooth(12.2,12.7,t)))}
    else{c.scale.setScalar(1);c.quaternion.identity();c.position.copy(labels[3].root.position).add(new Vector3(phone?0:pw*scale-.09-.0388*text.length,phone?-.11:0,0));c.rotation.y=0;this.clock.set(text,sat((t-23.4)/.5)*(1-smooth(28.0,28.9,t)))}
    for(const l of this.letters){
      const a=t-l.when,o=l.label.root;l.label.set(a>0&&a<1.5?1:0,smooth(0,.05,a)*(1-smooth(.55,1.45,a))*1.6)
      if(a<=0||a>=1.5)continue
      o.position.copy(l.at).addScaledVector(space.up,.03+.15*(1-Math.exp(-a*2.6))).applyMatrix4(this.set.matrix);o.quaternion.setFromRotationMatrix(look1)
    }
    // Little lamps: the hands of light on the floor and in the haze.
    if(t>at.last&&bare>.01){
      let tapped=0;for(const key of keyboard)tapped=Math.max(tapped,weight(film,key))
      const on=smooth(at.bones,at.bones+2,t)*bare
      for(const l of this.bones.limbs)kit.lights.spark(this.set.localToWorld(l.wrist.clone().add(new Vector3(0,.05,.12))),[.34*on*(1+tapped),.19*on*(1+tapped),.055*on*(1+tapped)],.45)
    }
    this.flakes.update(t)
  }
  dispose(){for(const o of this.own.splice(0))o.dispose()}
}
interface Art{plate:Texture,monitor:Texture,keys:Texture,sit:Texture,gold:Texture,study:Texture,live:Live,first:First}

export const make:Make=kit=>{
  const group=new Group()
  let art:Art|undefined,shape:Shape|undefined,prints:Prints|undefined,gold:Strands|undefined,ends:Vector3[]=[]
  // Unpacked beside the film, not in the moment a canvas first asks for it.
  const open:ImageBitmap[]=[]
  // Safari unpacks a large one at once, for up to 57 milliseconds: so each in a step of its own.
  function* unpacked(image:HTMLImageElement):Generator<Step>{
    let got:ImageBitmap|undefined,wrong:unknown,gone=false
    // By decode() first, away from the page, as in world/send.ts: the browser may have thrown away
    // what it unpacked when these loaded, half an hour before.
    image.decode().catch(()=>{}).then(()=>unpack(image)).then(b=>{if(gone)b.close();else got=b},e=>{wrong=e??Error(image.src)})
    try{
      yield 'work'
      while(!got){if(wrong)throw wrong;yield 'wait'}
      open.push(got);got=undefined
    }finally{gone=true;got?.close()}
  }
  // One picture after the other, but each is asked for while the one before it is still being
  // worked on. Only one more than before is in memory that way. Whoever stops in the middle closes
  // what has come and what still comes.
  function* each<T extends ImageBitmap|HTMLImageElement>(paths:string[],ask:(path:string)=>Promise<T>,use:(picture:T,i:number)=>Generator<Step>):Generator<Step>{
    const under=new Set<{got?:T,wrong?:unknown}>(),close=(x?:T)=>{if(x&&'close' in x)x.close()};let gone=false
    const soon=(path:string)=>{const o:{got?:T,wrong?:unknown}={};under.add(o);ask(path).then(x=>{if(gone)close(x);else o.got=x},e=>{o.wrong=e??Error(path)});return o}
    try{
      for(let i=0,next=soon(paths[0]);i<paths.length;i++){
        const now=next
        if(i+1<paths.length)next=soon(paths[i+1])
        while(!now.got){if(now.wrong)throw now.wrong;yield 'wait'}
        under.delete(now);yield* use(now.got,i)
      }
    }finally{gone=true;for(const o of under)close(o.got)}
  }
  const turned=(phone:boolean)=>{
    if(shape){group.remove(shape.room);shape.dispose();shape=undefined}
    const work=Shape.make(kit,phone,art!,ends,true);let one=work.next();while(!one.done)one=work.next()
    shape=one.value;group.add(shape.room)
  }
  // What was made so far, for whoever stops before the end.
  const own:{dispose():void}[]=[],mine=<T extends {dispose():void}>(o:T)=>{own.push(o);return o}
  const station:Station={
    group,
    says:[[.4,'December 17, 7:29 PM. A note: “'+said+'” Beside it the first paws type, stiff as sticks.'],
      [wished.from,'Ryan’s note, December 17, 8:29 PM: “'+asked+'”'],
      [6.4+more,'Study clip, Seedance 2.5. Watched to learn the movement. Ten single pictures hang on a line, and a gold curve follows his wrists and fingertips.'],
      [14+more,'Bones and joints. Hands of light type “Make it snow.” on a keyboard of lines. Around them Skunky is drawn in gold, then the fur grows over him from his paws to his tail.'],
      [23.6+more,'In the film, 90 minutes later. December 17, 8:59 PM. Skunky presses Enter, and it snows on his monitor and into the hall.']],
    stills:[[-1.6,4],[wished.from,10.6],...([[at.prints,9.55],[at.bones,18.75],[at.paint,25.5],[at.out,30]] as const).map(([a,b])=>[a+more,b+more] as const)],
    red:{enter:[-2.42,2.1,-3.65],until:.2},
    late:3.4,
    *prepare(){
      yield* each(['may/typing-room','may/empty-keys','january/coast','january/plaster','january/meadow'].map(n=>n+'.webp'),kit.picture,unpacked)
      const [room,empty,coast,plaster,meadow]=open as unknown as HTMLImageElement[]
      const winter={'typing-room':room,'empty-keys':empty,coast,plaster,meadow} as WinterArt
      // These hold display values, as the parts do that the film's code draws. The study is a picture.
      const names=['plate','monitor','keys','sit','gold','study'],maps:Texture[]=[]
      yield* each(names.map(n=>'ending/snow/'+n+'.webp'),kit.picture,function*(image,i){maps.push(mine(yield* kit.send(image,names[i]==='study'?undefined:{color:NoColorSpace})))})
      const [plate,monitor,keys,sit,gold1,study]=maps
      yield 'work'
      const live=mine(yield* Live.make(kit,winter)),first=mine(yield* First.make(kit))
      art={plate,monitor,keys,sit,gold:gold1,study,live,first};yield 'work'
      // Only the room is still needed, for his face.
      for(const i of open.splice(1))i.close()
      const s=strands(lead);ends=s.ends;gold=mine(new Strands(kit,s.strands));group.add(gold.mesh);yield 'work'
      prints=mine(new Prints(kit,study));group.add(prints.group);yield 'work'
      shape=yield* Shape.make(kit,upright(kit.air.size.value.x,kit.air.size.value.y),art,ends);group.add(shape.room)
    },
    view(f){
      if(!shape)return {position:[0,1.6,1],target:[0,1.6,-4],fov:38}
      return shape.view(inner(f.t),f.w/f.h)
    },
    update(f){
      if(!shape||!art)return
      if(shape.phone!==f.phone)turned(f.phone)
      const t=inner(f.t)
      if(t<9)art.first.frame(Math.max(0,Math.min(f.t,6.4+more)))
      prints!.update(t,kit.air.now.value,t>1.5&&t<21,f.phone)
      gold!.set(t,-99,t>at.prints-1&&t<20?1-.85*smooth(at.bones+.4,at.bones+3,t):0,.42,1-.62*quiet(t,f.phone))
      shape.update({...f,t},f.t)
    },
    dispose(){
      for(const i of open.splice(0))i.close()
      shape?.dispose();for(const o of own.splice(0))o.dispose()
    }
  }
  return station
}
