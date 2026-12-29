import {Group,Matrix4,NoColorSpace,Object3D,Vector3,type BufferGeometry,type Mesh,type ShaderMaterial,type Texture} from 'three'
import type {Frame,Make,Point,Step,View} from '../station.ts'
import {mix,sat,smooth} from '../../stage/math.ts'
import {upright} from '../shape.ts'
import {last} from '../landing/macro.ts'
import {label,lettering,gold,type Label,type LabelOptions} from '../world/label.ts'
import {line,type Line} from '../world/line.ts'
import {pane,type Pane} from '../world/pane.ts'
import type {Panel} from '../world/light.ts'
import {Page,type Shape} from './page.ts'
import {sheet,type Sheet} from './sheets.ts'
import shapes from './shape.json' with {type:'json'}
import tips from './tip.json' with {type:'json'}

// From the grain of the paper to a hall that has no end, in one move. Then the
// painting opens: every part of it is a sheet of glass of its own.
const names=['wall','table','lamp','tube','board','him'] as const
// Where each sheet goes when the painting comes apart, in metres: to the right
// and towards us. The far ones go aside, so that the way past them is clear and
// the lamp is the last thing we pass.
const apart={wall:[3.5,-3.1],table:[2.4,-2.1],lamp:[.95,-.75],tube:[1.0,.35],board:[.95,1.2],him:[.9,2.1]}
// Upright the words stand above the glass, so it need not go far aside.
const apartTall={wall:1.9,table:1.25,lamp:.2,tube:.2,board:.18,him:.15}
// The dot glows, its wax melts and bleeds, veins run out of it, and one of them finds its way.
export const when={glows:0,melts:.55,bleeds:1.05,veins:1.35,finds:1.95,edge:3.6,panes:4.7,title:5.95,titled:7.85,open:7.9,opened:10.4,text:7.85,told:12.1,live:12.4,pass:12.5,over:16.2}
// We stay with the ink for a moment. All that comes after it runs on a clock of its
// own, which makes up for that by the time the hall is open before us.
const stay=1.75
const after=(t:number)=>Math.max(0,t-stay*(1-smooth(stay,7.4,t)))
// How far the line has come over the page, in radii of the dot from its middle.
// art/ending/open/ink.py lets the paper beside it drink from the same moments on.
export function tip(t:number,phone:boolean){
  const k=tips[phone?'tall':'wide'],n=k.length-1
  if(t<=k[0][0])return 0
  if(t>=k[n][0])return k[n][1]
  let i=0;while(k[i+1][0]<t)i++
  const h=k[i+1][0]-k[i][0],x=(t-k[i][0])/h,slope=(j:number)=>j<=0?0:j>=n?(k[n][1]-k[n-1][1])/(k[n][0]-k[n-1][0]):(k[j+1][1]-k[j-1][1])/(k[j+1][0]-k[j-1][0])
  return k[i][1]*(1+2*x)*(1-x)**2+k[i+1][1]*x*x*(3-2*x)+h*x*(1-x)*(slope(i)*(1-x)-slope(i+1)*x)
}
// Whether a place is in the picture: 0 outside, 1 once it is well inside its edges.
export function inside({position,target,fov}:View,ratio:number,at:Vector3){
  const eye=new Vector3(...position),ahead=new Vector3(...target).sub(eye).normalize(),right=ahead.clone().cross(new Vector3(0,1,0)).normalize(),up=right.clone().cross(ahead)
  const to=at.clone().sub(eye),far=to.dot(ahead),half=Math.tan(fov*Math.PI/360)*far
  return far<=0?0:smooth(0,.4,1-Math.max(Math.abs(to.dot(right))/half/ratio,Math.abs(to.dot(up))/half))
}
interface Art{maps:Record<typeof names[number]|'page'|'wax'|'leaf'|'ink'|'light',Texture>}

class Room{
  readonly root=new Group()
  readonly sheets:Partial<Record<typeof names[number],Sheet>>={}
  // There once `fill` is through.
  page!:Page
  line!:Line
  // Its first bit, while it is still ink.
  ink!:Line
  readonly labels={title:[] as Label[],told:[] as Label[],live:[] as Label[]}
  private readonly set=new Group()
  private readonly proxy=new Object3D()
  private readonly panel:Panel
  private readonly forget:()=>void
  private readonly shape:Shape
  private readonly u:number
  private readonly W:number
  private readonly H:number
  private readonly low=.2
  private readonly M=new Matrix4()
  private readonly S=new Matrix4()
  private readonly pin:Vector3
  private readonly fine:number
  // Where the light of its tip is.
  readonly spark=new Vector3()
  // How long the line is where it goes past the painting on its way back.
  private rest=0
  private all=0
  private rows:number[]=[]
  // How far the desk goes with its sheet, to the right and towards us. What lies on it
  // comes to lie right on its paint, under the polished front of that glass.
  private readonly desk:readonly [number,number]
  constructor(kit:Parameters<Make>[0],readonly phone:boolean,private readonly art:Art){
    const shape=this.shape=shapes[phone?'tall':'wide'] as unknown as Shape,[bx,by,bw,bh]=shape.box
    this.desk=[phone?apartTall.table:apart.table[0],apart.table[1]*(phone?.8:1)+.002]
    this.H=phone?3.3:3.05;const u=this.u=this.H/bh;this.W=bw*u
    const {W,H,low}=this,cy=low+H/2,[a,b,c,d,e,f]=shape.page
    this.M.set(a*u,c*u,0,(e-bx)*u-W/2, -b*u,-d*u,0,low+H-(f-by)*u, 0,0,1,0, 0,0,0,1)
    this.fine=u*Math.sqrt(a*d-b*c)
    const on=(x:number,y:number,z=0)=>new Vector3(x,y,z).applyMatrix4(this.M)
    this.pin=on(shape.dots[2][0],shape.dots[2][1])
    // At first the page lies straight before us, as on the last picture.
    this.S.copy(this.M).setPosition(0,0,0).invert().premultiply(new Matrix4().makeScale(this.fine,-this.fine,1))
    this.set.matrixAutoUpdate=false
    this.proxy.position.set(0,cy,.1);this.set.add(this.proxy)
    this.panel={object:this.proxy,w:W,h:H,power:0,picture:art.maps.light};this.forget=kit.lights.add(this.panel)
    this.root.add(this.set)
  }
  // A piece at a time. When a tablet is turned there is no time to wait: then
  // without `soft`, and all at once.
  *fill(kit:Parameters<Make>[0],soft:boolean):Generator<Step>{
    const {shape,art,phone,u,W,H,low}=this,[bx,by]=shape.box,cy=low+H/2,on=(x:number,y:number,z=0)=>new Vector3(x,y,z).applyMatrix4(this.M)
    for(const [i,n] of names.entries()){
      const [x,y,w,h]=shape.sheets[n],s=sheet(kit,{map:art.maps[n],w:W,h:H,height:cy,stand:true,order:i<2?i+1:i+2,
        on:[(x+w/2-bx)*u-W/2,H/2-(y+h/2-by)*u,w*u,h*u]})
      s.root.position.y=cy;this.sheets[n]=s;this.set.add(s.root)
      yield 'work'
    }
    this.page=new Page(kit,shape,art.maps,phone);this.page.lie(this.M,3)
    this.set.add(this.page.root)
    yield 'work'
    // The line leaves the paper, comes out of the painting towards us, sweeps
    // round before our feet and goes ahead between the panes.
    const E=on(shape.size[0]-3,shape.dots[2][1],.003),T=on(shape.size[0]+60,shape.dots[2][1]).sub(on(shape.size[0],shape.dots[2][1])).normalize(),k=phone?.62:1
    const at=(s:number,y:number,z:number)=>[E.x+T.x*s,E.y+T.y*s+y,z] as Point
    // First as ink: over the edge of the paper, across the wood by a way of its own,
    // over the edge of the desk. Only there does it begin to shine.
    const wood:[number,number][]=phone?[[.0198,.0020],[.0424,.0002],[.0666,-.0125],[.0889,-.0339],[.1067,-.0597],[.1165,-.0898],[.1311,-.1168],[.1494,-.1420],[.1572,-.1725],[.1630,-.2094],[.1708,-.2572]]
      :[[.0182,.0020],[.0396,.0010],[.0635,-.0095],[.0847,-.0287],[.1000,-.0558],[.1072,-.0865],[.1231,-.1174],[.1436,-.1470],[.1551,-.1848],[.1651,-.2305],[.1766,-.2794],[.1913,-.3367]]
    const press=(m:number)=>mix(.2,2.5,smooth(.2,3.7,m))*mix(1,.5,smooth(34,46,m)),[s1,y1]=wood[wood.length-1],fall=at(s1+.022,y1-.09,.05)
    this.ink=line(kit,{seed:5,unrest:0,grain:420,
      // It gathers where it turns on the wood, and where the desk ends.
      press:(m,l)=>mix(.27*mix(.45,1,smooth(0,.07,m))*(1+.22*Math.sin(m*31)+.16*Math.sin(m*67+1))+.20*Math.exp(-(((m/l-.34)/.045)**2))+.22*Math.exp(-(((m/l-.74)/.05)**2)),press(m),smooth(.74,1,m/l)),wakes:(m,l)=>smooth(.52,1,m/l),
      points:[E.toArray(),...wood.map(([s,y],i)=>at(s,y,.006+.012*smooth(wood.length-3,wood.length-1,i))),fall]})
    // When the painting opens, the desk goes and takes the beginning of the line along.
    // From its edge the line then falls to the floor before the next sheet, runs on
    // below them all and comes to where it has lain before.
    const [mx,mz]=this.desk,lies=3.4
    this.line=line(kit,{seed:5,unrest:.6,press:m=>press(m+this.ink!.length),
      taken:(m,at)=>{const k=1-smooth(0,lies,m);return new Vector3(mx*k,(.028-at.y)*smooth(0,.8,m)*(1-smooth(2.6,lies,m)),mz*k)},
      points:[fall,at(s1+.055,y1-.23,.30),at(s1+.10,y1-.38,.80),at(.36,-.78,1.6),[-.25*k,.028,3.2],[1.5*k,.028,6.4],[2.7*k,.028,10.4],[1.9*k,.028,14.2],[-.7*k,.028,15.5],[-2.7*k,.028,12.8],
        [-3.3*k,.028,8.4],[-3.0*k,.028,3.6],[-3.1*k,.028,-1.6],[-2.2*k,.028,-7],[-.7*k,.028,-12],[-.5*k,.03,-16.6]]})
    let rest=this.line.length;while(rest>0&&this.line.at(rest).z<-3)rest-=.1;this.rest=rest
    this.root.add(this.ink.root,this.line.root)
    yield 'work'
    // Words.
    const say=function*(this:Room,to:Label[],text:string,size:number,x:number,y:number,z:number,turn=0,align:'left'|'center'='left',color?:typeof gold):Generator<Step>{
      const o:LabelOptions={text,size,font:'900 Gotham',align,...(color?{color}:{})},l=soft?yield* lettering(kit,o):label(kit,o)
      l.root.position.set(x,y,z);l.root.rotation.y=turn;this.root.add(l.root);to.push(l)
      yield 'work'
    }.bind(this)
    const title=phone?['How this','film was','made']:['How this film was made'],T1=phone?1.72:1.3
    for(const [i,s] of title.entries())yield* say(this.labels.title,s,T1,0,(phone?9.6:6.5)-i*T1*1.12,1,0,'center')
    // The first stands to the left of all glass, or above it. The second waits in
    // the open hall behind the painting, on the way that we take.
    const told:[string,number,number][]=phone?[['The stories came from',.146,0],['AI News Daily.',.245,.235],['One person directed.',.146,.485],['AI painted, coded',.146,.70],['and composed.',.146,.87]]
      :[['The stories came from',.150,0],['AI News Daily.',.246,.24],['One person directed.',.150,.485],['AI painted, coded',.150,.725],['and composed.',.150,.90]]
    for(const [s,size,y] of told)yield* say(this.labels.told,s,size,phone?-1.95:-4.80,(phone?4.2:2.34)-y,phone?4:3.9,phone?0:-.27,'left',s.startsWith('AI News')?gold:undefined)
    const live=phone?['No scene is','generated video.','Code draws each','one while you watch.']:['No scene is generated video.','Code draws each one','while you watch.'],size=phone?.80:.84
    this.rows=live.map((_,i)=>i*size*1.14+(i>=live.length-2?size*.42:0))
    for(const s of live)yield* say(this.labels.live,s,size,0,0,0,0,'center')
  }
  // The camera on its way back, away from the paper. In logarithms, so that
  // the page and the hall move past at the same pace.
  private back(t:number){
    // Always as many parts, however far it is: then nothing steps from one to the next.
    const way=(to:number)=>{let s=0;for(let i=0;i<72;i++){const x=(i+.5)*to/72;s+=smooth(0,.8,x)*(1-smooth(4.0,7.6,x))}return s*to}
    return way(Math.max(0,Math.min(7.6,t)))/(this.all||=way(7.6))
  }
  // The words in the depth keep ahead of us, so that they stay the same to read.
  private deep(t:number){
    const k=smooth(13.6,16.4,t),{phone}=this
    return phone?new Vector3(mix(-2.9,-1.1,k),mix(8.3,11.4,k),mix(-24,-36,k)):new Vector3(mix(-2.5,-1.6,k),mix(6.5,7.6,k),mix(-22,-32,k))
  }
  view(f:Frame):View{
    const {t,phone}=f,early=after(t),{x,y,scale}=last(f.w,f.h),fov0=30,tall=f.h/scale*this.fine,far=phone?25.5:24
    // Leaning in a little, as somebody does who wants to see what happens there.
    const near=tall/(2*Math.tan(fov0*Math.PI/360)),d=near*(far/near)**this.back(early)*(1-.15*smooth(.1,1.9,t)*(1-smooth(1.7,3.4,t)))
    const u=Math.max(0,(1-(near+1.5)/(d+1.5))/(1-(near+1.5)/(far+1.5))),{pin}=this
    const y0=pin.y+(y/f.h-.5)*tall
    // Across, we go by where the dot lies in the picture: to the left while its line
    // runs away from it, so that the end of the line is always in view, then to its place.
    let fov=mix(fov0,phone?52:40,smooth(.3,.95,u))
    const wide=(d:number,fov:number)=>2*d*Math.tan(fov*Math.PI/360)*f.w/f.h,rests=.5+pin.x/wide(far,phone?52:40)
    const lies=mix(mix(x/f.w,phone?.11:.19,smooth(1.5,3.0,t)),rests,smooth(3.45,5.7,t)),X=pin.x+(.5-lies)*wide(d,fov)
    const eye=new Vector3(X,mix(y0,phone?5.4:4.9,u**1.5+.0*u),d),to=new Vector3(X,mix(y0,phone?4.2:2.5,smooth(.35,1,u)*u),0)
    const [p,q,o]=this.ahead(t),k=smooth(6.0,7.8,t)
    // The words stand at the left end of a wide picture. A narrower one shows
    // more above and below instead of cutting them.
    const wider=phone?1:Math.max(1,16/9*f.h/f.w)
    eye.lerp(p,k);to.lerp(q,k);fov=mix(fov,Math.atan(Math.tan(o*Math.PI/360)*wider)*360/Math.PI,k)
    // Sharp is what is read: first the big view, then the words beside the glass,
    // then the ones in the depth.
    const ahead=to.clone().sub(eye).normalize(),deep=(p:Vector3)=>Math.max(.3,p.sub(eye).dot(ahead)),side=deep(phone?new Vector3(-.7,3.7,4):new Vector3(-3.9,1.9,3.8))
    const focus=mix(mix(Math.max(.05,eye.distanceTo(to)),side,smooth(7.75,8.5,t)),deep(this.deep(t)),smooth(12.4,12.9,t))
    return {position:eye.toArray() as [number,number,number],target:to.toArray() as [number,number,number],fov,
      focus,blur:mix(mix(.12,.2,smooth(7.7,8.8,t)),.3,smooth(12.4,13.1,t)),plain:1-smooth(.25,2.1,early)}
  }
  private ahead(t:number):[Vector3,Vector3,number]{
    type Key=[number,Point,Point,number]
    const keys:Key[]=this.phone?[[5.8,[0,5.4,25.5],[0,4.2,0],52],[7.7,[-.25,5.1,22.8],[-.1,3.7,0],52],[8.9,[-1.0,2.6,11.4],[-.55,2.55,0],52],[10.7,[-1.2,2.25,10.0],[-.65,2.5,0],52],[12.4,[-1.4,2.0,9.2],[-.8,2.45,0],52],[13.3,[-1.95,1.8,2.6],[-2.5,3.0,-14],52],[14.7,[-1.8,1.75,-.6],[-2.0,3.8,-15],52],[16.2,[-1.3,1.75,-2.6],[-1.0,3.4,-18],52],[17.6,[-.7,1.7,-5.4],[0,1.75,-21],52]]
      :[[5.8,[0,4.9,24],[0,2.5,0],40],[7.7,[-.45,4.6,21.8],[-.15,2.35,0],40],[8.9,[-3.2,2.35,10.6],[-.75,1.75,0],40],[10.7,[-3.65,1.95,8.8],[-1.0,1.66,0],40],[12.4,[-3.78,1.78,8.25],[-1.1,1.64,0],40],[13.3,[-3.55,1.62,2.0],[-2.8,2.6,-14],40],[14.7,[-3.0,1.6,-1.0],[-1.8,3.2,-15],40],[16.2,[-2.1,1.62,-3.0],[-.7,3.1,-18],40],[17.6,[-1.0,1.62,-6.0],[0,1.7,-21],38]]
    let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++
    const n=keys.length-1,h=keys[i+1][0]-keys[i][0],x=sat((t-keys[i][0])/h),x2=x*x,x3=x2*x
    const curve=(w:1|2)=>{
      const p=(j:number)=>new Vector3(...keys[Math.max(0,Math.min(n,j))][w]),slope=(j:number)=>{const a=Math.max(0,j-1),b=Math.min(n,j+1);return p(b).sub(p(a)).multiplyScalar(h/(keys[b][0]-keys[a][0]))}
      return p(i).multiplyScalar(2*x3-3*x2+1).addScaledVector(slope(i),x3-2*x2+x).addScaledVector(p(i+1),3*x2-2*x3).addScaledVector(slope(i+1),x3-x2)
    }
    return [curve(1),curve(2),mix(keys[i][3],keys[i+1][3],x2*(3-2*x))]
  }
  update(kit:Parameters<Make>[0],f:Frame){
    const {t,phone}=f,early=after(t),{page,shape,sheets,pin,labels}=this,l=this.line
    // The page turns into its place on the desk while it still fills the frame.
    const lies=smooth(.45,2.15,early),m=new Matrix4()
    m.elements=this.S.elements.map((v,i)=>mix(v,i%5?0:1,lies)) as typeof m.elements
    this.set.matrix.makeTranslation(pin.x,pin.y,0).multiply(m).multiply(new Matrix4().makeTranslation(-pin.x,-pin.y,0));this.set.matrixWorldNeedsUpdate=true
    // How much of the page the short side of the picture covers now.
    const v=this.view(f),frame=2*v.position[2]*Math.tan(v.fov*Math.PI/360)/this.fine*Math.min(1,f.w/f.h)
    page.set({frame,pixels:Math.min(f.w,f.h),phone,time:t,tip:tip(t,phone),dim:1-smooth(.1,1.0,early),head:smooth(1.6,2.2,t)*(1-smooth(when.edge-.05,when.edge+.2,t)),night:smooth(2.2,when.edge+.5,t)})
    // Out of the page and through the hall.
    const o=Math.max(0,t-when.edge),falls=Math.max(0,o-.24),pace=9.3,wet=this.ink!.length,gone=1.15*o+pace*(falls-.85*(1-Math.exp(-falls/.85)))-wet
    // Behind the painting it waits for us, then it runs on ahead.
    const slow=this.rest-6,ran=gone+.35*o,held=ran>slow?slow+6*(1-Math.exp(-(ran-slow)/6)):ran,end=mix(held,l.length,sat((t-12)/2.4)**1.5)
    const gold=smooth(7.2,14.5,t)*.96
    l.set(end,-wet,gold,1);l.root.visible=end>0;this.ink!.set(end+wet,0,gold,1);this.ink!.root.visible=o>0
    if(end>0&&end<l.length-.05){
      // It lights the floor before it. While the tip runs past beside us, outside of the
      // picture, nobody could say where that light is from.
      const tip=l.at(end),glow=smooth(.4,1.3,o)*inside(v,f.w/f.h,tip)
      if(glow>0)kit.lights.spark(this.spark.copy(tip).setY(tip.y+.05),[1.6*glow,.18*glow,.07*glow],mix(.3,1.1,smooth(.5,2,o)))
    }
    // Glass.
    const open=smooth(when.open,when.opened,t),thick=mix(.004,.027,smooth(3.6,5.6,early)),edge=mix(.0,.55,smooth(2.6,5,early))+.35*open
    names.forEach((n,i)=>{const z=(i-(i<2?2:1))*thick,r=sheets[n]!.root.position,[ax,az]=apart[n];r.x=(phone?apartTall[n]:ax)*open;r.z=mix(z,az*(phone?.8:1),open);sheets[n]!.set(1,edge,smooth(2.4,5,early))})
    // The paper and the ink lie on the desk, and the line hangs from its edge.
    const [dx,dz]=this.desk;page.root.position.set(dx*open,0,dz*open);this.ink!.root.position.copy(page.root.position);l.carry(open,1-(1-open)**2.2)
    this.panel.power=smooth(1.2,4,early)*1.1
    const words=(set:Label[],a:number,b:number,gap:number,bright=1)=>set.forEach((x,i)=>x.set(smooth(a+i*gap,a+i*gap+.6,t),bright*(1-smooth(b,b+.28,t))))
    const deep=this.deep(t);labels.live.forEach((l,i)=>l.root.position.copy(deep).setY(deep.y-this.rows[i]))
    words(labels.title,when.title,when.titled,.18);words(labels.told,when.text,when.told,.11);words(labels.live,when.live,when.over,.05)
  }
  dispose(){
    this.forget();for(const s of Object.values(this.sheets))s.dispose();this.page?.dispose();this.ink?.dispose();this.line?.dispose()
    for(const l of Object.values(this.labels).flat())l.dispose()
  }
}
export const make:Make=kit=>{
  const group=new Group(),panes:Pane[]=[],loaded:Texture[]=[]
  // The small lights that the panes mirror: all but the tip of the line. Its image would
  // run over the pictures and their words as a red ball.
  const {lampAt,lampInk}=kit.lights.uniforms,mirrored={value:lampInk.value},none=new Vector3()
  let room:Room|undefined,months=new Group()
  // Which of the two pictures of the room is needed. A turned phone gets the other.
  const kinds=()=>upright(kit.air.size.value.x,kit.air.size.value.y)
  const art:Partial<Record<'wide'|'tall',Art>>={}
  function* load(phone:boolean):Generator<Step>{
    const name=phone?'tall':'wide'
    if(art[name])return
    const maps={} as Art['maps']
    for(const n of [...names,'page','wax','leaf','ink','light'] as const){maps[n]=yield* kit.texture('ending/open/'+name+'-'+n+'.webp',n==='ink'?{color:NoColorSpace}:undefined);loaded.push(maps[n])}
    art[name]={maps}
  }
  let turning:Generator<Step>|undefined
  const place=(phone:boolean)=>panes.forEach((p,i)=>{
    const side=i%2?1:-1,row=Math.floor(i/2)
    p.root.position.set(side*(phone?4.4:6.7),1.75,[15.4,9.8,4.2,-2.6,-9.2,-15.8][row]);p.root.rotation.y=-side*(phone?.75:.62)
  })
  function* build(phone:boolean,soft:boolean):Generator<Step>{
    if(room){group.remove(room.root);room.dispose()}
    room=new Room(kit,phone,art[phone?'tall':'wide']!);yield* room.fill(kit,soft);group.add(room.root);place(phone)
  }
  return {group,early:0,late:1.6,
    says:[[.2,'A red line leaves the page. The view draws back from the paper to a vast dark hall with twelve lit panes of glass.'],[when.title,'How this film was made.'],
      [when.text,'The stories came from AI News Daily. One person directed. AI painted, coded and composed.'],[when.live,'No scene is generated video. Code draws each one while you watch.']],
    stills:[[0,7.3],[7.8,11.4],[12.4,14.4]],
    red:{leave:[kinds()?-.31:-.5,.03,-16.6],from:14.0,leaves:.021},
    hall:({t})=>smooth(1.4,2.4,after(t)),
    *prepare(){
      const phone=kinds()
      yield* load(phone)
      for(let i=0;i<12;i++){
        const map=yield* kit.texture('ending/open/m'+String(i+1).padStart(2,'0')+'.webp');loaded.push(map)
        const p=pane(kit,{picture:map,w:3.2,h:1.8,height:1.75});(p.panel.object as Mesh<BufferGeometry,ShaderMaterial>).material.uniforms.lampInk=mirrored;panes.push(p);months.add(p.root);yield 'work'
      }
      group.add(months);yield* build(phone,true)
    },
    turn(w,h){
      const phone=upright(w,h)
      if(room!.phone===phone||art[phone?'tall':'wide'])return
      const next=(turning??=load(phone)).next()
      if(!next.done)return next.value
      turning=undefined;return 'work'
    },
    view(f){return room!.view(f)},
    update(f){
      if(room!.phone!==f.phone){
        if(art[f.phone?'tall':'wide']){turning?.return(undefined);turning=undefined;for(const _ of build(f.phone,false));}
        else (turning??=load(f.phone)).next()
      }
      room!.update(kit,f)
      const {x,y,z}=room!.spark;mirrored.value=lampInk.value.map((ink,i)=>{const a=lampAt.value[i];return a.x===x&&a.y===y&&a.z===z?none:ink})
      const {t}=f
      panes.forEach((p,i)=>{
        const first=when.panes+i*.155,on=smooth(first,first+.6,t),flash=Math.exp(-Math.max(0,t-first-.35)*2.2)*on
        // Behind words the pictures step back.
        const calm=i%2?1:1-.72*smooth(7.6,8.4,t)*(1-smooth(12.5,13.3,t))*(i>4?1:0)
        p.set({lit:(on*.86+.5*flash)*calm,edge:.05+on*.34+.9*flash,show:1});p.root.visible=t>2.9
      })
    },
    dispose(){turning?.return(undefined);turning=undefined;room?.dispose();for(const p of panes)p.dispose();for(const t of loaded)t.dispose()}
  }
}
