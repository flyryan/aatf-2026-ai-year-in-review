import {CanvasTexture,DataTexture,DoubleSide,Group,LinearFilter,LinearMipmapLinearFilter,Mesh,NoColorSpace,PlaneGeometry,RGBAFormat,RepeatWrapping,SRGBColorSpace,ShaderMaterial,Vector3,Vector4,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import type {Paints} from '../../overture/paint.ts'
import {sheet} from '../../overture/paint.ts'
import {Page,dot,dotSize,dots,prepareDots,size} from '../landing/page.ts'
import {arrow,fibres,wordBox} from '../landing/relief.ts'
import {rest} from '../landing/slice.ts'
import {noise} from '../world/glsl.ts'
import {fields,looks} from './fields.ts'
import {windows} from './burst.ts'
import {cues,ease} from './cues.ts'
import type {Sheet} from './shown.ts'

// What the nine get of light: with it their paper is as light as on the sheet of 11:43 AM.
const sheetLight=[.72,.69,.605] as const
// The study's pictures (art/ending/lamp/light.py): so many, from the height of the firework up to the
// lamp's, in even steps of the cotangent, because that is what the light on a dent goes by.
const steps=(phone:boolean)=>({count:18,low:1/Math.tan(12*Math.PI/180),high:1/Math.tan((phone?61:60)*Math.PI/180)})

// Nine pages on the dark floor. Every light that reaches one finds the slopes of the word by itself,
// from where it stands: the closing's own rule (landing/relief.ts), a direction and how low it comes.
export const middle:readonly[number,number,number]=[4.4,.02,0]
// Each of the nine is a piece cut out of that page: the word, and above it the feet of the print.
export const layout=(phone:boolean)=>phone?{w:1.02,gap:.045,cut:[17,281,404,556]}:{w:1.75,gap:.055,cut:[36,203,604,424]}
type Grid={x:number,z:number,w:number,pw:number,ph:number,pitch:number}
export function* pages(kit:Kit,phone:boolean):Generator<Step,{root:Group,u:Record<string,{value:unknown}>,muches:{value:number}[],place(i:number):Vector3,grid:Grid,grow(k:number):void,sweep(t:number):void,study(s:Sheet|undefined,angle:number,much:number):void,w:number,h:number,dispose():void}>{
  const [W,H]=size(phone),{w,gap,cut}=layout(phone),k=w/W,h=H*k,root=new Group()
  const stock=yield* loaded(kit,'overture/stock.webp'),crest=yield* loaded(kit,'brand/aatf.webp'),desk=yield* loaded(kit,'ending/landing/desk.webp')
  yield* prepareDots(phone)
  const page=new Page({stock,crest,desk} as unknown as Paints),{sheet:book}=yield* page.bind(phone),c=sheet(book.width,book.height)
  c.drawImage(book,0,0);c.scale(3,3);c.translate(12,12)
  for(const [i,[x,y]] of dots(phone).entries())dot(c,x,y,dotSize(phone),i,1)
  yield 'work'
  const map=new CanvasTexture(c.canvas);map.colorSpace=SRGBColorSpace;map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.anisotropy=16
  const list=yield* fields(phone),tex:Texture[]=[map]
  const data=(d:ImageData,repeat=false)=>{const t=new DataTexture(new Uint8Array(d.data.buffer),d.width,d.height,RGBAFormat);t.colorSpace=NoColorSpace;t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=16;if(repeat)t.wrapS=t.wrapT=RepeatWrapping;t.needsUpdate=true;tex.push(t);return t}
  const grain=data(yield* fibres(),true),box=wordBox(phone),one=arrow([1,0,1],phone)[0]
  const u={map:{value:map},grain:{value:grain},box:{value:[box.x,box.y,box.w,box.h]},page:{value:[W,H]},one:{value:one},
    sparkAt:{value:new Vector3(0,-9,0)},sparkInk:{value:new Vector3()},reach:{value:1},burstTo:{value:new Vector3(1,0,0)},burstInk:{value:new Vector3()},night:{value:0},alone:{value:0},rest:{value:1},
    nineTo:{value:new Vector3(.9847,Math.tan(12*Math.PI/180),.1743)},nineInk:{value:new Vector3(...sheetLight)},fronts:{value:new Vector3(9,9,9)},light:{value:null as Texture|null},lightGrid:{value:new Vector4(1,1,1,1)},lightAt:{value:new Vector4()},strong:{value:phone?2.5:2.2}}
  const X=book.width/3*k,Y=book.height/3*k,g=new PlaneGeometry(1,1),pw=(cut[2]-cut[0])*k,ph=(cut[3]-cut[1])*k,place=(i:number)=>new Vector3(middle[0]+(i%3-1)*(pw+gap),middle[1],middle[2]+(Math.floor(i/3)-1)*(ph+gap))
  const grid:Grid={x:middle[0]+((cut[0]+cut[2])/2-W/2)*k,z:middle[2]+((cut[1]+cut[3])/2-H/2)*k,w:3*pw+2*gap,pw,ph,pitch:ph+gap},whole=[-12,-12,X/k-12,Y/k-12],open=new Vector4(...cut as [number,number,number,number]),mats:ShaderMaterial[]=[],muches=looks.map(o=>({value:o.much??1}))
  for(const [i,o] of looks.entries()){
    const m=new ShaderMaterial({uniforms:{...u,word:{value:data(i===4?list[i]:phone?yield* half(yield* half(list[i])):yield* half(list[i]))},rub:{value:o.rub??0},mine:{value:i===4?1:0},much:muches[i],cut:{value:i===4?open:new Vector4(...cut as [number,number,number,number])},row:{value:Math.floor(i/3)}},transparent:true,side:DoubleSide,
      vertexShader:`varying vec2 p;varying vec3 w;uniform vec4 cut;void main(){p=mix(cut.xy,cut.zw,vec2(uv.x,1.-uv.y));vec4 q=modelMatrix*vec4((p-vec2(${(W/2).toFixed(1)},${(H/2).toFixed(1)}))*vec2(1.,-1.)*${k.toFixed(8)},0.,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader:/* glsl */`uniform sampler2D map,grain,word;uniform vec4 box;uniform vec2 page;uniform vec4 cut,lightGrid,lightAt;uniform sampler2D light;uniform vec3 nineTo,nineInk,fronts;uniform float row,strong;uniform vec3 sparkAt,sparkInk,burstTo,burstInk;uniform float mine,rest;uniform float one,reach,night,rub,much,alone;varying vec2 p;varying vec3 w;${noise}${windows}
vec3 deep(vec2 q){vec2 st=(q-box.xy)/box.zw,e=smoothstep(vec2(0.),vec2(.02),st)*smoothstep(vec2(0.),vec2(.02),1.-st);vec3 s=texture2D(word,clamp(st,0.,1.)).xyz;return vec3((s.xy*255.-128.)/127.*mix(much,1.,alone),s.z)*e.x*e.y;}
float side(float x){return max(0.,1.+(x>0.?x*mix(.36,1.,alone):x));}
// One of the pictures from Blender: three of them lie in each part of the sheet, one in each colour.
float lit(vec2 q,float i){float n=floor(i/3.+.01),c=i-n*3.;vec2 e=.75/lightGrid.zw;q=clamp(q,e,1.-e);vec2 at=(vec2(mod(n,lightGrid.x),floor(n/lightGrid.x+.001))+q)/lightGrid.xy;vec3 v=texture2D(light,vec2(at.x,1.-at.y)).rgb;return 1.+((c<.5?v.r:c<1.5?v.g:v.b)*255.-128.)*.8/255.;}
void main(){
  vec4 t=texture2D(map,vec2((p.x+12.)/${(book.width/3).toFixed(4)},1.-(p.y+12.)/${(book.height/3).toFixed(4)}));
  if(t.a<.01)discard;
  vec3 d=deep(p),g=texture2D(grain,p/104.).xyz,f=texture2D(grain,p.yx/61.+.37).xyz;
  vec2 tooth=((g.xy-.5)*.60+(f.yx-.5)*.34)*.22;
  vec2 all=d.xy+tooth;
  vec3 paint=t.rgb/max(t.a,.001);
  if(rub>0.){
    vec2 at=(p-box.xy)/box.zw,e=vec2(.94,-.34),x=vec2(dot(p,e),dot(p,vec2(.34,.94)));
    float n1=texture2D(grain,x/vec2(410.,77.)).z-.5,n2=texture2D(grain,x/vec2(190.,31.)+.4).z-.5;
    float rim=smoothstep(.0,.10,at.x+n1*.30)*smoothstep(.0,.07,1.03-at.x+n2*.24)*smoothstep(.0,.16,at.y-.10+n1*.55)*smoothstep(.0,.09,.875-at.y+n2*.22);
    float line=.5+.5*cos(6.2832*(x.y/6.4+n1*2.1+.4*sin(x.x*.011+1.7))),t1=(texture2D(grain,p/33.).z-.47)*2.6+.5,t2=(texture2D(grain,p.yx/19.+.3).z-.47)*2.2+.5;
    float press=(.36+.13*line+.75*n2+.35*n1)*rim*(1.-.97*smoothstep(.08,.34,d.z*1.3)),cov=smoothstep(1.0-press,1.5-press,.5*t1+.5*t2+.26)*.85+press*.10;
    paint*=mix(vec3(1.),vec3(.61,.030,.022),clamp(cov*rub,0.,.92));
  }
  // Night: the sky through the windows, from the side they stand on.
  vec3 sum=vec3(.0105,.019,.040)*night*(1.+max(-.9,dot(all,normalize(vec2(.94,.34))*one*1.65)));
  // The one light, wherever it is.
  vec3 to=sparkAt-w;float flat1=max(length(to.xz),.0001),low=min(flat1/max(to.y,.02),5.6),r2=dot(to,to);
  float fall=1./(1.+r2/(reach*reach));
  sum+=sparkInk*fall*fall*(.32+.68*to.y/sqrt(r2))*side(dot(all,to.xz/flat1)*one*low);
  // The firework, far outside: the same direction for every page.
  float far1=length(burstTo.xz);
  float wall=(13.2-w.x)/burstTo.x;
  sum+=burstInk*(.16+.84*win((w+burstTo*wall).zy,1.3,0.))*side(dot(all,burstTo.xz/far1)*one*min(far1/burstTo.y,5.));
  // The nine: his lamp's light, low from the right, row by row from there to the left.
  float front=row<.5?fronts.x:row<1.5?fronts.y:fronts.z;
  sum+=nineInk*(1.-alone)*smoothstep(front,front+.7,w.x)*side(dot(all,normalize(nineTo.xz))*one*strong*length(nineTo.xz)/nineTo.y);
  if(lightAt.w>0.){vec2 q=(p+12.)/vec2(${(book.width/3).toFixed(4)},${(book.height/3).toFixed(4)});sum=mix(sum,sparkInk*fall*fall*(.32+.68*to.y/sqrt(r2))*mix(lit(q,lightAt.x),lit(q,lightAt.x+1.),lightAt.y)+vec3(.0105,.019,.040)*night,lightAt.w);}
  // A cut edge has a thickness: the side towards the light catches it.
  vec2 in0=p-cut.xy,in1=cut.zw-p,wide1=fwidth(p);float whole=step(cut.x,-11.),rim=min(min(in0.x/wide1.x,in1.x/wide1.x),min(in0.y/wide1.y,in1.y/wide1.y));
  sum*=1.+(1.-whole)*(.10*(1.-smoothstep(0.,1.6,in1.x))-.45*(1.-smoothstep(0.,1.6,in0.x))-.22*(1.-smoothstep(0.,1.3,in0.y)));
  float there=mix(rest,1.,mine)*mix(clamp(rim,0.,1.),1.,whole);if(there<.01)discard;
  gl_FragColor=vec4(paint*sum,t.a*there);
}`})
    const mesh=new Mesh(g,m);mesh.rotation.x=-Math.PI/2;const at=place(i);
    mesh.frustumCulled=false;mesh.position.set(at.x,at.y+(i===4?.002:0),at.z);mesh.layers.set(1);mesh.renderOrder=i===4?-19:-20;root.add(mesh);mats.push(m)
    yield 'work'
  }
  const angles=steps(phone)
  return {root,u,muches,place,grid,
    grow(k){open.fromArray(cut.map((v,i)=>v+(whole[i]-v)*k));if(k===1)open.fromArray(whole)},
    sweep(t){const a=grid.x+grid.w/2,b=grid.x-grid.w/2-.75;u.fronts.value.fromArray(cues.rows.map(s=>a+(b-a)*ease(s,s+cues.row,t)))},
    study(s,angle,much){
      if(!s||much<=0){u.lightAt.value.w=0;u.light.value=null;return}
      const c=1/Math.tan(angle),n=angles.count-1,x=Math.max(0,Math.min(n-1e-4,(angles.low-c)/(angles.low-angles.high)*n)),i=Math.floor(x)
      u.light.value=s.art;u.lightGrid.value.copy(s.grid);u.lightAt.value.set(i,x-i,0,much)
    },w,h,dispose(){g.dispose();for(const m of mats)m.dispose();for(const t of tex)t.dispose()}}
}
// Only the chosen one is ever seen from near. The others are small on the screen, on a phone
// most of all, and need far less room on the graphics card.
function* half(d:ImageData):Generator<Step,ImageData>{
  const w=d.width>>1,h=d.height>>1,out=new ImageData(w,h),a=d.data,b=out.data,row=d.width*4
  for(let y=0;y<h;y++){if((y&7)===0)yield* rest();for(let x=0;x<w;x++)for(let c=0;c<4;c++){const i=y*2*row+x*8+c;b[(y*w+x)*4+c]=(a[i]+a[i+4]+a[i+row]+a[i+row+4])/4}}
  return out
}
function* loaded(kit:Kit,path:string):Generator<Step,HTMLImageElement>{
  let im:HTMLImageElement|undefined;kit.picture(path).then(i=>im=i);while(!im)yield 'wait';return im
}
