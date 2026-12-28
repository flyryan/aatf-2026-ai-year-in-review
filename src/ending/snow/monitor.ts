import {BufferAttribute,BufferGeometry,NoColorSpace,Points,ShaderMaterial,SrcAlphaFactor,Vector2,ZeroFactor,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {ease,paint,pulse,sheet,tint} from '../../overture/paint.ts'
import {barrier,flakes,settled,sky,still,view} from '../../may/weather.ts'
import {front,mill} from '../../january/mill.ts'
import {glass,type WinterArt} from '../../may/winter.ts'
import {command,enter,typedAt} from '../../may/timing.ts'
import {Flat,over,plain,type Box} from './flat.ts'

// The picture on his monitor: the postcard of the film, src/may/weather.ts. Its
// parts are painted once by the film's own code. The graphics card turns the
// sails, lets it snow and lays the parts over each other, with the same numbers.
export const box:Box=[268,106,270,262]
// Moments of the ground and the sky. Between two of them one fades into the other:
// the glitter of the sea by day, then nightfall, then the snow that settles.
export const moments=[.6,1.55,2.5,3.45,4.45,4.9,5.3,5.7,6.1,6.5,6.95,7.45,8,8.95,9.9] as const
const day=4,white=12
const night=(t:number)=>ease(4.5,6.95,t),depth=(t:number)=>ease(5.34,7.99,t)
export const angle=(t:number)=>-.81-t*.763-.23*ease(4.66,6.64,t)
// Where the sails turn, and how large a metre is there.
const [cx,cy]=view.p(0,8.87,27.07),metre=view.size(27.07),reach=230
const tower:Box=[view.front-264,0,528,582]
// From the postcard (1000 by 700) to the drawing, and back: see display().
const place=/* glsl */`
vec2 drawn(vec2 p){vec2 a=vec2(-5.+p.x*.253,-5.+p.y*.25);return vec2(274.+a.x+.045*a.y,141.-.126*a.x+a.y);}
vec2 inner(vec2 q){float x=(q.x-274.-.045*(q.y-141.))/1.00567;return vec2(x,q.y-141.+.126*x);}
vec2 card(vec2 q){vec2 a=inner(q);return vec2((a.x+5.)/.253,(a.y+5.)/.25);}`

export class Monitor{
  readonly flat:Flat
  private last=''
  private readonly own:Texture[]=[]
  private readonly u
  static *make(kit:Kit,art:WinterArt,k:number):Generator<Step,Monitor>{
    const grounds:Texture[]=[],mills:Texture[]=[],own:Texture[]=[]
    const raw={color:NoColorSpace} as const,send=function*(c:HTMLCanvasElement){const t=yield* kit.send(c,raw);own.push(t);return t}
    let whole=false
    try{
      const work=still(art);let step=work.next()
      while(!step.done){yield 'work';step=work.next()}
      const set=step.value
      yield 'work'
      const full=sheet(view.w,view.h),part=sheet(tower[2],tower[3])
      part.translate(-tower[0],0)
      for(const [i,t] of moments.entries()){
        const small=sheet(640,448)
        full.clearRect(0,0,view.w,view.h);sky(full,art.coast,set.moon,t,night(t));yield 'work'
        const d=depth(t)
        if(d<1){full.drawImage(set.day,0,456);full.save();full.globalAlpha=1-ease(.29,.83,d);full.drawImage(set.flowers,0,498);full.restore()}
        set.blanket(full,set.drifts,d);yield 'work'
        barrier(full,d);small.drawImage(full.canvas,0,0,640,448);yield 'work'
        // Safari only paints when somebody asks for the picture. The first time
        // that is all of the landscape: ask for one pixel, and let it paint.
        if(!i){createImageBitmap(small.canvas,0,0,1,1).then(b=>b.close());const from=performance.now();while(performance.now()-from<80)yield 'wait'}
        grounds.push(yield* send(small.canvas))
        // The mill without its sails: they have no angle here.
        if(i<=day&&i>0||i>white){mills.push(mills[mills.length-1]);continue}
        part.clearRect(...tower);mill(part,view,art.plaster,NaN,front)
        const n=night(t)
        if(n>0){
          part.save();part.globalCompositeOperation='source-atop';part.globalAlpha=n
          part.fillStyle=tint(part,view.front-137,310,view.front+105,360,'#82bde124','#19345277','#182e4f9d')
          part.fillRect(...tower);part.restore()
          const roof=sheet(256,402);roof.translate(-508,-175);settled(roof,d,n,NaN);part.drawImage(roof.canvas,508,175)
        }
        yield 'work'
        mills.push(yield* send(part.canvas))
      }
      // Only the sails: everything the mill draws before them falls off the sheet.
      const sails=sheet(reach*2,reach*2);sails.translate(reach-cx,reach-cy)
      let turned=false
      const away=(y:number)=>y===8.87
      mill(sails,{...view,p:(x,y,z)=>{if(away(y))turned=true;return turned&&!away(y)?view.p(x,y,z):[-9000,-9000]}},art.plaster,0,front)
      yield 'work'
      const blades=yield* send(sails.canvas)
      // What lies over the picture: the tube's own shade, its reflection, the strip.
      const D=3,cut=(x:number,y:number,w:number,h:number)=>{const c=sheet(w*D,h*D);c.scale(D,D);c.translate(-x,-y);return c}
      const c=cut(...box);c.save();c.clip(glass);c.transform(1,-.126,.045,1,274,141)
      c.fillStyle=tint(c,0,0,241,0,'#19223175','#15253500','#13273400','#07132000','#10203000','#0413255e');c.fillRect(-2,-6,256,178)
      c.fillStyle=tint(c,0,-5,0,32,'#09122492','#22314300');c.fillRect(0,-6,252,40)
      paint(c,'M13 4L42 4L32 40L9 43Z M10 48L31 45L27 65L8 72Z',tint(c,17,12,34,71,'#fffce965','#fcf7de29','#eef4ff02'))
      c.fillStyle='#090d14';c.fillRect(-3,169,259,44);c.fillStyle='#e5e7cb86';c.fillRect(0,168.4,241,.64);c.restore()
      yield 'work'
      const front1=yield* send(c.canvas)
      // Red: inside the glass. Green: its dark outline.
      const m=cut(...box);m.fillStyle='#000';m.fillRect(...box);m.fillStyle='#f00';m.fill(glass);m.globalCompositeOperation='lighter';paint(m,glass,null,1.45,'#0f0c')
      const rim=yield* send(m.canvas)
      let ready=false;document.fonts.load('600 40px Jet').finally(()=>{ready=true});while(!ready)yield 'wait'
      const w=cut(0,166,253,24);w.font='600 19.25px Jet, monospace';w.textBaseline='alphabetic';w.fillStyle='#fff8e4'
      const long=w.measureText(command).width,start=121-.5*long;w.fillText(command,start,186.35)
      const words=yield* send(w.canvas)
      whole=true
      const monitor=new Monitor(kit,k,{grounds,mills,blades,front:front1,rim,words},own,start,long/command.length)
      yield* monitor.flat.ready(monitor)
      return monitor
    }finally{if(!whole)for(const t of own)t.dispose()}
  }
  private readonly maps:{grounds:Texture[],mills:Texture[],blades:Texture,front:Texture,rim:Texture,words:Texture}
  private readonly start:number
  private readonly step:number
  private constructor(kit:Kit,k:number,maps:{grounds:Texture[],mills:Texture[],blades:Texture,front:Texture,rim:Texture,words:Texture},own:Texture[],start:number,step:number){
    this.maps=maps;this.start=start;this.step=step
    this.own=own
    const f=this.flat=new Flat(kit.renderer,box,k),v=<T>(value:T)=>({value})
    const u=this.u={a:v(maps.grounds[0]),b:v(maps.grounds[0]),c:v(maps.mills[0]),d:v(maps.mills[0]),mixed:v(0),night:v(0),turn:v(0),t:v(0),k:v(k),
      typed:v(0),cursor:v(new Vector2()),signal:v(0),blades:v(maps.blades),front:v(maps.front),rim:v(maps.rim),words:v(maps.words)}
    f.add(box,`uniform sampler2D a;uniform sampler2D b;uniform float mixed;${place}
      void main(){vec2 p=card(q)/vec2(1000.,700.);p.y=1.-p.y;vec3 c=mix(texture2D(a,p).rgb,texture2D(b,p).rgb,mixed);
        // Above its upper edge the dark tube shows.
        gl_FragColor=vec4(mix(c,vec3(.043,.063,.090),smoothstep(-.001,.001,p.y-1.)),1.);}`,u,plain)
    this.snow(false)
    const n=(x:number)=>x.toFixed(4)
    f.add(box,`uniform sampler2D c;uniform sampler2D d;uniform sampler2D blades;uniform float mixed;uniform float night;uniform float turn;${place}
      vec4 straight(vec4 k){return vec4(k.rgb*k.a,k.a);}
      vec4 lay(vec4 under,vec4 k){return k+under*(1.-k.a);}
      float bar(vec2 v,vec4 s,float e){vec2 o=min(v-s.xy,s.zw-v);return smoothstep(-e,e,o.x)*smoothstep(-e,e,o.y);}
      void main(){
        vec2 p=card(q),m=(p-vec2(${n(tower[0])},0.))/vec2(${n(tower[2])},${n(tower[3])});
        vec4 body=vec4(0.);
        if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){vec2 s=vec2(m.x,1.-m.y);body=mix(straight(texture2D(c,s)),straight(texture2D(d,s)),mixed);}
        // The shadow of the sails on the wall, to the lower right.
        vec2 v=(p-vec2(${n(cx)},${n(cy)}))*vec2(1.,-1.)/${n(metre)},far=v-vec2(.74,-.78);
        float cs=cos(turn),sn=sin(turn),wall=smoothstep(-.03,.03,-1.30-.088*v.x*v.x-v.y)*smoothstep(-.02,.02,.902*(3.03-.094*(v.y+8.87))-abs(v.x));
        if(wall>0.){float light1=1.;for(int i=0;i<4;i++){vec2 o=vec2(far.x*cs+far.y*sn,-far.x*sn+far.y*cs);
          light1*=(1.-.22*bar(o,vec4(.01,-.127,6.49,.117),.03))*(1.-.22*bar(o,vec4(.7,-.33,6.33,-.12),.03))*(1.-.22*bar(o,vec4(.92,.12,6.41,1.01),.03));
          float k=cs;cs=-sn;sn=k;}
          body.rgb=mix(vec3(.19,.14,.13)*body.a,body.rgb,mix(1.,light1,wall));}
        cs=cos(turn);sn=sin(turn);
        vec2 o=vec2(v.x*cs+v.y*sn,-v.x*sn+v.y*cs)*${n(metre/(2*reach))}+.5;
        vec4 sail=o.x>0.&&o.x<1.&&o.y>0.&&o.y<1.?texture2D(blades,o):vec4(0.);
        float g=clamp(dot(p-vec2(${n(view.front-137)},310.),vec2(242.,50.))/61064.,0.,1.);
        vec4 dark=g<.5?mix(vec4(.510,.741,.882,.141),vec4(.098,.204,.322,.467),g*2.):mix(vec4(.098,.204,.322,.467),vec4(.094,.180,.310,.616),g*2.-1.);
        sail.rgb=mix(sail.rgb,dark.rgb,dark.a*night);
        // The hub lies over the sails and does not turn.
        float hub=smoothstep(14.6,13.6,length(p-vec2(${n(cx)},${n(cy-1)})));
        gl_FragColor=lay(body,straight(sail)*(1.-hub));
      }`,u)
    this.snow(true)
    f.add(box,`uniform sampler2D front;uniform sampler2D words;uniform float typed;uniform vec2 cursor;${place}
      void main(){vec4 k=texture2D(front,st);k.rgb*=k.a;vec2 a=inner(q),w=vec2(a.x/253.,1.-(a.y-166.)/24.);
        if(w.y>0.&&w.y<1.&&w.x>0.&&a.x<typed){vec4 o=texture2D(words,w);k=vec4(o.rgb*o.a,o.a)+k*(1.-o.a);}
        vec2 e=min(a-vec2(cursor.x,171.),vec2(cursor.x+1.9,187.3)-a);float on=smoothstep(-.25,.25,e.x)*smoothstep(-.25,.25,e.y)*cursor.y;
        gl_FragColor=vec4(vec3(1.,.820,.463)*on,on)+k*(1.-on);}`,u)
    f.add(box,`uniform sampler2D rim;void main(){gl_FragColor=vec4(texture2D(rim,st).r);}`,u,{blendSrc:ZeroFactor,blendDst:SrcAlphaFactor})
    f.add(box,`uniform sampler2D rim;uniform float signal;
      void main(){float o=texture2D(rim,st).g;vec4 k=vec4(vec3(.063,.086,.118)*o,o);
        vec2 d=q-vec2(467.5,351.);float r=length(d)/(13.+signal*11.);
        if(r<1.){float a=.463*(1.-r);k=vec4(mix(vec3(.643,.937,.451),vec3(.749,1.,.227),r)*a,a)+k*(1.-a);}
        float l=smoothstep(.3,-.3,(length(d/vec2(2.7+signal,2.9+signal))-1.)*2.7);
        gl_FragColor=vec4(vec3(.773,1.,.506)*l,l)+k*(1.-l);}`,u)
  }
  // The flakes of flurry(), as points.
  private snow(near:boolean){
    const list=flakes.filter(g=>g.d>.56===near),g=new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array(list.flatMap(o=>[o.x,o.y,o.r])),3))
    g.setAttribute('more',new BufferAttribute(new Float32Array(list.flatMap(o=>[o.d,o.phase,o.drift])),3))
    this.flat.put(new Points(g,new ShaderMaterial({...over,uniforms:{...this.u,frame:this.flat.frame},
      vertexShader:`attribute vec3 more;uniform vec4 frame;uniform float t;uniform float k;varying vec4 o;varying vec2 size;${place}
        float ease(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
        void main(){
          float e=t-4.5,d=more.x,f=more.y,a=e*(213.+d*193.)+e*(74.-34.*ease(2.36,4.11,e)),y=mod(a+position.y,788.)-44.;
          float gust=31.*sin(t*2.13+f)+24.*cos(e+.005*y),x=mod(position.x-e*more.z+gust*(1.+d),1170.)-85.;
          float r=position.z*(.87+.13*sin(f+t*2.42)),b=ease(y,y+81.,a)*ease(.01,.23,e)*(.62+.36*d)*(.81+.17*sin(3.*t+f));
          vec2 q=(drawn(vec2(x,y))-frame.xy)/frame.zw*2.-1.;
          bool soft=position.z>6.42;
          vec2 real=(soft?vec2(1.58):vec2(.92,1.29))*r*.25*k;size=max(real,vec2(.62));
          o=vec4(b*real.x*real.y/(size.x*size.y),.32+.064*sin(f+2.*t),soft?1.:0.,0.);
          gl_PointSize=2.*max(size.x,size.y)+2.;
          gl_Position=e>0.&&a>=y&&y>-12.?vec4(q.x,-q.y,0.,1.):vec4(3.,3.,0.,1.);
        }`,
      fragmentShader:`varying vec4 o;varying vec2 size;
        void main(){vec2 p=(gl_PointCoord-.5)*(2.*max(size.x,size.y)+2.);float c=cos(o.y),s=sin(o.y);p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);
          float r=length(p/size),a=clamp((1.-r)*min(size.x,size.y)+.5,0.,1.);vec3 ink=vec3(.973,1.,1.);
          if(o.z>.5){a=r<.5?mix(.882,.651,r*2.):mix(.651,0.,min(1.,r*2.-1.));ink=vec3(.95,1.,.96);}
          a*=o.x;if(a<.004)discard;gl_FragColor=vec4(ink*a,a);}`})))
  }
  // `t` is the hands' own time, as the film counts it.
  frame(t:number){
    const key=t.toFixed(4);if(key===this.last)return
    this.last=key
    const {u,maps}=this,n=moments.length-1
    let i=0;while(i<n-1&&moments[i+1]<t)i++
    u.a.value=maps.grounds[i];u.b.value=maps.grounds[i+1];u.c.value=maps.mills[i];u.d.value=maps.mills[i+1]
    u.mixed.value=Math.min(1,Math.max(0,(t-moments[i])/(moments[i+1]-moments[i])))
    u.night.value=night(t);u.turn.value=angle(t);u.t.value=t
    const typed=this.start+typedAt(t)*this.step,send=ease(enter,enter+.24,t)
    u.typed.value=typed;u.cursor.value.set(typed+1.5,(1-send)*(.43+.57*ease(1.56,1.89,t)+(.27-.27*ease(1.56,1.89,t))*Math.cos(t*7)))
    u.signal.value=pulse(t,enter,.114)
    this.flat.draw()
  }
  dispose(){this.flat.dispose();for(const t of new Set(this.own))t.dispose()}
}
