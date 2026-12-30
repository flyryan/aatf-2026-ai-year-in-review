import type {Tube} from '../../previously/tube.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import {type C,sheet} from '../../overture/paint.ts'
import {tubeBox} from '../dawn/screen.ts'

// The film bends what is on the tube in three passes over canvases larger than
// the screen. In the first seconds the picture on it is the running film, and
// that alone is enough work for a frame. So here the same curve is one shader:
// for every pixel of the glass it looks up where on the flat picture it came
// from. Scanlines, reflections and the edge are still the film's own.
const head=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform sampler2D film;uniform vec2 from,span,texel;uniform vec4 at;uniform float bow,spread;
vec2 flat_(vec2 p){
  float v=(p.y-220.)/102.,x=399.+(p.x-399.-bow*5.6*v)/(1.-bow*.034*v*v);
  float u=(x-399.)/121.;
  return vec2(x,220.+(p.y-220.-bow*(2.2*u*u-11.3*u))/(1.-bow*(.065*u*u+.036*u)));
}
`
export const bent=head+/* glsl */`void main(){
  vec2 p=(flat_(from+vec2(uv.x,1.-uv.y)*span)-at.xy)/at.zw,a=vec2(.38,.92)*texel*spread,b=vec2(-a.y*texel.x/texel.y,a.x*texel.y/texel.x);
  vec3 c=(texture(film,p+a).rgb+texture(film,p-a).rgb+texture(film,p+b).rgb+texture(film,p-b).rgb)*.25;
  // Dark above and below it. At the sides its last column goes on under the frame.
  color=vec4(mix(vec3(.0078,.0235,.0471),c,clamp(min(p.y,1.-p.y)/max(fwidth(p.y),1e-6)+.5,0.,1.)),1.);
}`
// The page that he calls up with a key (eve.ts). The tube loses its hold: the old picture
// rolls up and away, a dark bar behind it, and the page comes after it and stands. `roll`:
// how far that has got, how much the lines sway meanwhile, how bright the page is by then.
export const gap=.16
const turns=head+/* glsl */`uniform sampler2D page;uniform vec4 lies;uniform vec3 roll;
void main(){
  vec2 q=flat_(from+vec2(uv.x,1.-uv.y)*span),g=(q-lies.xy)/lies.zw,gx=dFdx(g),gy=dFdy(g);
  g.x+=roll.y*(.5*sin(g.y*7.+roll.x*11.)+.16*sin(g.y*31.-roll.x*23.)+.9*exp(-g.y*6.));
  float r=g.y+roll.x,soft=max(abs(gy.y)+abs(gx.y),1e-5);
  // As the tube shows a white page in the evening: a little grey, and darker to its edges.
  vec2 e=(g-.5)*2.;vec3 c=textureGrad(page,vec2(g.x,r-${(1+gap).toFixed(2)}),gx,gy).rgb*vec3(.88,.862,.835)*(1.-.16*dot(e,e)*.5)*roll.z;
  if(roll.x<${(1+gap).toFixed(2)}){
    vec2 p=(lies.xy+vec2(g.x,r)*lies.zw-at.xy)/at.zw,a=vec2(.38,.92)*texel*spread,b=vec2(-a.y*texel.x/texel.y,a.x*texel.y/texel.x);
    vec3 was=(texture(film,p+a).rgb+texture(film,p-a).rgb+texture(film,p+b).rgb+texture(film,p-b).rgb)*.25,dark=vec3(.0078,.0235,.0471);
    was=mix(dark,was,clamp(min(p.y,1.-p.y)/max(lies.w/at.w*soft,1e-6)+.5,0.,1.)*step(r,1.));
    c=mix(was,c,clamp((r-${(1+gap).toFixed(2)})/soft+.5,0.,1.));
  }
  color=vec4(c,1.);
}`
type Bounds={left:number,right:number,top:number,bottom:number}
type Rect={x:number,y:number,w:number,h:number}
type Draw=(seconds:number,w:number,h:number)=>HTMLCanvasElement
type Roll=readonly [far:number,sways:number,bright:number]
type Shown={slot:number,w:number,h:number}
type Project=(doc:unknown,bounds:Bounds,zoom:number,bow:number,focus:number,w:number,h:number)=>{image:HTMLCanvasElement,W:number,H:number,left:number,top:number,scale:number}

// The film's last picture lies on the tube, whatever it is. The train runs on at
// its own pace for `even` seconds, then it slows down evenly and stands at `stops`.
// The scene has pictures for `runs` seconds after the film's end (slowdown.ts).
const even=1.6,stops=3.2,runs=(even+stops)/2
export const second=(t:number)=>t<=even?t:t>=stops?runs:t-(t-even)**2/(2*(stops-even))
// So many pictures a second the tube shows while the film plays live, and the
// last one of them.
export const rate=30,resting=Math.ceil(stops*rate)
// What to do for one frame at second t, if the card holds `held` and the film's
// canvas `drawn`: draw the film, or send what is drawn. Both only at the start.
// `last`: no later picture is ever wanted.
export function plan(t:number,w:number,h:number,held?:Shown,drawn?:Shown,last=resting){
  const is=(k:Shown|undefined,n:number)=>!!k&&k.slot===n&&k.w===w&&k.h===h,due=Math.min(last,Math.round(t*rate))
  // The clock is never quite even. The next picture is drawn before its turn
  // comes, as long as the one on the tube isn't older than a picture lasts.
  const slot=held&&held.slot===due-1&&!is(drawn,due)&&t*rate-held.slot<.9?due-1:due
  // The tube was flat until now, and what is on the film's canvas goes out first.
  if(!held&&drawn&&drawn.w===w&&drawn.h===h&&Math.abs(due-drawn.slot)<2)return {slot:drawn.slot,draw:undefined,send:true}
  // One that was drawn in the old size goes out as it is: its own size follows.
  if(held?.slot!==slot)return {slot,draw:is(drawn,slot)||held&&drawn?.slot===slot?undefined:slot,send:true}
  // In the new size comes the next one, or the last one once more.
  if(!is(held,slot)&&is(drawn,slot))return {slot,draw:undefined,send:true}
  if(!is(held,slot)&&slot===last)return {slot,draw:slot,send:false}
  return {slot,draw:slot===last||is(drawn,slot+1)?undefined:slot+1,send:false}
}

// Pixels for one unit of the room, at the least, in src/previously/tube.ts.
export const fine=3.25
const all:Bounds={left:256,top:92,right:544,bottom:348},lies:Rect={x:tubeBox[0],y:tubeBox[1],w:tubeBox[2],h:tubeBox[3]}
let off:C|undefined
// Larger than the glass on every side, so that only the tube's own edge shows.
function dark(color:string){
  const c=off??=sheet(8,8);c.fillStyle=color;c.fillRect(0,0,8,8)
  return {image:c.canvas,W:8,H:8,left:256,top:92,scale:8/288}
}
export class Bend{
  private film?:Texture
  private held?:Shown
  private drawn?:Shown
  private frame?:HTMLCanvasElement
  // While the film plays, one frame draws the next picture of the tube and the
  // following one sends it to the card. A jump, a pause and a render do both at
  // once, for exactly their own second. Camera, room and light know nothing of it.
  live=false
  // Whether a flat tube may take the film's own canvas. A render wants the shader's.
  direct=false
  // What stands on the tube, and where: the film's frame in room units. Without
  // it the film's own passes do the work.
  private showing?:{at:Rect,x:number,y:number,w:number,h:number,on:Texture,near?:number,straight?:HTMLCanvasElement,roll?:Roll}
  // A painted picture, and what it shows. It goes to the card when that changes.
  private photo?:Texture
  private painted=''
  private flat?:C
  private night?:string
  // The page of December 31, while it is here (eve.ts), and what the canvas shows of it.
  page?:Texture
  private stands=''
  constructor(readonly glass:Glass){}
  readonly programs=['bent','turns'] as const
  compile(){this.glass.compile('bent',bent);this.glass.compile('turns',turns)}
  // The only step of the film's tube that is replaced.
  into(tube:Tube){
    const own=tube as unknown as {project:Project},before=own.project
    own.project=(doc,bounds,zoom,bow,focus,w,h)=>this.showing?this.project(bounds,zoom,bow,w,h):this.night?dark(this.night):before.call(tube,doc,bounds,zoom,bow,focus,w,h)
  }
  // `whole`: the tube is still flat and its picture fills the frame.
  show(film:Draw,t:number,w:number,h:number,at:Rect,x:number,y:number,whole=false,last=resting){
    const on=this.film??=this.texture()
    if(whole&&this.direct){
      // It goes onto the glass as it is. To draw it and to send it at once would hold
      // up the pictures in which the film becomes a tube.
      this.frame=film(second(t),w,h);this.drawn={slot:Math.round(t*rate),w,h};this.held=undefined
      this.showing={at,x,y,w,h,on,straight:this.frame};return
    }
    // Somebody else may have used the film's canvas in between.
    if(this.frame?.width!==this.drawn?.w||this.frame?.height!==this.drawn?.h)this.drawn=undefined
    const now=Math.min(last,Math.round(t*rate)),{draw,send}=this.live?plan(t,w,h,this.held,this.drawn,last):{draw:now,send:true}
    if(draw!==undefined){this.frame=film(second(this.live?draw/rate:t),w,h);this.drawn={slot:draw,w,h}}
    if(send){this.send(on,this.frame!);this.held={...this.drawn!}}
    this.showing={at,x,y,w:this.held!.w,h:this.held!.h,on}
  }
  // The page instead of the film: while it rolls in, behind the picture that `show` has just put there. Once
  // it stands the film's picture isn't needed any more, and the card gets its room back.
  turn(roll:Roll,near:number){
    if(this.showing&&roll[0]<1+gap){this.showing={...this.showing,near,roll};return}
    if(this.held){
      const {gl}=this.glass;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.film!.texture)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);this.held=undefined
    }
    this.showing={at:lies,x:0,y:0,w:1,h:1,on:this.page!,near,roll}
  }
  // The same for a picture of our own: `what` names everything it depends on. It is
  // bent as finely as the film's own tube does it, and only then made as small as it
  // is seen: on a phone it would be soft otherwise. `near` is how large a unit is.
  paint(what:string,w:number,h:number,draw:(c:C)=>void,at:Rect,x:number,y:number,near:number){
    const on=this.photo??=this.texture()
    if(this.painted!==what){
      const c=this.flat??=sheet(w,h)
      if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
      c.resetTransform();c.imageSmoothingQuality='high';draw(c)
      this.send(on,c.canvas);this.painted=what
    }
    this.showing={at,x,y,w,h,on,near}
  }
  private texture():Texture{
    const {gl}=this.glass,texture=gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,texture)
    for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    return {texture}
  }
  private send(to:Texture,from:HTMLCanvasElement){
    const {gl}=this.glass
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,to.texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,from)
  }
  hide(){this.showing=this.night=undefined}
  // Once with an empty picture as large as the film's, before anybody looks.
  proof(w:number,h:number){
    const {gl}=this.glass,on=this.film??=this.texture()
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,on.texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    this.held=undefined
    this.showing={at:{x:299,y:140,w:200,h:160},x:0,y:0,w,h,on}
    this.project(all,w/200,0,w,h);this.showing={...this.showing,near:1,roll:[.5,0,1]};this.page??=on
    this.project(all,1,1,w,h);if(this.page===on)this.page=undefined
    this.hide()
  }
  // A tube that is off shows one colour. Bent, it is the same colour: the film's own
  // passes took 25 ms for that in Safari while the camera is close.
  sleep(color:string){this.hide();this.night=color}
  private project(bounds:Bounds,zoom:number,bow:number,w:number,h:number){
    let {at,x,y,w:fw,h:fh,on,near=0,straight,roll}=this.showing!;const {gl}=this.glass
    if(straight)return {image:straight,W:fw,H:fh,left:at.x,top:at.y,scale:fw/at.w}
    // The whole tube has to fit, on a phone too.
    // The canvas keeps one size, whatever is on the tube.
    const GW=Math.max(w+96,Math.ceil(288*fine)+6),GH=Math.max(h+96,Math.ceil(256*fine)+6)
    // The page always whole and from one place. So, once it stands, the canvas has it already.
    if(roll){bounds=all;x=y=0}
    if(near)zoom=Math.min(Math.max(fine,near*1.15),(GW-6)/(Math.min(544,bounds.right)-Math.max(256,bounds.left)),(GH-6)/(Math.min(348,bounds.bottom)-Math.max(92,bounds.top)))
    // Whole pixels of the screen, so nothing is sampled twice.
    const L=Math.floor(Math.max(256,bounds.left)*zoom+x),T=Math.floor(Math.max(92,bounds.top)*zoom+y)
    const W=Math.min(GW,Math.ceil(Math.min(544,bounds.right)*zoom+x)-L),H=Math.min(GH,Math.ceil(Math.min(348,bounds.bottom)*zoom+y)-T)
    const left=(L-x)/zoom,top=(T-y)/zoom
    const image=this.glass.canvas,seen={image,W,H,left,top,scale:zoom},stands=roll&&roll[0]>=1+gap?[GW,GH,zoom,bow,...roll].join():''
    if(stands&&stands===this.stands)return seen
    this.stands=stands
    this.glass.size(GW,GH)
    gl.viewport(0,GH-H,W,H)
    // How many pixels of the film fall on one of the screen.
    const less=fw/(at.w*zoom)
    this.glass.use(roll?'turns':'bent',{film:on,from:[left,top],span:[W/zoom,H/zoom],at:[at.x,at.y,at.w,at.h],texel:[1/fw,1/fh],bow,spread:.42*Math.sqrt(Math.max(0,less*less-1)),...(roll?{page:this.page!,lies:tubeBox,roll}:{})})
    this.glass.fill()
    return seen
  }
}
