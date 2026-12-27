import type {C} from '../../overture/paint.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import type {Step} from '../../overture/shaders.ts'
import {type Camera,type M3,board,columns,invert,mul} from './space.ts'
import {type Page,sheetBox} from './page.ts'
import {wordBox} from './relief.ts'
import {pixels,rest} from './slice.ts'
import {google} from '../../overture/plates.ts'

// Something flat that lies on the desk, under any camera: the pad with what is on it,
// and the desk as the opening paints it from above.
const lying=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame;uniform mat3 toPic;uniform sampler2D pic,word;uniform vec4 box;uniform float level,folds,lit;
void main(){
  vec3 q=toPic*vec3(uv.x*frame.x,(1.-uv.y)*frame.y,1.);
  if(q.z<=0.){color=vec4(0.);return;}
  vec2 p=q.xy/q.z,soft=max(fwidth(p),vec2(1e-6)),e=clamp(min(p,1.-p)/soft+.5,0.,1.);
  // On the horizon the soft edge has no end: a whole row of the frame would take a little of it.
  if(max(abs(p.x-.5),abs(p.y-.5))>1.){color=vec4(0.);return;}
  // The desk's picture is mirrored below itself, and above, where the room takes over softly (long.ts).
  if(folds>0.){e.y=clamp((1.-p.y)/soft.y+.5,0.,1.);p.y=(1.-abs(1.-2.*abs(p.y)))*folds;}
  color=texture(pic,p);
  // The word that went through from last year's leaf, as the lamp shows it.
  if(lit>0.){vec2 st=(p-box.xy)/box.zw,i=step(vec2(0.),st)*step(st,vec2(1.));vec4 a=texture(word,st)*i.x*i.y*lit;color.rgb=color.rgb*(1.-a.a)+a.rgb;}
  color*=level*e.x*e.y;
}`
export class Lying{
  private pages=new Map<string,Texture>()
  private wood?:Texture
  constructor(private glass:Glass){}
  compile(){this.glass.compile('lying',lying)}
  *prepare(desk:HTMLImageElement):Generator<Step>{this.wood??=yield* this.glass.send(desk)}
  // The pad twice: with last year's leaf on it, and open.
  // `atOnce`: nobody gives the browser a turn meanwhile.
  *bind(page:Page,phone:boolean,draw:(c:C)=>void,atOnce=false):Generator<Step>{
    for(const last of [true,false]){
      const key=String(phone)+last
      if(this.pages.has(key))continue
      const c=page.whole(phone,last,draw);yield 'work'
      // Chrome keeps the colours of a canvas multiplied by their opacity, just as the card wants them, and
      // hands them over byte for byte (send). What was just drawn is there one picture later. The browser
      // cuts the strips on its own time, so whoever can't wait reads the pixels, and so does everybody
      // if the strips fail.
      if(google&&!atOnce){
        yield 'wait'
        try{this.pages.set(key,yield* this.glass.send(c.canvas));c.canvas.width=1;continue}catch{}
      }
      const {width:w,height:h}=c.canvas,d=yield* pixels(c)
      // Its shadow is half clear. The card wants colours multiplied by their opacity.
      for(let i=0;i<d.length;i+=4){
        if((i&65535)===0)yield* rest()
        const a=d[i+3];if(a<255){d[i]=d[i]*a/255;d[i+1]=d[i+1]*a/255;d[i+2]=d[i+2]*a/255}
      }
      c.canvas.width=1
      this.pages.set(key,yield* this.glass.send(new ImageData(d as Uint8ClampedArray<ArrayBuffer>,w,h)))
    }
  }
  // `mode` none lays it down, over lays it on what is there.
  // `mark`: the word on the open page, by the lamp.
  page(w:number,h:number,camera:Camera,phone:boolean,last:boolean,mark?:{picture:Texture,level:number},mode:'over'|'none'='over'){
    const {x,y,w:W,h:H}=sheetBox(phone,!last),m=mul(board(camera,phone),[W,0,x,0,H,y,0,0,1]),pic=this.pages.get(String(phone)+last)!,b=wordBox(phone)
    this.glass.use('lying',{frame:[w,h],toPic:columns(invert(m)),pic,level:1,folds:0,word:mark?.picture??pic,box:[(b.x-x)/W,(b.y-y)/H,b.w/W,b.h/H],lit:last?0:mark?.level??0});this.glass.fill(mode)
  }
  // The desk of the opening. toPic: from the frame to its picture, 0 to 1.
  desk(w:number,h:number,toPic:M3,part:number){
    this.glass.use('lying',{frame:[w,h],toPic:columns(toPic),pic:this.wood!,word:this.wood!,lit:0,level:1,folds:part});this.glass.fill()
  }
}
