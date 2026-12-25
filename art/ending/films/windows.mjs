// The two windows in the credits show the real pages: Astra's score and Claude's
// town. This opens both pages as a visitor does, photographs their parts and packs
// them into one sheet for each page and each shape of screen:
//
//   node art/ending/films/windows.mjs
//
// public/ending/films/{score,town}-{wide,phone}.webp hold the parts,
// src/ending/films/pages.json says where each part is on the sheet and on its page.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'

const shapes=[{name:'wide',width:1280,height:800,sharp:2},{name:'phone',width:390,height:844,sharp:3}]
const house='<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 29q21-9 42 0M13 24V13.5l11-9.5 11 9.5V24M20 22v-7h8v7"/></svg>'
const waves='<svg viewBox="0 0 48 32" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 14v4m7-8v12m7-17v22m7-16v10m7-18v26m7-19v12m7-8v4"/></svg>'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--autoplay-policy=no-user-gesture-required']})
const out={}
mkdirSync('public/ending/films',{recursive:true})
try{
  for(const {name,width,height,sharp} of shapes){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:sharp,hasTouch:name==='phone'})
    page.on('pageerror',e=>console.log('[error]',e.message))
    await page.goto(server.resolvedUrls.local[0]+'ending.html#t=200')
    await page.waitForFunction(()=>document.body.dataset.state==='paused'&&document.querySelector('.beside'),null,{timeout:300000})
    await page.evaluate(()=>{
      // Where single letters of a text stand.
      window.spotsOf=(e,at)=>at.map(i=>{const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n,k=i;while((n=walk.nextNode())&&k>=n.length)k-=n.length;const r=document.createRange();r.setStart(n,k);r.setEnd(n,k+1);const b=r.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}})
      // The ten digits of a text in one row, each as wide as the others.
      window.digitsOf=(r,e,at)=>{const m=document.createElement('div');m.className='cells';const c=getComputedStyle(e);Object.assign(m.style,{fontFamily:c.fontFamily,fontSize:c.fontSize,fontWeight:c.fontWeight,fontStyle:c.fontStyle,color:c.color,fontVariantNumeric:'tabular-nums',letterSpacing:c.letterSpacing,lineHeight:c.lineHeight});m.textContent='0123456789';r.append(m)
        const b=m.getBoundingClientRect();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},spots:window.spotsOf(e,at)}}
    })
    // One photograph of a part, as it lies on the page. Clear where the page is clear.
    let parts=[],from={x:0,y:0}
    const box=(host,q)=>page.evaluate(([host,q])=>{const b=document.querySelector(host+' [data-room]').shadowRoot.querySelector(q).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}},[host,q])
    const take=async(id,b,more={},alone)=>{
      if(!(b.width>1&&b.height>1))throw Error(id+' has no size on the page: '+JSON.stringify(b))
      const x=Math.floor(b.x),y=Math.floor(b.y),seen=page.viewportSize()
      if(b.x<0||b.y<0||b.x+b.width>seen.width||b.y+b.height>seen.height)throw Error(id+' runs over the edge of the window: '+JSON.stringify(b))
      // A part of the town's page alone, without the edge of its neighbour.
      if(alone)await page.evaluate(q=>{const r=document.querySelector('#town [data-room]').shadowRoot;for(const e of r.querySelectorAll('.only'))e.classList.remove('only');for(const e of r.querySelectorAll(q))e.classList.add('only');r.host.classList.add('alone')},alone)
      const clip={x,y,width:Math.ceil(b.x+b.width)-x,height:Math.ceil(b.y+b.height)-y}
      const data=(await page.screenshot({clip,type:'png',omitBackground:true})).toString('base64')
      if(alone)await page.evaluate(()=>document.querySelector('#town [data-room]').classList.remove('alone'))
      parts.push({id,at:[clip.x-from.x,clip.y-from.y,clip.width,clip.height],data,...more})
    }
    const pack=async(file,size,rest)=>{
      // The pointer that uses the page: the one the ending's player has. Its tip is at 5, 3.
      parts.push({id:'hand',at:[0,0,26,34],data:await page.evaluate(k=>{const c=document.createElement('canvas');c.width=26*k;c.height=34*k
        const g=c.getContext('2d'),arrow=new Path2D('M0 0V17.2L4.1 13.4 6.9 20 9.9 18.7 7.1 12.3H12.6Z');g.scale(k,k);g.translate(5,3);g.scale(1.25,1.25);g.lineJoin='round'
        g.shadowColor='#000b';g.shadowBlur=3*k;g.shadowOffsetY=k;g.lineWidth=2.4;g.strokeStyle='#0a1220';g.stroke(arrow);g.shadowColor='#0000';g.fillStyle='#fffaf0';g.fill(arrow)
        return c.toDataURL('image/png').split(',')[1]},sharp)})
      const made=await page.evaluate(async({parts})=>{
        const all=await Promise.all(parts.map(async p=>{const i=new Image();i.src='data:image/png;base64,'+p.data;await i.decode();return {id:p.id,i,w:i.naturalWidth,h:i.naturalHeight}}))
        // The tallest first, each as high up on the sheet as it fits. Of a few widths
        // the one that needs the least room.
        const lay=wide=>{
          const spot={};let line=[[0,0,wide]],high=0
          for(const p of [...all].sort((a,b)=>b.h-a.h||b.w-a.w)){
            const w=p.w+8,h=p.h+8;let best
            for(const [x] of line){if(x+w>wide)continue
              const y=Math.max(...line.filter(([a,,l])=>a<x+w&&a+l>x).map(l=>l[1]))
              if(!best||y<best[1])best=[x,y]}
            if(!best)return
            const [x,y]=best;spot[p.id]=[x+4,y+4,p.w,p.h];high=Math.max(high,y+h)
            line=[...line.flatMap(([a,b,l])=>[[a,b,Math.min(a+l,x)-a],[Math.max(a,x+w),b,a+l-Math.max(a,x+w)]]).filter(l=>l[2]>0),[x,y+h,w]].sort((a,b)=>a[0]-b[0])
          }
          return {spot,wide,high:Math.ceil(high/4)*4}
        }
        const {spot,wide,high}=[1024,1280,1536,1792,2048,2304,2560,2816,3072,3584,4096].map(lay).filter(l=>l&&l.high<=4096).sort((a,b)=>a.wide*a.high-b.wide*b.high)[0]
        const c=document.createElement('canvas');c.width=wide;c.height=high
        const g=c.getContext('2d')
        for(const p of all){const [a,b]=spot[p.id]
          // Its edge goes on for a few points, so that no neighbour shines in from afar.
          for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3]])g.drawImage(p.i,a+dx,b+dy)
          g.clearRect(a,b,p.w,p.h);g.drawImage(p.i,a,b)}
        const blob=await new Promise(r=>c.toBlob(r,'image/webp',.92)),bytes=new Uint8Array(await blob.arrayBuffer())
        let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
        return {spot,width:c.width,height:c.height,data:btoa(s)}
      },{parts})
      const bytes=Buffer.from(made.data,'base64');writeFileSync('public/ending/films/'+file+'.webp',bytes)
      const list=Object.fromEntries(parts.map(({id,at,data,...more})=>[id,{at,cut:made.spot[id],...more}]))
      out[file]={size,sheet:[made.width,made.height],...rest,parts:list}
      console.log(file,made.width+'x'+made.height,Math.round(bytes.length/1024)+' KB',parts.length+' parts')
      parts=[]
    }

    // ---- Astra's page, with room for all of it below the bar
    await page.setViewportSize({width,height:height+(name==='wide'?112:4)})
    await page.evaluate(()=>document.querySelector('[data-listen]').click())
    const score='#making'
    await page.waitForFunction(()=>{const r=document.querySelector('#making [data-room]')?.shadowRoot;return r?.getElementById('play')?.disabled===false&&!r.getElementById('message').textContent},null,{timeout:120000})
    await page.waitForTimeout(900)
    const info=await page.evaluate(async({waves,name})=>{
      const r=document.querySelector('#making [data-room]').shadowRoot,by=id=>r.getElementById(id)
      const {Roll}=await import('/src/astra/score/roll.ts'),{melody,program,timecode,contacts}=await import('/src/astra/score/program.ts'),solos=(await import('/art/astra/solos.json')).default
      r.activeElement?.blur()
      // The button that opens this page, as the bar of its window.
      const more=new CSSStyleSheet();more.replaceSync(`
        .bar{display:flex;align-items:center;gap:12px;margin:0 calc(-1*var(--edge)) ${name==='wide'?18:12}px;padding:0 var(--edge);height:${name==='wide'?64:52}px;background:#12384a;color:#fff7e4;font:700 ${name==='wide'?29:20}px/1 Work,sans-serif}
        .bar svg{width:${name==='wide'?42:32}px;height:auto;flex:none}
        main{--edge:${name==='wide'?26:14}px;padding:0 0 ${name==='wide'?6:0}px!important}
        :host{align-content:start!important}
        #picture{outline:none!important}
        #expand{display:none!important}
        .cells{position:fixed;left:0;top:0;z-index:9;white-space:nowrap;background:var(--ink)}`)
      r.adoptedStyleSheets=[...r.adoptedStyleSheets,more]
      const bar=document.createElement('div');bar.className='bar';bar.innerHTML=waves+'<span>How Astra scored its film</span>';r.querySelector('main').prepend(bar)
      by('play').querySelector('use').setAttribute('href','#pause')
      by('screen').style.visibility='hidden';by('picture').style.background='#071827'
      document.getElementById('making').scrollTop=0
      await new Promise(r=>setTimeout(r,500))
      // The printed score, without the line that stands at its start.
      const c=by('staves'),roll=new Roll(c,melody(solos));roll.resize()
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(roll.paper,0,0)
      for(const b of r.querySelectorAll('nav button'))b.removeAttribute('aria-current')
      by('note').textContent=''
      const rows=[...r.querySelectorAll('nav button')],b=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,width:q.width,height:q.height}}
      return {main:b(r.querySelector('main')),picture:b(by('picture')),staves:b(c),clock:b(by('clock')),note:b(by('note')),nav:b(r.querySelector('nav')),controls:b(r.querySelector('.controls')),strip:b(by('score')),bar:b(bar),rows:rows.map(b),
        says:program.map(p=>p.all),starts:program.map(p=>p.start),duration:57.6}
    },{waves,name})
    const edge=name==='wide'?26:14
    from={x:Math.round(info.main.x-edge),y:Math.round(info.bar.y)}
    const right=Math.round(info.main.x+info.main.width+edge),foot=Math.round(Math.max(info.nav.y+info.nav.height,info.note.y+info.note.height)+(name==='wide'?2:14))
    const whole={x:from.x,y:from.y,width:right-from.x,height:foot-from.y}
    await page.screenshot({path:'working/films-'+name+'-score.png',clip:whole}).catch(()=>{})
    await take('page',whole)
    // Everything that changes: the line about each passage, its row while it plays, the clock.
    for(const i of [0,1,2,3,5]){
      await page.evaluate(i=>{const r=document.querySelector('#making [data-room]').shadowRoot;r.querySelectorAll('nav button')[i].setAttribute('aria-current','true')},i)
      await page.evaluate(([i,s])=>{document.querySelector('#making [data-room]').shadowRoot.getElementById('note').textContent=s[i]},[i,info.says])
      await take('row-'+i,info.rows[i]);await take('note-'+i,await box(score,'#note'))
      await page.evaluate(i=>{const r=document.querySelector('#making [data-room]').shadowRoot;r.querySelectorAll('nav button')[i].removeAttribute('aria-current')},i)
    }
    // The clock on the page counts: its ten digits, and where the three that move stand.
    const digits=await page.evaluate(()=>{
      const r=document.querySelector('#making [data-room]').shadowRoot,e=r.getElementById('clock')
      return window.digitsOf(r,e,[2,3,5])
    })
    const keep=from;from={x:0,y:0};await take('digits',digits.box);from=keep
    await page.evaluate(()=>document.querySelector('#making [data-room]').shadowRoot.querySelector('.cells').remove())
    const rel=b=>[b.x-from.x,b.y-from.y,b.width,b.height].map(v=>Math.round(v*100)/100)
    await pack('score-'+name,[whole.width,whole.height],{picture:rel(info.picture),staves:rel(info.staves),clock:digits.spots.map(rel),controls:rel(info.controls),strip:rel(info.strip),list:rel(info.nav),bar:rel(info.bar),starts:info.starts,duration:info.duration})
    await page.evaluate(()=>document.getElementById('making').close());await page.setViewportSize({width,height});await page.waitForTimeout(500)

    // ---- Claude's page
    await page.evaluate(()=>document.querySelector('[data-town]').click())
    await page.waitForFunction(()=>document.querySelector('#town [data-room]')?.shadowRoot?.querySelector('.live'),null,{timeout:120000})
    await page.waitForTimeout(3000)
    await page.evaluate(name=>{
      const r=document.querySelector('#town [data-room]').shadowRoot,more=new CSSStyleSheet()
      r.activeElement?.blur()
      // Only what lies on the glass. The town itself stands behind it.
      more.replaceSync(`#stage,#picture{visibility:hidden}.desk{background:none!important}#film{background:none;visibility:hidden}
        #poem .now{box-shadow:none!important}input[type=range]{--amount:0%!important}input[type=range]::-webkit-slider-thumb{opacity:0}*{transition:none!important;caret-color:transparent}
        :host(.alone) *{visibility:hidden!important}:host(.alone) .only,:host(.alone) .only *{visibility:visible!important}:host(.alone) .only #film,:host(.alone) #film.only{visibility:hidden!important}
        .cells{position:fixed;left:0;top:0;z-index:9;white-space:nowrap;background:${name==='wide'?'#fdeccd':'#fff3d9'}}`)
      r.adoptedStyleSheets=[...r.adoptedStyleSheets,more]
      const page=new CSSStyleSheet();page.replaceSync('html,body{background:none!important}body>*:not(dialog){visibility:hidden!important}#town{background:none!important}#town::backdrop{background:none!important}')
      document.adoptedStyleSheets=[...document.adoptedStyleSheets,page]
      // It is playing: the poem builds the town.
      const play=r.getElementById('play');play.querySelector('use').setAttribute('href','#i-stop');play.querySelector('span').textContent='Stop'
    },name)
    from={x:0,y:0}
    const town='#town',tool=i=>page.evaluate(i=>document.querySelector('#town [data-room]').shadowRoot.querySelectorAll('#tools button')[i].click(),i)
    const words=await page.evaluate(()=>[...document.querySelector('#town [data-room]').shadowRoot.querySelectorAll('#poem button')].map(e=>{const b=e.getBoundingClientRect();return [e.textContent,Math.round(b.x*10)/10,Math.round(b.y*10)/10,Math.round(b.width*10)/10,Math.round(b.height*10)/10]}))
    await take('sheet',await box(town,'.sheet'),{},'.sheet')
    await take('buttons',await page.evaluate(()=>{
      const r=document.querySelector('#town [data-room]').shadowRoot,a=r.getElementById('story').getBoundingClientRect(),b=r.getElementById('close').getBoundingClientRect();return {x:a.x,y:a.y,width:b.right-a.x,height:a.height}}),{},'#story,#sound,#close')
    const beat=await box(town,'#beat'),count=await box(town,'#count')
    const grown=b=>({x:Math.max(0,b.x-2),y:b.y-10,width:Math.min(width-Math.max(0,b.x-2),b.width+4),height:Math.min(height-b.y+10,b.height+18)})
    for(const [i,id] of [[0,'build'],[3,'fold'],[2,'set']]){
      await tool(i);await page.waitForTimeout(700)
      if(id==='fold'){
        await page.evaluate(()=>{const s=document.querySelector('#town [data-room]').shadowRoot.getElementById('which');s.value='home';s.dispatchEvent(new Event('change',{bubbles:true}))});await page.waitForTimeout(1500)
        await page.evaluate(()=>document.querySelector('#town [data-room]').shadowRoot.activeElement?.blur())
        await take('slip',await box(town,'#folding'),{},'#folding')
      }
      if(id==='set')await take('corner',await box(town,'#corner'),{},'#corner')
      await take('tools-'+id,grown(await box(town,'#tools')),{},'#tools');await take('help-'+id,await box(town,'#help'),{},'#help')
    }
    const film=await box(town,'#film')
    // The bar with the name of the button that opens this page, as on the other one.
    const bar=await page.evaluate(([house,wide])=>{
      const r=document.querySelector('#town [data-room]').shadowRoot,b=document.createElement('div');b.className='bar';b.innerHTML=house+'<span>How Claude built its town</span>'
      Object.assign(b.style,{position:'fixed',left:0,top:0,width:'100%',boxSizing:'border-box',zIndex:99,display:'flex',alignItems:'center',gap:'12px',padding:'0 '+(wide?26:14)+'px',height:(wide?64:52)+'px',background:'#12384a',color:'#fff7e4',font:'700 '+(wide?29:20)+'px/1 Work,sans-serif'})
      b.firstChild.style.width=(wide?42:32)+'px';r.append(b);const q=b.getBoundingClientRect();return {x:q.x,y:q.y,width:q.width,height:q.height}
    },[house,name==='wide'])
    from={x:0,y:bar.height};await take('bar',bar);from={x:0,y:0}
    await page.evaluate(()=>document.querySelector('#town [data-room]').shadowRoot.querySelector('.bar').remove())
    await tool(3);await page.waitForTimeout(700)
    await page.evaluate(()=>{const s=document.querySelector('#town [data-room]').shadowRoot.getElementById('which');s.value='home';s.dispatchEvent(new Event('change',{bubbles:true}))});await page.waitForTimeout(800)
    const amount=await box(town,'#amount')
    // "Beat 7 of 140" ends at the right, so its front moves as the number grows.
    const said=await page.evaluate(()=>{
      const r=document.querySelector('#town [data-room]').shadowRoot,e=r.getElementById('count'),spot=t=>{e.textContent=t;return window.spotsOf(e,[...t].map((_,i)=>i).filter(i=>/\d/.test(t[i])&&i<8)).map(b=>[b.x,b.y,b.width,b.height])}
      const one=spot('Beat 7 of 140'),two=spot('Beat 27 of 140');e.textContent='Beat 7 of 140';const front=window.spotsOf(e,[0,1,2,3]);e.textContent='Beat 27 of 140';const moved=window.spotsOf(e,[0])[0]
      const from=e.getBoundingClientRect();e.textContent='Beat 7 of 140'
      return {one,two,word:{x:front[0].x,y:from.y,width:front[3].x+front[3].width-front[0].x,height:from.height},moved:moved.x}
    })
    await take('beat',said.word,{moved:said.moved},'.sheet')
    const digits2=await page.evaluate(()=>{const r=document.querySelector('#town [data-room]').shadowRoot;return window.digitsOf(r,r.getElementById('count'),[])})
    await take('digits',digits2.box);await page.evaluate(()=>document.querySelector('#town [data-room]').shadowRoot.querySelector('.cells').remove())
    const list=b=>[b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100)
    await pack('town-'+name,[width,height],{bar:bar.height,words,beat:list(beat),count:list(count),one:said.one,two:said.two,amount:list(amount),film:list(film)})
    await page.close()
  }
  writeFileSync('src/ending/films/pages.json',JSON.stringify(out,null,1).replace(/\[\s+([^\[\]]*?)\s+\]/g,(_,s)=>'['+s.replace(/\s+/g,'')+']')+'\n')
}finally{await browser.close();await server.close()}
