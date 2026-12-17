import * as T from 'three'
import { archive, covered, days, formatDate } from '../content/story.ts'
import { image, glow, ready, word, type Frame } from './frame.ts'
import { sat, pop, rand, TAU, mix, smooth, sprint, mod } from './math.ts'
import { group, inst, sin, cos, PI, type Designer } from './set.ts'

const names=days.map(d=>formatDate(d.date,true).toUpperCase())
const masks=[
 ['11111','11111','00011','11111','11000','11111','11111'],
 ['11111','11111','11011','11011','11011','11111','11111'],
 ['11111','11111','00011','11111','11000','11111','11111'],
 ['11111','11111','11000','11111','11011','11111','11111']
]
// Divide every stroke of the four digits into the exact number of days.
// Keep the composition intact when the last two weeks of December arrive.
function layout(){
 const cells:{x:number,y:number}[]=[]
 masks.forEach((digit,n)=>digit.forEach((row,y)=>[...row].forEach((bit,x)=>{
   if(bit==='1')cells.push({x:n*6+x-11,y:3-y})
 })))
 const out:{x:number,y:number,w:number,h:number}[]=[]
 const total=cells.length
 cells.forEach((cell,i)=>{
   const n=Math.floor((i+1)*covered/total)-Math.floor(i*covered/total)
   for(let j=0;j<n;j++)out.push({x:cell.x,y:cell.y-.5+(j+.5)/n,w:.984,h:.97/n})
 })
 return out
}
const reveal=layout()
function rewindIndex(t:number){return Math.round((covered-1)*(1-smooth(.03,2.25,t)))}

export const roll:Designer=set=>{
 const {root}=set
 const sheet=new T.PlaneGeometry(1,1)
 const uv=new Float32Array(covered*2)
 for(let i=0;i<covered;i++){
   uv[i*2]=(i%archive.col)/archive.col
   uv[i*2+1]=1-(1+Math.floor(i/archive.col))/archive.rows
 }
 sheet.setAttribute('tileOffset',new T.InstancedBufferAttribute(uv,2))
 const surface=set.picture('atlas')
 surface.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 tileOffset;\n'+shader.vertexShader.replace('#include <uv_vertex>',
     '#include <uv_vertex>\n vMapUv = tileOffset + (uv * .983 + .0085) / vec2('+archive.col+'.0, '+archive.rows+'.0);')
 }
 const wall=group(root)
 const rack=set.batch(wall,sheet,surface,covered)
 const ink=new T.Color()
 const prints=['first','second'].map((id,i)=>{
   const paper=group(root)
   set.box(paper,7.6,4.76,.075,0xfff3d7,0,0,0,.024)
   set.plane(paper,7.22,3.17,set.picture(id),0,.18,.04)
   set.plane(paper,2.47,.46,set.label('AI NEWS DAILY','#1b2336','#fff3d7',540,103,'Gotham',.7),-2.42,2.065,.042)
   set.plane(paper,1.7,.42,set.label('JAN 0'+(i+1),'white','#cf2d39',360,92,'Ticker',.76),2.73,2.046,.043)
   for(let n=0;n<4;n++)for(let j=0;j<3;j++)set.plane(paper,1.69-rand(n*5+j)*.27,.064,set.flat(n===0&&j===0?0xd5252a:0x49545b),-2.69+n*1.8,-1.62-.19*j,.041)
   return paper
 })
 return f=>{
   const {t,w,h,size:s,mobile,input}=f
   const end=f.index===13
   const align=end?smooth(2.75,5.55,t):0
   const settle=end?smooth(10.2,13.6,t):0
   const initial=!end&&t<4
   const run=end?t:t-6.2
   const active=rewindIndex(t)
   const fw=w/s*8,fh=h/s*8
   const numberScale=Math.min(fw*.84/23,fh*.36/7)
   const columns=mobile?10:17,rows=Math.ceil(covered/columns)
   const gap=Math.max(fw*1.29/columns,fh*2.78/rows)
   for(let i=0;i<2;i++){
      const paper=prints[i]
      paper.visible=!end&&t>(i?4.77:1.73)&&t<(i?7.83:5.4)
      if(!paper.visible)continue
      const a=i===0?smooth(1.75,2.45,t):smooth(4.78,5.43,t)
      const b=i===0?smooth(4.68,5.37,t):smooth(6.35,7.52,t)
      paper.position.set((1-a)*4-b*9,(1-a)*9+b*7+.19*sin(2*t),-.5-3*(1-a)+b*5)
      paper.rotation.set(-.07-input.y*.12+.94*(1-a),-.14+sin(t*1.6)*.16+input.x*.11+b,-.074+i*.161+1.7*(1-a)-b*2.15)
   }
   wall.visible=end||t<2.54||t>6.12
   if(!wall.visible)return
   wall.rotation.set(.07*settle+input.y*.025,-.14*settle+input.x*.045,-.113*settle)
   const bend=sin(t*.52),zoom=12*smooth(.2,1.25,run)
   for(let i=0;i<covered;i++){
     if(initial){
       const d=mod(i-active+6,covered)-6
       if(d>38||d< -3||d+smooth(1.97,2.54,t)*10>40){
          inst(rack,i,0,0,-222,.001);continue
       }
       const z=d-smooth(1.97,2.54,t)*11
       const p=1-smooth(0,26,Math.abs(z))
       ink.setScalar(.17+.83*p);rack.setColorAt(i,ink)
       inst(rack,i,z*.63,-z*.9,-z*1.34-1,8,3.5,1,-.19-z*.015,.027*z,.13+z*.037)
       continue
     }
     const d=mod(i-(end?48*run:Math.max(0,run)**1.51*20),covered)/covered
     const phase=d*TAU*2
     const angle=i*2.39996 + run*.61+sin(phase)*.5
     const r=6.2+3*rand(i+6)+d*3
     let x=r*cos(angle)+d*4*bend,y=r*sin(angle)+d*2*cos(t)
     let z=10.8-d*110-(end?0:12-zoom)
     let rx=.42*sin(i+run),ry=cos(angle)*-.64,rz=angle+PI/2
     const a=smooth(.16*rand(i),.88+.12*rand(i+5),align)
     const b=smooth(.18*rand(i+8),.82+.18*rand(i),settle)
     const tile=reveal[i],size=4.32+rand(i)*1.8
     const col=i%columns,row=Math.floor(i/columns)
     x=mix(mix(x,tile.x*numberScale,a),(col-(columns-1)/2)*gap,b)
     y=mix(mix(y,tile.y*numberScale,a),((rows-1)/2-row)*gap*.4375,b)
     z=mix(mix(z,0,a),-.22*sin(col*.5),b)
     rx*=1-a;ry*=1-a;rz=(rz%TAU)*(1-a)
     const width=mix(mix(size,tile.w*numberScale,a),gap*.969,b)
     const height=mix(mix(size*.4375,tile.h*numberScale,a),gap*.418,b)
     inst(rack,i,x,y,z,width,height,1,rx,ry,rz)
     const k=mix(mix(.09+.91*(1-smooth(.21,1,d)),1.82+.4*sin(i+run),a),.51,b)
     ink.setRGB(k,k*(1-.115*a*(1-b)),k*(1-.4*a*(1-b)));rack.setColorAt(i,ink)
   }
   rack.instanceMatrix.needsUpdate=true
   if(rack.instanceColor)rack.instanceColor.needsUpdate=true
 }
}

export function daily(f:Frame,i:number,x:number,y:number,width:number,height:number){
 const im=image('atlas')
 if(!ready(im))return
 const sw=im.naturalWidth/archive.col,sh=im.naturalHeight/archive.rows
 f.ctx.drawImage(im,sw*(i%archive.col),sh*Math.floor(i/archive.col),sw,sh,x,y,width,height)
}
export function timelineFx(f:Frame,three:boolean){
 const {ctx:c,mobile,index,w,h,size:s,t,cx,cy}=f
 const end=index===13
 if(!three){
   if(end){
     const cols=mobile?10:17,rows=Math.ceil(covered/cols)
     const a=Math.max(w/cols,h/rows*2.29)
     for(let i=0;i<covered;i++){
       if(t<4&&i>smooth(0,4,t)*covered)break
       const x=w*.5+(i%cols-cols*.5)*a,y=h*.5+(Math.floor(i/cols)-rows*.5)*a*.44
       daily(f,i,x,y,a*.96,a*.424)
     }
   }else{
     const id=t<2?rewindIndex(t):t<4.8?0:t<6.6?1:Math.min(covered-1,Math.floor(2+(t-6.6)*56))
     daily(f,id,cx-s*.45,cy-s*.195,s*.90,s*.39)
   }
 }
 if(!end&&t<2.48){
   c.save();c.translate(cx,cy+s*.237)
   c.globalAlpha=1-smooth(2.1,2.48,t)
   c.fillStyle='#e63946';c.rotate(-.066);c.fillRect(-s*.249,-s*.071,s*.498,.142*s)
   word(c,'◀◀  '+names[rewindIndex(t)],0,.027*s,.07*s,'#ffffff','Ticker')
   c.restore()
 }
 const streak=end?1-smooth(2,4.5,t):smooth(6.4,10,t)
 if(streak>0){
   c.save();c.translate(cx,cy);c.globalCompositeOperation='lighter'
   for(let i=0;i<154;i++){
      const p=mod(t*.72+rand(i+5),1)
      const a=TAU*rand(i)
      const r=s*(.07+p*p*1.45)
      c.globalAlpha=(1-p)*p*streak*2
      c.strokeStyle=i%4===1?'#ffbc56':'#66dcff';c.lineWidth=.5+p*2.3
      c.beginPath();c.moveTo(cos(a)*r,sin(a)*r);c.lineTo(cos(a)*r*(1+.36*p),sin(a)*r*(1+.36*p));c.stroke()
   }
   c.globalAlpha=streak*.6;glow(c,0,0,s*.43,'#61d4ff')
   c.restore()
 }
 if(end&&t>4.6&&t<11.3){
   c.save();c.globalAlpha=smooth(4.6,5.5,t)*(1-smooth(10.25,11.3,t))
   const size=Math.min(w*.84/23,h*.36/7)
   word(c,covered+' DAYS   /   '+covered+' COVERS',w*.5,cy-size*4.96,Math.max(12,Math.min(.52*size,h*.042)),'#ffdf71','Ticker')
   c.restore()
 }
}
