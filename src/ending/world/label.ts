import {CanvasTexture,Group,Mesh,PlaneGeometry,ShaderMaterial,LinearFilter,LinearMipmapLinearFilter,NoColorSpace,InstancedBufferGeometry,InstancedBufferAttribute,DynamicDrawUsage,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {noise} from './glsl.ts'
import {over,typed,typedVertex,typing} from './type.ts'

export const cream=[1,.94,.80] as const,gold=[1,.64,.18] as const
export type Ink=readonly [number,number,number]
export interface LabelOptions{
  // A list is one line each. {…} around words gives them the second colour.
  text:string|readonly string[]
  // The height of a line of type in metres.
  size:number
  // As in the film: '600 Jet' for times and labels, '900 Gotham' for statements.
  font?:string
  color?:Ink,second?:Ink
  align?:'left'|'center'|'right'
  leading?:number
}
export interface Label{
  readonly root:Group
  // How far the type reaches, in metres.
  readonly width:number,readonly height:number
  // 0 to 1: the light comes on from the left, letter by letter.
  set(show:number,bright?:number):void
  dispose():void
}
const split=(s:string)=>s.split(/([{}])/).reduce<{on:boolean,runs:[string,boolean][]}>((r,x)=>{
  if(x==='{')r.on=true;else if(x==='}')r.on=false;else if(x)r.runs.push([x,r.on])
  return r},{on:false,runs:[]}).runs
// Type in the hall is light itself: no plate, no box behind it.
export function label(kit:Kit,o:LabelOptions):Label{
  const t=set(o),map=new CanvasTexture(t.canvas)
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.anisotropy=8
  return lit(kit,o,t,map)
}
// The same in small steps, for prepare(): const l=yield* lettering(kit,{...})
export function* lettering(kit:Kit,o:LabelOptions):Generator<Step,Label>{
  const t=set(o)
  yield 'work'
  return lit(kit,o,t,yield* kit.send(t.canvas,{color:NoColorSpace}))
}
const px=96,pad=26
function set({text,font='600 Jet',align='left',leading=1.24}:LabelOptions){
  const lines=(typeof text==='string'?[text]:text).map(split)
  const c=document.createElement('canvas').getContext('2d')!,face=font.replace(' ',' '+px+'px ')+', Jet, sans-serif'
  c.font=face
  const widths=lines.map(l=>l.reduce((s,[t])=>s+c.measureText(t).width,0)),wide=Math.max(...widths)
  c.canvas.width=Math.ceil(wide+pad*2);c.canvas.height=Math.ceil(px*leading*(lines.length-1)+px*1.24+pad*2)
  c.font=face;c.textBaseline='alphabetic';c.globalCompositeOperation='lighter'
  lines.forEach((l,i)=>{
    let x=pad+(align==='left'?0:align==='center'?(wide-widths[i])/2:wide-widths[i])
    // Red is the first ink, green the second.
    for(const [t,on] of l){c.fillStyle=on?'#0f0':'#f00';c.fillText(t,x,pad+px*.94+i*px*leading);x+=c.measureText(t).width}
  })
  return {canvas:c.canvas,wide,rows:lines.length}
}
function lit(kit:Kit,{size,color=cream,second=gold,align='left',leading=1.24}:LabelOptions,{canvas,wide,rows}:ReturnType<typeof set>,map:Texture):Label{
  const k=size/px,W=canvas.width*k,H=canvas.height*k
  const u={map:{value:map},ink1:{value:[...color]},second:{value:[...second]},show:{value:1},bright:{value:1},now:kit.air.now,...typing(kit)}
  const mesh=new Mesh(new PlaneGeometry(W,H),new ShaderMaterial({uniforms:u,transparent:true,
    vertexShader:`varying vec2 at;${typedVertex}
void main(){at=uv;vec4 v=modelViewMatrix*vec4(position,1.);soften(v);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform sampler2D map;uniform vec3 ink1;uniform vec3 second;uniform float show;uniform float bright;varying vec2 at;${noise}${typed}
      void main(){
        vec4 s=ink(map,at);
        float come=smoothstep(0.,.16,show*1.18-at.x-.02*value(at*vec2(60.,6.))),new1=come*(1.-smoothstep(.16,.42,show*1.18-at.x))*step(show,.999);
        vec2 a=s.rg*come;float all=min(1.,a.x+a.y);
        if(all<.004)discard;
        vec3 c=(ink1*a.x+second*a.y)/max(all,.001)*max(1.,bright)*(1.+1.6*new1);
        // Below 1 it goes away. It never turns dark in front of something lighter.
        gl_FragColor=vec4(c,all*min(1.,bright)*open1());
      }`}))
  // Its place is the left end (or middle, or right end) of the first baseline.
  mesh.position.set(align==='left'?W/2-pad*k:align==='center'?0:-W/2+pad*k,-H/2+(pad+px*.94)*k,0)
  mesh.renderOrder=8
  const root=new Group();root.add(over(mesh))
  return {root,width:wide*k,height:rows*size*leading,
    set(show,bright=1){u.show.value=show;u.bright.value=bright;root.visible=show>.001&&bright>.001},
    dispose(){map.dispose();mesh.geometry.dispose();mesh.material.dispose()}}
}

const glyphs='0123456789:, APMDecmbr+.×Janury'
export interface Clock{readonly root:Group,set(text:string,show?:number):void,dispose():void}
// A running time: change its text in every frame, nothing is painted for it.
export function clock(kit:Kit,{size,font='600 Jet',color=gold,align='left'}:{size:number,font?:string,color?:Ink,align?:'left'|'center'|'right'}):Clock{
  const cell=72,c=document.createElement('canvas').getContext('2d')!
  c.canvas.width=cell*glyphs.length;c.canvas.height=128
  c.font=font.replace(' ',' '+px+'px ')+', Jet, monospace';c.textAlign='center';c.fillStyle='#f00'
  ;[...glyphs].forEach((g,i)=>c.fillText(g,(i+.5)*cell,98))
  const step=c.measureText('0').width/px*size,map=new CanvasTexture(c.canvas)
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.anisotropy=8
  const most=24,g=new InstancedBufferGeometry(),plane=new PlaneGeometry(cell/px*size,128/px*size)
  g.index=plane.index;g.setAttribute('position',plane.getAttribute('position'));g.setAttribute('uv',plane.getAttribute('uv'))
  const which=new InstancedBufferAttribute(new Float32Array(most*2),2);which.setUsage(DynamicDrawUsage);g.setAttribute('which',which);g.instanceCount=0
  const u={map:{value:map},ink1:{value:[...color]},show:{value:1},now:kit.air.now,...typing(kit)}
  const mesh=new Mesh(g,new ShaderMaterial({uniforms:u,transparent:true,
    vertexShader:`attribute vec2 which;varying vec2 at;${typedVertex}
void main(){at=vec2((which.x+uv.x)/${glyphs.length}.,uv.y);vec4 v=modelViewMatrix*vec4(position+vec3(which.y,${((98/128-.5)*128/px*size).toFixed(5)},0.),1.);soften(v);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform sampler2D map;uniform vec3 ink1;uniform float show;varying vec2 at;${typed}
void main(){float a=ink(map,at).r*show;if(a<.004)discard;gl_FragColor=vec4(ink1*1.25,a*open1());}`}))
  mesh.frustumCulled=false;mesh.renderOrder=8
  const root=new Group();root.add(over(mesh))
  let last=''
  return {root,set(text,show=1){
    u.show.value=show;root.visible=show>.001
    if(text===last)return
    last=text
    const n=Math.min(most,text.length),from=align==='left'?.5:align==='center'?.5-n/2:.5-n
    for(let i=0;i<n;i++)which.setXY(i,Math.max(0,glyphs.indexOf(text[i])),(from+i)*step)
    which.needsUpdate=true;g.instanceCount=n
  },dispose(){map.dispose();g.dispose();plane.dispose();mesh.material.dispose()}}
}
