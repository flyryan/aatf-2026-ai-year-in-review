import * as T from 'three'
import {$,$$,icon,esc,pad,thumb} from './ui.ts'
import {archive,days,covered,formatDate,reportURL,months,lastDate} from './content/story.ts'
import {TAU,rand,mix,sat,smooth} from './stage/math.ts'
import {image,ready} from './stage/frame.ts'

type Cell={yaw:number,pitch:number,dx:number,dy:number}
const {PI,sin,cos,asin,min,max,abs}=Math
const rows=25,across=5,down=3
function layout(){
 // Set the number of panels on each ring proportional to its circumference.
 // Accumulate rounding errors between rings so each edition uses every day.
 const cells:Cell[]=[]
 let prev=0
 for(let i=0;i<rows;i++){
    const edge=(i+1)*PI/rows
    const next=Math.round(covered*(1-cos(edge))*.5)
    const len=next-prev
    for(let j=0;j<len;j++){
      cells.push({yaw:TAU*(j+.5)/len,pitch:PI/2-(i+.5)*PI/rows,dx:TAU/len,dy:PI/rows})
    }
    prev=next
 }
 return cells
}
const cells=layout()
function skin(){
 const geo=new T.BufferGeometry()
 const xyz=[],uv=[],bounds=[],identity=[],indices=[]
 for(const [i,{yaw,pitch,dx,dy}] of cells.entries()){
   const offset=xyz.length/3
   for(let j=0;j<=down;j++){
     const b=j/down,a=pitch+(.5-b)*dy
     for(let k=0;k<=across;k++){
       const u=k/across,t=yaw+(u-.5)*dx
       xyz.push(sin(t)*cos(a),sin(a),cos(t)*cos(a))
       uv.push((i%archive.col+.009+.982*u)/archive.col,1-(Math.floor(i/archive.col)+.018+.964*b)/archive.rows)
       bounds.push(u,b)
       identity.push(i)
       if(k!==across&&j!==down){
          const n=offset+j*(across+1)+k
          indices.push(n,n+across+1,n+1,n+1,n+across+1,n+across+2)
       }
     }
   }
 }
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('bounds',new T.Float32BufferAttribute(bounds,2))
 geo.setAttribute('identity',new T.Float32BufferAttribute(identity,1))
 return geo
}
const sphereRadius=1
const monthDays=months.slice(1,13).map((_,i)=>days.findIndex(d=>d.date.slice(5,7)===pad(i+1)))
const daySrc=(date:string)=>(window as Window & {plates?:Record<string,string>}).plates?.[date]||'./days/'+date+'.webp'
const arc=(v:number)=>Math.atan2(sin(v),cos(v))
const size=(v:number)=>min(covered-1,max(0,v))

class Orbit {
 private renderer:T.WebGLRenderer
 private scene=new T.Scene()
 private eye=new T.PerspectiveCamera(42,1,.1,15)
 private surface:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private ray=new T.Raycaster()
 private yaw=0
 private pitch=0
 private started=false
 private drag?:{x:number,y:number,a:number,b:number}
 private target=0
 private tick=0
 private last=0
 private px=new T.Vector2()
 private cache=0
 private hidden=false
 constructor(private canvas:HTMLCanvasElement,private onDay:(i:number)=>void, private animate:()=>boolean){
   const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true})
   if(!ctx)throw new Error('WebGL unavailable')
   this.renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true})
   this.eye.position.set(0,0,3.39)
   const tex=new T.Texture(image('atlas'))
   tex.colorSpace=T.SRGBColorSpace
   tex.anisotropy=min(4,this.renderer.capabilities.getMaxAnisotropy())
   const mat=new T.ShaderMaterial({
     uniforms:{tiles:{value:tex},selected:{value:0},pointed:{value:-1}},
     vertexShader:`
      attribute vec2 bounds;
      attribute float identity;
      varying vec2 uv1_,local;
      varying float tone,chosen,focus;
      uniform float selected,pointed;
      void main(){
        chosen=1.-step(.1,abs(identity-selected));
        focus=1.-step(.1,abs(identity-pointed));
        vec3 normal_=normalize(normalMatrix*position);
        vec4 centered=modelViewMatrix*vec4(position,1.);
        tone=max(0.,dot(normal_,-normalize(centered.xyz)));
        uv1_=uv;local=bounds;
        gl_Position=projectionMatrix*centered;
      }
     `,
     fragmentShader:`
      uniform sampler2D tiles;
      varying vec2 uv1_,local;
      varying float tone,chosen,focus;
      void main(){
         vec3 tex=texture2D(tiles,uv1_).rgb;
         vec2 d=min(local,1.-local)*vec2(2.2,1.);
         float side=min(d.x,d.y);
         float lit=clamp(.15+pow(tone,2.)*.65+.65*chosen+.59*focus,0.,1.14);
         vec3 color=tex*lit;
         color=mix(vec3(.009,.018,.053),color,smoothstep(.008,.03,side));
         color+=vec3(.07,.41,.89)*pow(1.-tone,3.);
         vec3 highlight=chosen>.5?vec3(1.,.69,.062):vec3(1.);
         color=mix(color,highlight,max(chosen,focus)*(1.-smoothstep(.061,.095,side)));
         gl_FragColor=vec4(color,1.);
         #include <colorspace_fragment>
      }
     `
   })
   this.surface=new T.Mesh(skin(),mat)
   this.scene.add(this.surface)
   const loaded=()=>{tex.needsUpdate=true;this.draw()}
   if(ready(image('atlas')))loaded()
   else image('atlas').addEventListener('load',loaded,{once:true})
   const onMove=(e:PointerEvent)=>{
     if(this.drag){
        const speed=2.57/canvas.clientWidth
        this.yaw=this.drag.a+(e.clientX-this.drag.x)*speed
        this.pitch=max(-1.53,min(1.53,this.drag.b+(e.clientY-this.drag.y)*speed))
        this.draw()
        const nearest=this.pick()
        if(nearest>=0&&nearest!==this.target)this.onDay(nearest)
     }else{
        const pointer=this.pick(e)
        if(this.surface.material.uniforms.pointed.value!==pointer){
           this.surface.material.uniforms.pointed.value=pointer
           this.draw()
        }
     }
   }
   canvas.onpointerdown=e=>{
      if(e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      this.drag={x:e.clientX,y:e.clientY,a:this.yaw,b:this.pitch}
      this.surface.material.uniforms.pointed.value=-1
   }
   canvas.onpointermove=onMove
   canvas.onpointerleave=()=>{this.surface.material.uniforms.pointed.value=-1;this.draw()}
   canvas.onlostpointercapture=()=>{this.drag=undefined;this.draw()}
   canvas.onpointerup=e=>{
     if(!this.drag)return
     const click=Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)<6
     this.drag=undefined
     const day=this.pick(click?e:undefined)
     if(day>=0)this.onDay(day)
     this.draw()
   }
   new ResizeObserver(()=>{if(canvas.isConnected)this.draw()}).observe(canvas)
 }
 private pick(e?:PointerEvent){
   const r=this.canvas.getBoundingClientRect()
   if(e)this.px.set(2*(e.clientX-r.x)/r.width-1,1-2*(e.clientY-r.y)/r.height)
   else this.px.set(0,0)
   this.ray.setFromCamera(this.px,this.eye)
   const face=this.ray.intersectObject(this.surface,false)[0]?.faceIndex
   return face==null?-1:Math.floor(face/(across*down*2))
 }
 focus(i:number){
   this.hidden=false;this.target=i
   this.surface.material.uniforms.selected.value=i
   if(!this.started){
     this.yaw=-cells[i].yaw+1.09;this.pitch=.23;this.started=true
   }
   this.draw()
 }
 stop(){this.hidden=true;this.drag=undefined;cancelAnimationFrame(this.tick);this.tick=0}
 private draw(){
   if(this.tick||this.hidden)return
   this.tick=requestAnimationFrame(now=>{
     this.tick=0
     if(this.hidden||!this.canvas.clientWidth)return
     const dt=min(60,now-this.last||16);this.last=now
     if(!this.drag){
       const d=arc(-cells[this.target].yaw-this.yaw),p=cells[this.target].pitch-this.pitch
       const a=this.animate()?1-Math.exp(-dt/123):1
       this.yaw+=d*a;this.pitch+=p*a
       if(a<1&&(abs(d)>.001||abs(p)>.001))this.draw()
     }
     this.surface.rotation.set(this.pitch,this.yaw,0,'XYZ')
     const d=Math.round(this.canvas.clientWidth*min(2,devicePixelRatio))
     if(d!==this.cache){this.renderer.setSize(d,d,false);this.cache=d}
     this.renderer.render(this.scene,this.eye)
   })
 }
}

export class Gallery {
 el=document.createElement('dialog')
 orb?:Orbit
 selected=-1
 private motion=true
 private timer=0
 constructor(private search:()=>void,private onClose:()=>void){
  const d=this.el
  d.id='gallery';d.setAttribute('aria-labelledby','allDays')
  d.innerHTML=`<div class="orbHead">
    <div><img alt="AATF"><h2 id="allDays">Daily archive</h2></div>
    <div><button id="searchList">${icon('search')} Search<span> all days</span></button>
    <button id="exitGlobe" aria-label="Close archive" autofocus>${icon('close')}</button></div>
   </div>
   <div class="orbitBody">
     <div id="ball">
       <canvas id="globe" aria-hidden="true"></canvas>
       <p>Drag to spin <span>·</span> Pick a cover</p>
     </div>
     <article class="selection">
       <p class="edition" id="issueNo"></p>
       <h3 aria-live="polite" aria-atomic="true" id="picked"></h3>
       <a class="mainIssue" id="issueImage" rel="noopener noreferrer" target="_blank"><img alt="" id="issueHero"></a>
       <p id="leadTopic"></p>
       <a class="openIssue" id="dailyLink" target="_blank" rel="noopener noreferrer">Open the briefing ${icon('out')}</a>
     </article>
   </div>
   <div class="monthNav">
    <button id="yesterday" aria-label="Previous day">${icon('arrow')}</button>
    <div class="yearRail">
      <div id="monthNames">${months.slice(1,13).map((name,i)=>'<button aria-label="'+name+'" data-month="'+i+'">'+name.slice(0,3)+'</button>').join('')}</div>
      <input type="range" id="day" aria-label="Day of the year" min="1" max="${covered}" value="1">
    </div>
    <button id="tomorrow" aria-label="Next day">${icon('arrow')}</button>
   </div>`
  // Use the same badge in the offline bundle, where it is a data URL.
  $<HTMLImageElement>('.orbHead img',d).src=$<HTMLImageElement>('header .mark').src
  document.body.append(d)
  $('#searchList').onclick=()=>{this.close();this.search()}
  $('#exitGlobe').onclick=()=>this.close()
  d.oncancel=e=>{e.preventDefault();this.close()}
  $('#tomorrow').onclick=()=>this.change(this.selected+1)
  $('#yesterday').onclick=()=>this.change(this.selected-1)
  $$('#monthNames button').forEach((b,i)=>b.onclick=()=>this.change(monthDays[i]))
  d.onkeydown=e=>{
    if(e.target===$('#day')||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='ArrowLeft')this.change(this.selected-1)
    else if(e.key==='ArrowRight')this.change(this.selected+1)
    else if(e.key==='Home')this.change(0)
    else if(e.key==='End')this.change(covered-1)
    else return
    e.preventDefault();e.stopPropagation()
  }
  const slider=$<HTMLInputElement>('#day')
  slider.oninput=()=>this.change(slider.valueAsNumber-1)
 }
 open(motion:boolean,day=0){
   this.motion=motion
   this.el.showModal()
   if(!this.orb)try{
     this.orb=new Orbit($<HTMLCanvasElement>('#globe'),i=>this.change(i),()=>this.motion)
   }catch{
     this.close();this.search();return
   }
   this.change(this.selected<0?day:this.selected)
 }
 private change(index:number){
    const i=size(index)
    this.selected=i
    const d=days[i]
    const slider=$<HTMLInputElement>('#day')
    const date=formatDate(d.date)
    const issue=$<HTMLAnchorElement>('#issueImage')
    const hero=$<HTMLImageElement>('#issueHero')
    $('#picked').textContent=date
    $('#issueNo').textContent='DAY '+String(i+1).padStart(3,'0')+' / '+covered+'    ·    2026'
    $('#leadTopic').textContent=d.topics[0]
    const link=reportURL(d.report)
    $<HTMLAnchorElement>('#dailyLink').href=link
    issue.href=link
    issue.setAttribute('aria-label','Open the AI News Daily cover story for '+date)
    issue.style.cssText=thumb(i,archive.col,archive.rows)
    hero.hidden=true
    window.clearTimeout(this.timer)
    this.timer=window.setTimeout(()=>{
       hero.onload=()=>{if(this.selected===i)hero.hidden=false}
       hero.src=daySrc(d.date)
       if(hero.complete&&hero.naturalWidth)hero.hidden=false
    },86)
    slider.value=String(i+1)
    slider.setAttribute('aria-valuetext',date)
    slider.style.setProperty('--progress',(i/(covered-1)*100)+'%')
    $<HTMLButtonElement>('#tomorrow').disabled=i===covered-1
    $<HTMLButtonElement>('#yesterday').disabled=i===0
    $$('#monthNames button').forEach((btn,k)=>{
      const chosen=Number(d.date.slice(5,7))===k+1
      btn.setAttribute('aria-pressed',String(chosen))
    })
    this.orb?.focus(i)
 }
 close(){
    this.orb?.stop()
    this.el.close()
    this.onClose()
 }
}
