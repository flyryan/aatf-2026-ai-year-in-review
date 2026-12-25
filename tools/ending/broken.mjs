// Is there a point anywhere whose light is no number? The glow would spread it
// over the picture as a flash of one frame. And is there a spot that is far brighter
// than round about it one or two pictures before and after? Both come from triangles
// seen on edge, where a shader is asked for a point outside the triangle.
//   node tools/ending/broken.mjs [41:53|snow] --rate 60 --size 1920x1080 [--who]
//   … broken.mjs 0:32 --only snow       one station on its own clock
// On the clock of the credits, all of them if no seconds are given, drawn the way the
// video is. The graphics card searches
// the picture before the lens, the type and the picture in the floor, and says how many
// such points each field of 16 by 16 holds, and how bright its brightest one is. Without
// --who that costs next to nothing. Flashes need the times one after the other, 60 a second.
// --who hides one part after the other where it finds one. --test puts one in, and every
// second a bright one, to see that they are found. --times 3 is how much brighter a flash
// is, --over 11 how bright at least: sparks, turning edges and lit windows going past stay
// below, what such a triangle gives is mostly far above. Some of what is found is meant:
// letters that light up, a lamp right after a cut.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {part,landing,place} from './place.mjs'
const args=process.argv.slice(2),get=(n,d)=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:d,has=n=>args.includes('--'+n)
const [w,h]=get('size','1920x1080').split('x').map(Number),only=get('only'),rate=Number(get('rate',30))
// Counted in whole pictures, so that these are the very moments of the video.
const asked=only||args[0]&&/^[\d.]/.test(args[0])?args[0]:part(args[0],landing).join(':'),named=t=>only?'':' ('+place(landing+t)+')'
const times=asked.split(',').flatMap(s=>{const [a,b]=s.split(':').map(Number);return b===undefined?[a]:Array.from({length:Math.ceil((b-a)*rate-1e-6)},(_,i)=>(Math.round(a*rate)+i)/rate)}).filter(t=>only||t>0) // at 0 the landing still shows
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1400)}});page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+w+'x'+h+(only?'&only='+only:''));await page.waitForFunction(()=>window.capture&&window.film,null,{timeout:300000})
  await page.evaluate(({w,h,test,step,more,least})=>{
    const c=window.film.reel??window.film.credits,r=c.renderer,g=r.getContext(),N=16
    const program=g.createProgram()
    for(const [type,code] of [[g.VERTEX_SHADER,`#version 300 es
      void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`],[g.FRAGMENT_SHADER,`#version 300 es
      precision highp float;precision highp int;precision highp sampler2D;
      uniform sampler2D light;out vec4 found;
      void main(){ivec2 at=ivec2(gl_FragCoord.xy)*${N},size=textureSize(light,0);int n=0;float most=0.;
        for(int y=0;y<${N};y++)for(int x=0;x<${N};x++){ivec2 p=at+ivec2(x,y);if(p.x>=size.x||p.y>=size.y)continue;
          vec4 v=texelFetch(light,p,0);uvec4 u=floatBitsToUint(v)&0x7f800000u;if(any(equal(u,uvec4(0x7f800000u))))n++;else most=max(most,max(v.r,max(v.g,v.b)));}
        // Brightness in steps of doubling, from 1/256 to 65536.
        int m=int(clamp((log2(max(most,1./256.))+8.)/24.,0.,1.)*65535.);
        found=vec4(float(min(n,255)),0.,float(m>>8),float(m&255))/255.;}`]]){
      const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)
    }
    g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
    const empty=g.createVertexArray(),fields=new Map(),seen=window.seen={},past=new Map()
    // The last pictures of one kind. Is something in the last but one, or in the one
    // before that, far brighter than all round it before and after?
    const flash=(name,t,o,W,H,px)=>{
      const v=new Float32Array(W*H);for(let i=0;i<v.length;i++)v[i]=(px[i*4+2]*256+px[i*4+3])/65535*24-8
      let p=past.get(name);if(!p||p.W!==W||p.H!==H||Math.abs(t-p.t-step)>step*.1)past.set(name,p={W,H,last:[]})
      p.t=t;p.last.push({t,v,told:new Set()});if(p.last.length>4)p.last.shift()
      const round=(v,x,y)=>{let m=-8;for(let b=Math.max(0,y-2);b<=Math.min(H-1,y+2);b++)for(let a=Math.max(0,x-2);a<=Math.min(W-1,x+2);a++)m=Math.max(m,v[b*W+a]);return m}
      const n=p.last.length,out=[]
      for(const d of [1,2]){
        if(n<d+2)continue
        const a=p.last[n-d-2],b=p.last[n-d-1],c=p.last[n-1]
        for(let i=0;i<v.length;i++)if(b.v[i]>least&&!b.told.has(i)){
          const x=i%W,y=i/W|0,k=b.v[i]-Math.log2(more);if(a.v[i]>k||c.v[i]>k||round(a.v,x,y)>k||round(c.v,x,y)>k)continue
          b.told.add(i);out.push({t:b.t,name,bright:2**b.v[i],usual:2**Math.max(round(a.v,x,y),round(c.v,x,y)),at:'near '+x*N+','+(o.height-y*N)+' of '+o.width+'x'+o.height,x,y})
        }
      }
      return out
    }
    const search=(name,o)=>{
      const W=Math.ceil(o.width/N),H=Math.ceil(o.height/N)
      let f=fields.get(name)
      if(!f||f.W!==W||f.H!==H){
        const t=g.createTexture(),b=g.createFramebuffer();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,W,H)
        g.bindFramebuffer(g.FRAMEBUFFER,b);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);fields.set(name,f={W,H,b,px:new Uint8Array(W*H*4)})
      }
      const light=r.properties.get(o.texture).__webglTexture
      g.bindFramebuffer(g.FRAMEBUFFER,f.b);g.viewport(0,0,W,H);g.disable(g.BLEND);g.disable(g.DEPTH_TEST);g.disable(g.SCISSOR_TEST);g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.colorMask(true,true,true,true)
      g.useProgram(program);g.bindVertexArray(empty);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,light);g.bindSampler(0,null);g.drawArrays(g.TRIANGLES,0,3)
      return f
    }
    window.flashes=[]
    window.look=async(t,watch=false)=>{
      await window.capture((window.credits??0)+t,w,h,false)
      if(test){
        // One point without a number, where the picture is.
        const o=c.lens.stage,b=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,b);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,r.properties.get(o.texture).__webglTexture,0)
        g.enable(g.SCISSOR_TEST);g.scissor(333,222,1,1);g.colorMask(true,true,true,true);g.clearBufferfv(g.COLOR,0,[NaN,0,0,1]);if(Math.round(t/step)%60===30){g.scissor(600,300,1,1);g.clearBufferfv(g.COLOR,0,[900,900,900,1])};g.disable(g.SCISSOR_TEST);g.deleteFramebuffer(b)
      }
      const all=[['picture',c.lens.stage],['type',c.lens.type],['floor',c.hall.mirror]].filter(([name,o])=>{
        // A scene without the hall has no floor yet.
        if(r.properties.get(o.texture).__webglTexture)return seen[name]=(seen[name]??0)+1
        if(name!=='floor')throw Error('No picture: '+name)
      }).map(([name,o])=>[name,o,search(name,o)]),out=[]
      for(const [name,o,{W,H,b,px}] of all){
        g.bindFramebuffer(g.FRAMEBUFFER,b);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px)
        let n=0,at=-1;for(let i=0;i<px.length;i+=4)if(px[i]){if(at<0)at=i>>2;n+=px[i]}
        if(watch)window.flashes.push(...flash(name,t,o,W,H,px))
        if(n)out.push({name,n,at:'near '+at%W*N+','+(o.height-(at/W|0)*N)+' of '+o.width+'x'+o.height})
      }
      r.resetState()
      return out
    }
    // Which part is it? One after the other is hidden, and the same field looked at again.
    window.whose=async({t,name,x,y})=>{
      const bright=async()=>{await window.look(t);const {W,px}=fields.get(name),i=(y*W+x)*4;return 2**((px[i+2]*256+px[i+3])/65535*24-8)}
      const parts=[],out=[],full=await bright();c.scene.traverseVisible(o=>{if(o.material)parts.push(o)})
      for(const o of parts){
        const old=o.layers.mask;o.layers.mask=0;const now=await bright();o.layers.mask=old;if(now>full*.7)continue
        let p=o,path='';while(p&&p!==c.scene){path='/'+(p.name||p.type)+(p.parent?p.parent.children.indexOf(p):'')+path;p=p.parent}
        out.push(path+' leaves '+now.toPrecision(2)+': '+o.geometry.type+' '+(o.material.fragmentShader??'').replace(/\s+/g,' ').slice(-160))
      }
      return out
    }
    window.scan=async(times,who)=>{
      const rows=[],all=x=>x.reduce((s,y)=>s+y.n,0)
      for(const t of times){
        const f=await window.look(t,true);if(!f.length)continue
        const row={t,f,who:[]};rows.push(row);if(!who)continue
        const parts=[];c.scene.traverseVisible(o=>{if(o.material)parts.push(o)})
        for(const o of parts){
          const old=o.layers.mask;o.layers.mask=0;const m=all(await window.look(t));o.layers.mask=old;if(m>=all(f))continue
          let p=o,name='';while(p&&p!==c.scene){name='/'+(p.name||p.type)+(p.parent?p.parent.children.indexOf(p):'')+name;p=p.parent}
          row.who.push(name+' leaves '+m+': '+o.geometry.type+' '+(o.material.fragmentShader??'').replace(/\s+/g,' ').slice(-200))
        }
      }
      return rows
    }
  },{w,h,test:has('test'),step:1/rate,more:Number(get('times',3)),least:Math.log2(Number(get('over',11)))})
  const began=Date.now(),flashes=new Map();let bad=0
  for(let i=0;i<times.length;i+=120){
    const rows=await page.evaluate(([times,who])=>window.scan(times,who),[times.slice(i,i+120),has('who')])
    for(const r of rows){bad++;console.log(+r.t.toFixed(4)+' s'+named(r.t)+': '+r.f.map(x=>x.n+' in the '+x.name+', '+x.at).join('; ')+(r.who.length?'\n   '+r.who.join('\n   '):''))}
    for(const f of await page.evaluate(()=>window.flashes.splice(0))){const k=f.t.toFixed(4)+f.name,o=flashes.get(k);if(!o)flashes.set(k,{...f,n:1});else{o.n++;if(f.bright/f.usual>o.bright/o.usual)Object.assign(o,f)}}
    if(i%1200===0&&i)console.error('… '+times[i].toFixed(1)+' s, '+((Date.now()-began)/i).toFixed(0)+' ms each')
  }
  console.log('searched: '+Object.entries(await page.evaluate(()=>window.seen)).map(([k,n])=>n+' x '+k).join(', '))
  for(const f of [...flashes.values()].sort((a,b)=>a.t-b.t)){
    console.log('flash '+f.t.toFixed(4)+' s'+named(f.t)+' in the '+f.name+', '+f.n+' fields, the worst '+f.at+': '+f.bright.toPrecision(3)+', before and after '+f.usual.toPrecision(2))
    if(has('who'))for(const x of await page.evaluate(f=>window.whose(f),f))console.log('   '+x)
  }
  if(rate>=48)console.log(flashes.size?flashes.size+' pictures with a flash':'no flash')
  console.log((bad?'FAILED '+bad+' of '+times.length+' moments':'all '+times.length+' moments are sound')+', '+((Date.now()-began)/times.length).toFixed(0)+' ms each');if(bad||flashes.size)process.exitCode=1
}finally{await browser.close();await server.close()}
