import {Color,DynamicDrawUsage,Float32BufferAttribute,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,ShaderMaterial,type IUniform,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {carry} from './letters.ts'

// Type that runs or changes: the roll of credits, the clock over the eight days.
// Every letter is painted once, at the size it has in the picture, and a row of
// type is a row of small windows on that sheet. Hundreds of names cost no more
// room on the card than one large word, and nothing is painted while it moves.
export interface Style{font:string,size:number,ink:string}
export type Styles=Record<string,Style>
// Places in pixels of the picture, y is the baseline.
export interface Row{text:string,style:string,x:number,y:number,align?:'left'|'center'|'right',alpha?:number}

// Two letters that Gotham lacks are drawn: a small half ring, and a dot under its
// own ê. No font is ever asked for them, or Safari would search the device for one.
const ring='ʾ',nang='ệ'
export const drawn=[ring,nang]
export const stand=(s:string)=>s===ring?'’':s===nang?'ê':s
const face=(font:string,px:number)=>font.replace(' ',' '+px+'px ')+', Jet, sans-serif'
const em=100,known=new Map<string,Float32Array>()
let ruler:CanvasRenderingContext2D|undefined
// Where each letter of a text begins, and at the end how wide it is, for a size
// of 1. The pairs keep their own distance (kerning).
export function measure(font:string,text:string):Float32Array{
  const key=font+'|'+text,have=known.get(key)
  if(have)return have
  ruler??=document.createElement('canvas').getContext('2d')!
  ruler.font=face(font,em)
  const all=[...text],out=new Float32Array(all.length+1);let seen='',wide=0
  all.forEach((c,i)=>{
    const own=ruler!.measureText(stand(c)).width,before=seen?ruler!.measureText(seen).width:0
    seen+=stand(c)
    const next=ruler!.measureText(seen).width
    wide+=next-before;out[i]=wide-own;out[i+1]=wide
  })
  for(let i=0;i<out.length;i++)out[i]/=em
  known.set(key,out)
  return out
}
export const widthOf=(font:string,text:string)=>measure(font,text)[[...text].length]

interface Cell{x:number,y:number,w:number,h:number,pad:number,base:number}
export interface Sheet{readonly map:Texture,readonly wide:number,readonly high:number,readonly styles:Styles,readonly unit:number,cell(style:string,letter:string):Cell|undefined,dispose():void}
// `letters` says which ones each style needs.
export function* sheet(kit:Kit,styles:Styles,letters:Record<string,Iterable<string>>,unit:number,now:boolean):Generator<Step,Sheet>{
  const cells=new Map<string,Cell>(),wide=unit>1.6?2048:1024;let x=0,y=0,line=0
  const jobs:[style:string,letter:string,cell:Cell][]=[]
  for(const [name,{font,size}] of Object.entries(styles)){
    const px=size*unit,pad=Math.ceil(px*.10)+1,h=Math.ceil(px*1.36)+2,base=Math.round(px*1.02)+1
    for(const letter of new Set(letters[name]??[])){
      if(letter===' ')continue
      const w=Math.ceil(widthOf(font,letter)*px)+2*pad
      if(x+w>wide){x=0;y+=line}
      const cell={x,y,w,h,pad,base};cells.set(name+letter,cell);jobs.push([name,letter,cell]);x+=w;line=h
    }
    if(x){x=0;y+=h}
  }
  if(!now)yield 'work'
  const high=Math.max(4,y),c=document.createElement('canvas').getContext('2d')!
  c.canvas.width=wide;c.canvas.height=high;c.fillStyle='#fff';c.textBaseline='alphabetic'
  let k=0
  for(const [name,letter,{x,y,w,h,pad,base}] of jobs){
    const {font,size}=styles[name],px=size*unit
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
    if(letter===ring){
      // A small half ring, open to the left.
      c.lineWidth=px*.075;c.strokeStyle='#fff';c.beginPath();c.arc(x+pad+px*.07,y+base-px*.62,px*.105,-Math.PI/2,Math.PI/2);c.stroke()
    }else{
      c.font=face(font,px);c.fillText(stand(letter),x+pad,y+base)
      if(letter===nang){c.beginPath();c.arc(x+w/2,y+base+px*.16,px*.082,0,7);c.fill()}
    }
    c.restore()
    if(!now&&++k%70===0)yield 'work'
  }
  if(!now)yield 'work'
  const map=yield* carry(kit,c.canvas,false,now)
  return {map,wide,high,styles,unit,cell:(style,letter)=>cells.get(style+letter),dispose(){map.dispose()}}
}

const tints=new Map<string,Color>()
const tint=(ink:string)=>{let c=tints.get(ink);if(!c)tints.set(ink,c=new Color(ink));return c}
export interface Print{
  readonly mesh:Mesh<InstancedBufferGeometry,ShaderMaterial>
  // All rows of this print. May be another set in every picture.
  put(rows:readonly Row[]):void
  // Everything `up` pixels higher, as bright as `show`. Between the first two and
  // the last two of `edges` it comes and goes, counted from the top.
  set(show:number,up?:number,edges?:readonly [number,number,number,number]):void
  dispose():void
}
// Stands on the picture itself, in the layer that the lens leaves alone.
export function print(kit:Kit,on:Sheet,most:number,w:number,h:number,distance=9):Print{
  const g=new InstancedBufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1,1,0],3));g.setIndex([0,2,1,1,2,3])
  const make=(name:string)=>{const a=new InstancedBufferAttribute(new Float32Array(most*4),4);a.setUsage(DynamicDrawUsage);g.setAttribute(name,a);return a}
  const box=make('box'),cut=make('cut'),ink=make('ink')
  g.instanceCount=0
  const u:Record<string,IUniform>={map:{value:on.map},frame:{value:[w,h]},far:{value:distance},reach:kit.air.reach,up:{value:0},show:{value:0},edges:{value:[-1e4,-1e4+1,1e5,1e5+1]}}
  const mesh=new Mesh(g,new ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`uniform vec2 frame;uniform float far;uniform float reach;uniform float up;uniform vec4 edges;
attribute vec4 box;attribute vec4 cut;attribute vec4 ink;varying vec2 at;varying vec4 c;varying float y;
void main(){
  vec2 p=box.xy+position.xy*box.zw;p.y-=up;
  at=mix(cut.xy,cut.zw,position.xy);c=ink;y=p.y;
  vec2 n=vec2(p.x/frame.x*2.-1.,1.-p.y/frame.y*2.);
  gl_Position=projectionMatrix*vec4(n.x*far*reach*frame.x/frame.y,n.y*far*reach,-far,1.);
  float top=box.y-up;if(top>min(edges.w,frame.y)||top+box.w<max(edges.x,0.))gl_Position=vec4(-3.,0.,0.,1.);
}`,
    fragmentShader:`uniform sampler2D map;uniform float show;uniform vec4 edges;varying vec2 at;varying vec4 c;varying float y;
void main(){
  float k=smoothstep(edges.x,edges.y,y)*(1.-smoothstep(edges.z,edges.w,y)),a=texture2D(map,at).a*c.a*show*k*k;
  if(a<.004)discard;gl_FragColor=vec4(c.rgb*.9,a);
}`}))
  mesh.frustumCulled=false;mesh.renderOrder=70;mesh.layers.set(3)
  return {mesh,
    put(rows){
      let n=0
      for(const {text,style,x,y,align='left',alpha=1} of rows){
        const {font,size,ink:color}=on.styles[style],px=size*on.unit,at=measure(font,text),all=[...text],wide=at[all.length]*px,rgb=tint(color)
        const from=x-(align==='center'?wide/2:align==='right'?wide:0)
        all.forEach((letter,i)=>{
          const cell=on.cell(style,letter)
          if(!cell||n>=most)return
          box.setXYZW(n,from+at[i]*px-cell.pad,y-cell.base,cell.w,cell.h)
          cut.setXYZW(n,cell.x/on.wide,1-cell.y/on.high,(cell.x+cell.w)/on.wide,1-(cell.y+cell.h)/on.high)
          ink.setXYZW(n,rgb.r,rgb.g,rgb.b,alpha);n++
        })
      }
      g.instanceCount=n
      for(const a of [box,cut,ink]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
    },
    set(show,up=0,edges){mesh.visible=show>.001;u.show.value=show;u.up.value=up;if(edges)u.edges.value=edges},
    dispose(){g.dispose();mesh.material.dispose()}
  }
}
