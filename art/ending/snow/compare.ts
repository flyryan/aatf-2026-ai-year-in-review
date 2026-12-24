import {NoColorSpace,Vector2,WebGLRenderer} from 'three'
import type {Kit} from '../../../src/ending/station.ts'
import {send} from '../../../src/ending/world/send.ts'
import {Live} from '../../../src/ending/snow/live.ts'
import {Sheets,shot} from '../../../src/ending/snow/layers.ts'
import {Space,wide} from '../../../src/ending/snow/space.ts'
import {winter,prepareWinter,type WinterArt} from '../../../src/may/winter.ts'
import {bootFrame} from '../../../src/may/boot.ts'

// One second of the shot twice: drawn by the film, and put together by the station.
const picture=async(path:string)=>{const i=new Image();i.src='/'+path;await i.decode();return i}
async function run<T>(work:Generator<unknown,T>){let s=work.next();while(!s.done){if(s.value==='wait')await new Promise(go=>setTimeout(go,1));s=work.next()}return s.value}
const renderer=new WebGLRenderer({preserveDrawingBuffer:true}),kit={renderer,air:{size:{value:new Vector2(2752,2064)}},picture,send:(i:HTMLCanvasElement,o:object)=>send(renderer,i,o),
  *texture(path:string,o:object){let i:HTMLImageElement|undefined;picture(path).then(x=>{i=x});while(!i)yield 'wait';return yield* send(renderer,i,o)}} as unknown as Kit
const art={} as WinterArt
for(const [n,p] of [['typing-room','may/typing-room.webp'],['empty-keys','may/empty-keys.webp'],['coast','january/coast.webp'],['plaster','january/plaster.webp'],['meadow','january/meadow.webp']] as const)art[n]=await picture(p)
prepareWinter(art)
const raw={color:NoColorSpace},get=(n:string)=>run(kit.texture('ending/snow/'+n+'.webp',raw))
const live=await run(Live.make(kit,art)),[plate,monitor,keys,sit,gold]=[await get('plate'),await get('monitor'),await get('keys'),await get('sit'),await get('gold')]
const tall=1800,sheets=new Sheets({...kit,lights:{uniforms:{}},air:{}} as never,new Space(wide),shot({plate,monitor,keys,sit,gold,live},false),tall)
export function both(t:number,w=1600,h=900){
  const a=document.createElement('canvas');a.width=w;a.height=h;winter(a.getContext('2d')!,w,h,t,false,art)
  live.frame(t,1,true);sheets.set({t:40,fur:2000,from:300,pencil:1,closed:1,show:true});sheets.flatten()
  const m=sheets.map,px=new Uint8ClampedArray(m.width*m.height*4),c=document.createElement('canvas'),d=c.getContext('2d')!
  renderer.readRenderTargetPixels(m,0,0,m.width,m.height,px);c.width=m.width;c.height=m.height
  for(let i=3;i<px.length;i+=4)px[i]=255
  d.putImageData(new ImageData(px,m.width,m.height),0,0)
  const b=document.createElement('canvas');b.width=w;b.height=h;const e=b.getContext('2d')!,{k,left,top}=bootFrame(w,h,t)
  e.scale(k,k);e.translate(-left,-top);e.translate(0,wide.top*2+wide.h);e.scale(1,-1);e.imageSmoothingQuality='high'
  e.drawImage(c,wide.left,wide.top,wide.w,wide.h)
  return [a,b].map(x=>x.toDataURL('image/png').split(',')[1])
}
