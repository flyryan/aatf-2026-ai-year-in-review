// Is there a point anywhere whose light is no number? The glow would spread it
// over the picture as a flash of one frame.
//   python3 working/opus/far.py . --as SNOW --gpu -- node art/ending/snow/broken.mjs 0:243.2 --rate 60 --size 1920x1080 [--who]
//   … broken.mjs 0:32 --only snow       one station on its own clock
// On the clock of the credits, drawn the way the video is. The graphics card searches
// the picture before the lens, the type and the picture in the floor, and says how many
// such points each field of 16 by 16 holds. Without --who that costs next to nothing.
// --who hides one part after the other where it finds one.
// Two ways to see that it does find them: --test puts one point in, and --uncured takes
// the pillars' `centroid` out again, for this page only.
import {createServer} from 'vite'
import {chromium} from 'playwright'
const args=process.argv.slice(2),get=(n,d)=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:d,has=n=>args.includes('--'+n)
const [w,h]=get('size','1920x1080').split('x').map(Number),only=get('only'),rate=Number(get('rate',30))
// Counted in whole pictures, so that these are the very moments of the video.
const times=args[0].split(',').flatMap(s=>{const [a,b]=s.split(':').map(Number);return b===undefined?[a]:Array.from({length:Math.ceil((b-a)*rate-1e-6)},(_,i)=>(Math.round(a*rate)+i)/rate)})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1400)}});page.on('pageerror',e=>console.log('[error]',e.message))
  if(has('uncured'))await page.route('**/ending/world/hall.ts*',async route=>{
    const answer=await route.fetch(),text=await answer.text();if(!text.includes('centroid varying'))throw Error('Nothing to take out')
    await route.fulfill({response:answer,body:text.replaceAll('centroid varying','varying')})
  })
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+w+'x'+h+(only?'&only='+only:''));await page.waitForFunction(()=>window.capture&&window.film,null,{timeout:300000})
  await page.evaluate(({w,h,test})=>{
    const c=window.film.reel??window.film.credits,r=c.renderer,g=r.getContext(),N=16
    const program=g.createProgram()
    for(const [type,code] of [[g.VERTEX_SHADER,`#version 300 es
      void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`],[g.FRAGMENT_SHADER,`#version 300 es
      precision highp float;precision highp int;precision highp sampler2D;
      uniform sampler2D light;out vec4 found;
      void main(){ivec2 at=ivec2(gl_FragCoord.xy)*${N},size=textureSize(light,0);int n=0;
        for(int y=0;y<${N};y++)for(int x=0;x<${N};x++){ivec2 p=at+ivec2(x,y);if(p.x>=size.x||p.y>=size.y)continue;
          uvec4 u=floatBitsToUint(texelFetch(light,p,0))&0x7f800000u;if(any(equal(u,uvec4(0x7f800000u))))n++;}
        found=vec4(float(n&255)/255.,float(n>>8)/255.,0.,1.);}`]]){
      const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)
    }
    g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
    const empty=g.createVertexArray(),fields=new Map(),seen=window.seen={}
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
    window.look=async t=>{
      await window.capture((window.credits??0)+t,w,h,false)
      if(test){
        // One point without a number, where the picture is.
        const o=c.lens.stage,b=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,b);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,r.properties.get(o.texture).__webglTexture,0)
        g.enable(g.SCISSOR_TEST);g.scissor(333,222,1,1);g.colorMask(true,true,true,true);g.clearBufferfv(g.COLOR,0,[NaN,0,0,1]);g.disable(g.SCISSOR_TEST);g.deleteFramebuffer(b)
      }
      const all=[['picture',c.lens.stage],['type',c.lens.type],['floor',c.hall.mirror]].filter(([name,o])=>{
        // Not drawn yet: a scene without the hall has no floor, and the credits' first
        // moment can still be the landing's last. What was searched is counted.
        if(r.properties.get(o.texture).__webglTexture)return seen[name]=(seen[name]??0)+1
      }).map(([name,o])=>[name,o,search(name,o)]),out=[]
      for(const [name,o,{W,H,b,px}] of all){
        g.bindFramebuffer(g.FRAMEBUFFER,b);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px)
        let n=0,at=-1;for(let i=0;i<px.length;i+=4)if(px[i]||px[i+1]){if(at<0)at=i>>2;n+=px[i]+256*px[i+1]}
        if(n)out.push({name,n,at:'near '+at%W*N+','+(o.height-(at/W|0)*N)+' of '+o.width+'x'+o.height})
      }
      r.resetState()
      return out
    }
    window.scan=async(times,who)=>{
      const rows=[],all=x=>x.reduce((s,y)=>s+y.n,0)
      for(const t of times){
        const f=await window.look(t);if(!f.length)continue
        const row={t,f,who:[]};rows.push(row);if(!who)continue
        if(!(await window.look(t)).length){row.who.push('drawn once more it is sound: it hangs on what came before');continue}
        const parts=[];c.scene.traverseVisible(o=>{if(o.material)parts.push(o)})
        for(const o of parts){
          const old=o.layers.mask;o.layers.mask=0;const m=all(await window.look(t));o.layers.mask=old;if(m>=all(f))continue
          let p=o,name='';while(p&&p!==c.scene){name='/'+(p.name||p.type)+(p.parent?p.parent.children.indexOf(p):'')+name;p=p.parent}
          row.who.push(name+' leaves '+m+': '+o.geometry.type+' '+(o.material.fragmentShader??'').replace(/\s+/g,' ').slice(-200))
        }
      }
      return rows
    }
  },{w,h,test:has('test')})
  const began=Date.now();let bad=0
  for(let i=0;i<times.length;i+=120){
    const rows=await page.evaluate(([times,who])=>window.scan(times,who),[times.slice(i,i+120),has('who')])
    for(const r of rows){bad++;console.log(+r.t.toFixed(4)+' s: '+r.f.map(x=>x.n+' in the '+x.name+', '+x.at).join('; ')+(r.who.length?'\n   '+r.who.join('\n   '):''))}
    if(i%1200===0&&i)console.error('… '+times[i].toFixed(1)+' s, '+((Date.now()-began)/i).toFixed(0)+' ms each')
  }
  console.log('searched: '+Object.entries(await page.evaluate(()=>window.seen)).map(([k,n])=>n+' x '+k).join(', '))
  console.log((bad?'FAILED '+bad+' of '+times.length+' moments':'all '+times.length+' moments are sound')+', '+((Date.now()-began)/times.length).toFixed(0)+' ms each');if(bad)process.exitCode=1
}finally{await browser.close();await server.close()}
