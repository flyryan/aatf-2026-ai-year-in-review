import {type C,sheet} from '../../overture/paint.ts'
import {Glass,type Texture} from '../../glass/glass.ts'
import {lamp,outside,own,screen,sees,together} from './times.ts'
import {dotSize,dots,size} from './page.ts'
import {type From,arrow,bylamp,eye,fibres,word,wordBox} from './relief.ts'
import {calm} from './long.ts'
import {beside,breath,bulb,falls,packed,through,toLight,tube} from './through.ts'
import {limbs} from './limbs.ts'
import {type M3,type Spot,columns,invert,onDesk,pad} from './space.ts'
import {lying} from './hand.ts'

// Light from a burst far away, through the window, almost level with the page.
// Where it falls is the same function as in the room (through.ts), so desk and page
// carry one shadow of one window, and it stands still. A burst changes only how
// much light there is and in which colour. What it is multiplied with is the
// page of the opening, so the paper stays that paper.
const thick=[0,1].map(i=>toLight[i]/toLight[2]*.012)
// Where the pad lies, the open leaf beside it, and what the pencil keeps from the window's light.
const lies=/* glsl */`float inside(vec2 p,float soft){
  vec2 a=smoothstep(vec2(-7.-soft,-5.-soft),vec2(-7.+soft,-5.+soft),p),b=1.-smoothstep(page+vec2(12.-soft,19.-soft),page+vec2(12.+soft,19.+soft),p);
  return a.x*a.y*b.x*b.y;
}
// Last year's leaf, open at the left of the fold.
float beside(vec2 p,float soft){
  vec2 a=smoothstep(vec2(-page.x-soft,-soft),vec2(-page.x+soft,soft),p);
  return a.x*a.y*step(p.x,0.)*(1.-smoothstep(page.y-soft,page.y+soft,p.y));
}
// The pencil lies on it and keeps the light off a strip that is some widths long.
float kept(vec2 p){
  vec2 n=vec2(-pencil.w,pencil.z),d=p-pencil.xy;float v=dot(d,n),go=-v/dot(to,n),e=dot(d+to*go,pencil.zw)/unit;
  return smoothstep(0.,2.,go)*(1.-smoothstep(52.,82.,go))*smoothstep(-2.,14.,e)*(1.-smoothstep(172.,178.,e));
}
`
// Slopes of the word that was written on the page before.
const deep=/* glsl */`uniform sampler2D word;uniform vec4 box;
vec2 deep(vec2 p){
  vec2 st=(p-box.xy)/box.zw,e=smoothstep(vec2(0.),vec2(.02),st)*smoothstep(vec2(0.),vec2(.02),1.-st);
  return (texture(word,clamp(st,0.,1.)).xy*255.-128.)/127.*e.x*e.y;
}
`
// how: 0 what is taken away, for colour times colour; the walls that look at a burst get brighter than
// the paper, and that comes after: 1 for a canvas, 2 on the card.
const light=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
${through}${falls}
uniform vec2 frame,page;uniform mat3 toPage;
uniform sampler2D grain;
uniform vec4 shine[3];uniform vec4 marks;uniform vec4 marks2;uniform vec2 to;uniform mat3 metres;
uniform float seeing,lampOn,dotSize,calm,level,only,own,how;uniform vec2 burstOn,skyOn,tubeOn;uniform vec3 screen;uniform vec4 pencil;uniform float unit;
${lies}${deep}// Darker than the paper it gets fast, brighter hardly.
float toned(float v){return v<1.?exp(-(1.-v)*.92):1.+.95*(1.-exp(-(v-1.)*.9));}
vec3 dent(vec2 p,vec2 at){
  vec2 d=p-at;float r=length(d),s=smoothstep(dotSize*1.12,dotSize*.78,r);
  return vec3(-d/max(r,.01)*smoothstep(dotSize*.5,dotSize*.95,r)*smoothstep(dotSize*1.3,dotSize*.95,r),s);
}
void main(){
  vec2 px=vec2(uv.x*frame.x,(1.-uv.y)*frame.y);
  vec3 at3=toPage*vec3(px,1.);
  // Behind the camera there is no desk.
  if(at3.z<=0.){color=vec4(how>.5?0.:1.);return;}
  vec2 p=at3.xy/at3.z,q=p/page,away=abs(p-box.xy-box.zw*.5)-box.zw*.5;
  // Only the word has walls.
  if(how>.5&&max(away.x,away.y)>0.){color=vec4(0.);return;}
  float onPage=step(0.,p.x)*step(0.,p.y)*step(p.x,page.x)*step(p.y,page.y),leaf=beside(p,.6),book1=inside(p,.6),paper=max(onPage,leaf),both=max(book1,leaf);
  vec2 d=deep(p)*onPage;
  // Fibres of the sheet, the felt it was pressed on, and its slow waves.
  vec3 g=texture(grain,p/104.).xyz,f=texture(grain,p.yx/61.+.37).xyz,big=texture(grain,p/353.+.31).xyz;
  vec2 tooth=(g.xy-.5)*.60+(f.yx-.5)*.34+(big.xy-.5)*.5;
  vec2 wave=vec2(sin(p.x*.0121+p.y*.0043+1.3)*.012+sin(p.x*.027-p.y*.011)*.006,sin(p.y*.0147+p.x*.0061)*.014);
  wave.x+=.10*exp(-abs(p.x)/17.);
  vec3 dents=dent(p,marks.xy)+dent(p,marks.zw)+dent(p,marks2.xy);
  vec2 wood=vec2((g.x-.5)*.10,(g.y-.5)*.22+(texture(grain,vec2(p.x/900.,p.y/90.)).y-.5)*.5);
  float wax=clamp(dents.z,0.,1.)*onPage;d*=1.-wax;
  const float low=6.2;
  vec2 slope=mix(wood*.8,tooth*.25+wave-dents.xy*.34*wax,paper);
  float face=toned(1.-dot(slope,to)*low*.62);
  // The book stands on the wood and throws its shadow away from the window.
  float s=0.;
  for(int j=1;j<=5;j++)s+=inside(p+to*30.*float(j)*.2,1.5+float(j))*.2;
  // On the leaf it is shorter: near the fold that one still comes down from the book.
  float falls1=mix(1.-mix(.86,.62,leaf)*smoothstep(0.,.75,s),1.,step(0.,p.x)*book1);
  float gets=falls1*(1.-.72*leaf*kept(p));face*=gets;
  // The page lies twelve millimetres above the desk, and low light meets it sooner.
  vec2 place=(metres*vec3(p,1.)).xy;float open=glassy(place-vec2(${thick.map(v=>v.toFixed(5)).join()})*book1);
  vec3 burst=vec3(0.);
  for(int i=0;i<3;i++)burst+=shine[i].rgb;
  // Night, and blue. It is dark, but one sees where everything lies.
  vec3 sum=(vec3(.150,.215,.370)*(1.06-.16*clamp(q.y,0.,1.5))+burst*.11)*(1.+.5*tooth.y);
  // The window lies there from the first moment on, by the light of the sky.
  vec3 sky=vec3(.150,.205,.330)*calm*open;
  sum+=sky*face;
  sum+=burst*face*open*1.55;
  vec3 n=normalize(vec3(-(tooth*.55-dents.xy*1.1),1.)),h=normalize(vec3(to,.34)+vec3(0.,0.,1.));
  sum+=burst*wax*pow(max(dot(n,h),0.),38.)*1.3*(open+.05);
  // The tube, from beyond the keyboard: near it warm, and on the far side night.
  vec3 near=screen*pow(min(2.6,tubelit(place)),1.3)*(.82+.5*(1.-dot(tooth,vec2(.6,-.8))))*mix(1.,falls1,.8)*.80;
  sum+=near;
  // Each light finds the slopes of the word by itself, from where it stands. All that they get
  // more or less of it, in one measure for every light.
  vec3 more=(sky*dot(d,skyOn)+burst*open*1.55*dot(d,burstOn))*gets+near*dot(d,tubeOn);
  vec3 dark=mix((1.-exp(-sum*1.5))*pow(max(1.+more/sum,0.),vec3(${eye.toFixed(4)}))*seeing,vec3(1.),own);
  // The lamp's own light is already in the painting.
  vec3 made=mix(vec3(1.),mix(dark,vec3(1.),lampOn),level*mix(1.,both,only)),over=max(made,1.);
  color=vec4(how<.5?min(made,1.):how<1.5?1.-1./over:over-1.,1.);
}`

// By the lamp a burst is a breath of colour, on paper and on wood. how: 0 what is taken
// away, for colour times colour; 1 what comes to it, for a canvas; 2 both at once, halved.
const early=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
${through}${falls}${breath}
uniform vec2 frame,page,to;uniform mat3 toPage,metres;uniform vec3 outside;uniform vec4 pencil;uniform float unit,only,how;uniform vec2 burstOn;
${lies}${deep}void main(){
  vec3 at3=toPage*vec3(uv.x*frame.x,(1.-uv.y)*frame.y,1.),f=vec3(1.);
  if(at3.z>0.){
    vec2 p=at3.xy/at3.z;
    float leaf=beside(p,.6),book1=inside(p,.6),paper=max(book1,leaf); // the page with its cut edges, and the leaf
    if(only>.5&&paper<=0.)discard;
    vec2 place=(metres*vec3(p,1.)).xy;
    // The pad stands on the wood, and beside it, away from the window, its shadow lies. On the
    // leaf that one and the pencil's are soft: by the lamp they would look like stains.
    float s=0.;
    for(int j=1;j<=5;j++)s+=inside(p+to*30.*float(j)*.2,1.5+float(j))*.2;
    float direct=glassy(place-vec2(${thick.map(v=>v.toFixed(5)).join()})*book1)*past(vec3(place,.012*book1))*(1.-(1.-.55*leaf)*(1.-book1)*smoothstep(0.,.75,s))*(1.-.4*leaf*kept(p));
    float there=(.10+.90*direct)*lampless(place);
    f=takes(outside,there,mix(.30,.95,paper));
    // It finds the word too, as far as it counts beside the lamp.
    vec3 g=outside*there*${beside};
    f*=pow(1.+g/(1.+g)*dot(deep(p),burstOn)*step(0.,p.x),vec3(${eye.toFixed(4)}));
    f=mix(vec3(1.),f,mix(1.,paper,only));
  }else if(only>.5)discard;
  vec3 more=max(f,1.);
  color=vec4(how<.5?min(f,1.):how<1.5?1.-1./more:f*.5+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);
}`

export class Rake{
  private word=new Map<string,Texture>()
  // The word by the lamp: for the page from above, and for the one a flying camera sees.
  private lit=new Map<boolean,{canvas:HTMLCanvasElement,texture:Texture}>()
  private grain?:Texture
  constructor(private glass:Glass){}
  compile(){this.glass.compile('rake',light);this.glass.compile('early',early)}
  *prepare(phone:boolean){
    this.grain??=yield* this.glass.send(yield* fibres(),true)
    const key=String(phone)
    if(!this.word.has(key)){
      const field=yield* word(phone),lit=yield* bylamp(field,phone,lights(phone).lamp),c=sheet(lit.width,lit.height)
      this.word.set(key,yield* this.glass.send(field))
      c.putImageData(lit,0,0);yield 'work'
      // The card wants colours multiplied by their opacity.
      for(let i=0,d=lit.data;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=d[i+k]*d[i+3]/255
      yield 'work'
      this.lit.set(phone,{canvas:c.canvas,texture:yield* this.glass.send(lit)})
    }
  }
  // On the page, in its own units: there from the start, under all that lies on it, and gone with the lamp.
  bylamp(c:C,t:number,phone:boolean){
    const lit=this.lit.get(phone),level=lamp(t),{x,y,w,h}=wordBox(phone)
    if(!lit||level<.01)return
    c.save();c.globalAlpha*=level;c.drawImage(lit.canvas,x,y,w,h);c.restore()
  }
  mark(t:number,phone:boolean){const lit=this.lit.get(phone);return lit&&{picture:lit.texture,level:lamp(t)}}
  // Whether the light outside or the tube is strong enough for walls brighter than the paper.
  private static glares(t:number){
    const night=[.300,.420,.700],near=screen(t)
    return lamp(t)<.9&&own(t)<1&&outside(t).reduce((sum,light)=>sum.map((v,i)=>v+1.66*light[i]),night.map((v,i)=>v+3.7*near[i])).some(v=>1.2*(1-Math.exp(-1.5*v))>1)
  }
  static lights(t:number){
    const shine=new Array<number>(12).fill(0)
    outside(t).forEach((light,i)=>shine.splice(i*4,4,...light))
    return {shine}
  }
  // It multiplies what is there. `level`: how much of it, while the camera is on its
  // way. `only`: on the paper and nowhere else. The shader keeps to them itself:
  // Chrome leaves a thin line where a canvas is clipped while it plays.
  // toPage: from the frame to the page, under any camera.
  pass(w:number,h:number,t:number,toPage:M3,phone:boolean,level=1,only=false,how:0|1=0,blend=true){
    const grain=this.grain,sheet=this.word.get(String(phone)),{glass}=this
    if(!grain||!sheet)return
    const pen=lying(phone),box=wordBox(phone),d=dots(phone),from=lights(phone),{gl}=glass,usual=glass.blend.bind(glass)
    glass.use('rake',{frame:[w,h],page:size(phone),toPage:columns(toPage),metres:columns(onDesk(phone)),word:sheet,grain,box:[box.x,box.y,box.w,box.h],
      ...Rake.lights(t),to:towards(phone),burstOn:arrow(from.burst,phone),skyOn:arrow(from.sky,phone),tubeOn:arrow(from.tube,phone),how,marks:[...d[0],...d[1]],marks2:[...d[2],0,0],dotSize:dotSize(phone),lampOn:lamp(t),seeing:sees(t),calm:calm(t),screen:screen(t),own:own(t),level,only:only?1:0,pencil:[pen.x,pen.y,Math.cos(pen.angle),Math.sin(pen.angle)],unit:pen.long/175})
    if(!blend){glass.fill();return}
    // Colour times colour. What was clear stays clear.
    glass.blend=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_COLOR,gl.ZERO,gl.ZERO,gl.ONE)}
    glass.fill()
    if(only&&Rake.glares(t)){
      glass.use('rake',{how:2});glass.blend=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_COLOR,gl.ONE,gl.ZERO,gl.ONE)}
      glass.fill()
    }
    glass.blend=usual
  }
  // While the lamp is on. `only`: on the paper and nowhere else.
  breathes(w:number,h:number,t:number,toPage:M3,phone:boolean,only=false,how:0|1|2=2,blend=true){
    const {glass}=this,{gl}=glass,pen=lying(phone),level=lamp(t),word=this.word.get(String(phone)),box=wordBox(phone),from=lights(phone),[burst,above]=[from.burst,from.lamp].map(l=>arrow(l,phone))
    if(!word)return
    glass.use('early',{frame:[w,h],word,box:[box.x,box.y,box.w,box.h],burstOn:[burst[0]-above[0],burst[1]-above[1]],page:size(phone),to:towards(phone),toPage:columns(toPage),metres:columns(onDesk(phone)),outside:together(t).map(v=>v*level),
      pencil:[pen.x,pen.y,Math.cos(pen.angle),Math.sin(pen.angle)],unit:pen.long/175,only:only?1:0,how,...packed(limbs(t,phone))})
    if(!blend){glass.fill();return}
    const usual=glass.blend.bind(glass)
    glass.blend=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_COLOR,how===2?gl.SRC_COLOR:gl.ZERO,gl.ZERO,gl.ONE)}
    glass.fill();glass.blend=usual
  }
  // Leaf, paws and paper draw on the same canvas, larger, in the same picture. Each new size would cost
  // the card a new one, twice in every picture, and that takes longer than the drawing. So this lies in
  // the upper corner, with one dot more to the right and below: nothing older is mixed in at the edge.
  private corner(W:number,H:number){
    const {canvas,gl}=this.glass
    if(canvas.width<W||canvas.height<H)this.glass.size(Math.max(canvas.width,W),Math.max(canvas.height,H))
    gl.viewport(0,canvas.height-H-1,W+1,H+1)
  }
  // The same over a canvas: first what is taken away, then what comes to it.
  over(c:C,w:number,h:number,t:number,toPage:M3,phone:boolean,scale:number){
    const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale))
    c.save();c.setTransform(1,0,0,1,0,0)
    for(const how of [0,1] as const){
      this.corner(W,H);this.breathes(w+w/W,h+h/H,t,toPage,phone,false,how,false)
      c.globalCompositeOperation=how?'color-dodge':'multiply';c.drawImage(this.glass.canvas,0,0,W,H,0,0,w,h)
    }
    c.restore()
  }
  draw(c:C,w:number,h:number,t:number,toPage:M3,phone:boolean,scale:number,level=1,only=false){
    const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale))
    this.corner(W,H);this.pass(w+w/W,h+h/H,t,toPage,phone,level,only,0,false)
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply'
    c.drawImage(this.glass.canvas,0,0,W,H,0,0,w,h)
    // The bright walls after it, and no more of the picture than the word.
    const [x,y,r,b]=this.around(toPage,phone,W/w,W,H)
    if(Rake.glares(t)&&r>x&&b>y){
      this.pass(w+w/W,h+h/H,t,toPage,phone,level,only,1,false);c.globalCompositeOperation='color-dodge'
      c.drawImage(this.glass.canvas,x,y,r-x,b-y,x*w/W,y*h/H,(r-x)*w/W,(b-y)*h/H)
    }
    c.restore()
  }
  // Where the word is in the picture, for a camera that looks straight down.
  private around(toPage:M3,phone:boolean,scale:number,W:number,H:number){
    const m=invert(toPage),{x,y,w,h}=wordBox(phone),at=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>[0,3].map(i=>(m[i]*a+m[i+1]*b+m[i+2])/(m[6]*a+m[7]*b+m[8])*scale))
    const [xs,ys]=[0,1].map(i=>at.map(p=>p[i])),keep=(v:number,most:number)=>Math.max(0,Math.min(most,v))
    return [keep(Math.floor(Math.min(...xs))-1,W),keep(Math.floor(Math.min(...ys))-1,H),keep(Math.ceil(Math.max(...xs))+1,W),keep(Math.ceil(Math.max(...ys))+1,H)]
  }
}
export const breathing=(t:number)=>lamp(t)>.004&&Math.max(...together(t))>.003
// The direction towards the window's light, on the page and in its own units.
export function towards(phone:boolean){
  const {turned}=pad(phone),[X,Y]=toLight,k=Math.cos(turned),n=Math.sin(turned),x=X*k+Y*n,y=X*n-Y*k,l=Math.hypot(x,y)
  return [x/l,y/l] as const
}
// Where each light stands, seen from the middle of the word: its direction on the page, and how low it is.
const seen=new Map<boolean,Record<'lamp'|'burst'|'sky'|'tube',From>>()
export function lights(phone:boolean){
  const was=seen.get(phone);if(was)return was
  const m=onDesk(phone),b=wordBox(phone),X=b.x+b.w*.45,Y=b.y+b.h*.6,at:Spot=[m[0]*X+m[1]*Y+m[2],m[3]*X+m[4]*Y+m[5],.012]
  const from=([x,y,z]:Spot):From=>{const u=x*m[0]+y*m[3],v=x*m[1]+y*m[4],l=Math.hypot(u,v);return [u/l,v/l,Math.hypot(x,y)/z]},to=(p:Spot)=>from([p[0]-at[0],p[1]-at[1],p[2]-at[2]])
  // The sky lights the page through the whole window, and what stands on the desk hides the lowest of
  // it, as it does with the tube's light. How low they still come is measured in the modelled room.
  const [across,down]=to(tube),all:Record<'lamp'|'burst'|'sky'|'tube',From>={lamp:to(bulb),burst:from(toLight),sky:phone?[.942,.335,1.57]:[.940,.341,1.65],tube:[across,down,phone?2.22:2.34]}
  seen.set(phone,all);return all
}
