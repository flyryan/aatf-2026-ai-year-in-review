import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The red line comes home to the page, without a browser: the credits' own draw(), and
// where every bit of the line lies in the picture then.
globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}ellipse(){}arc(){}rect(){}addPath(){}}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const T=await load('three'),{Credits}=await load('/src/ending/credits.ts'),{at,lasts,stations}=await load('/src/ending/timing.ts'),{leads}=await load('/src/ending/path.ts'),{air}=await load('/src/ending/world/air.ts')
const {look}=await load('/src/ending/year/moves.ts'),{lasts:year,cue,homeward}=await load('/src/ending/year/time.ts'),{parting,upstream,rivers}=await load('/src/ending/year/world.ts'),{make,arrives,takes}=await load('/src/ending/dawn/index.ts')
const {onDesk}=await load('/src/ending/dawn/paint.ts'),{through:seenAt}=await load('/src/ending/dawn/place.ts'),{framed}=await load('/src/ending/dawn/index.ts'),{dots}=await load('/src/ending/landing/page.ts'),{upright}=await load('/src/ending/shape.ts')
const screens=[[1280,720],[1194,834],[834,1194],[390,844],[844,390]],gone=arrives+takes,sets=-2,frees=cue.homeEnd-year-lasts.names,rests=-.1,hand=homeward(cue.homeEnd-.03)/10,none=()=>{}
const film=(w,h)=>{
  const c=Object.create(Credits.prototype),a=air(),m=new T.Matrix4(),river=rivers({air:a})
  const places=stations.map(([id])=>{const [x,z,turn]=leads[id],p={id,matrix:m.clone(),ready:id==='names'||id==='dawn'};m.multiply(new T.Matrix4().makeRotationY(turn).setPosition(x,0,z));return p})
  const [names,dawn]=places.slice(-2),group=new T.Group().add(river.root),scene=new T.Scene().add(group)
  group.matrixAutoUpdate=false;group.matrix.copy(names.matrix)
  names.station={group,early:0,late:1.6,red:{leave:parting,leaves:.10,from:lasts.names+sets,behind:{at:lasts.names+frees-.03,for:.03,place:upstream(.03),leans:.92,line:river}},hall:()=>0,update:({t})=>river.goes(year+t),view:({t})=>look(year+t,w/h)}
  dawn.station=make({air:a})
  Object.assign(c,{canvas:{width:w,height:h},camera:new T.PerspectiveCamera(40,1,.05,260),scene,air:a,kit:{air:a,mirror:{}},places,links:new Map(),
    lights:{clear:none,spark:none,expose:none},lens:{stage:{},type:{},finish:none},hall:{follow:none,reflect:none},dust:{set:none},
    renderer:{info:{reset:none},setRenderTarget:none,render:none,setClearColor:none,clear:none}})
  const v=new T.Vector3(),seen=(p,m)=>{v.copy(p);if(m)v.applyMatrix4(m);v.project(c.camera);return [(v.x+1)/2*w,(1-v.y)/2*h]}
  // The visible bits of a line, from its tail to its tip. The river's runs the other way.
  const bits=(root,wide1)=>{
    const line=[]
    if(!root?.visible||!root.parent.visible)return line
    const mesh=root.children[0],{drawn:{value:[to,from]},glow}=mesh.material.uniforms,[p,info,lit]=['position','info','lit'].map(n=>mesh.geometry.getAttribute(n))
    // As much glow as line.ts gives a bit: most of it right behind the tip.
    const glows=i=>glow.value*lit.getX(i)*(.06+1.9*Math.exp(-(to-info.getX(i))*2.6))
    const bit=i=>({s:info.getX(i),leans:info.getZ(i),p:new T.Vector3().fromBufferAttribute(p,i),wide:info.getZ(i)*wide1,glows:glows(i)}),mix=(a,b,k)=>({s:a.s+(b.s-a.s)*k,leans:a.leans+(b.leans-a.leans)*k,p:a.p.clone().lerp(b.p,k),wide:a.wide+(b.wide-a.wide)*k,glows:a.glows+(b.glows-a.glows)*k})
    // `px` is how wide it is in the picture.
    const put=({p,...b})=>{const [x,y]=seen(p,root.matrixWorld);line.push({...b,x,y,px:b.wide*h/(2*Math.tan(c.camera.fov*Math.PI/360)*p.clone().applyMatrix4(root.matrixWorld).distanceTo(c.camera.position))})}
    for(let i=0;i<p.count;i+=2){
      const a=bit(i);if(a.s>=from-1e-5&&a.s<=to+1e-5)put(a)
      if(i+2<p.count){const b=bit(i+2);for(const s of [from,to])if(a.s<s-1e-5&&b.s>s+1e-5)put(mix(a,b,(s-a.s)/(b.s-a.s)))}
    }
    return line
  }
  return t=>{
    c.draw(at.dawn+t,false)
    const {centre}=dawn.station.group.children[0].material.uniforms
    const l=c.links.get('names'),through=[l,river].filter(l=>l?.root.visible&&l.root.parent.visible).map(l=>l.root.children[0].material.uniforms.through.value)
    return {through,hall:!bits(river.root,.10).length||river.root.matrixAutoUpdate||river.root.matrixWorld.elements.every((v,i)=>Math.abs(v-names.matrix.elements[i]*(i<12?10:1))<1e-4),line:bits(l?.root,.10),river:bits(river.root,.10),dot:[centre.value.x*w,centre.value.y*h]}
  }
}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),of=p=>[p.x,p.y]
// Where the bit at `s` metres is, and how far a place lies beside a line.
const bit=(l,s)=>{if(s<l[0].s-1e-6||s>l.at(-1).s+1e-6)return;let i=1;while(i<l.length-1&&l[i].s<s)i++;const a=l[i-1],b=l[i],k=(s-a.s)/(b.s-a.s||1);return [a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k]}
const beside=(l,p)=>Math.min(...l.slice(1).map((b,i)=>{const a=l[i],x=b.x-a.x,y=b.y-a.y,k=Math.min(1,Math.max(0,((p[0]-a.x)*x+(p[1]-a.y)*y)/(x*x+y*y||1)));return far(p,[a.x+k*x,a.y+k*y])}))

test('the red line runs into the third dot: no piece of it ever slides, and none of it slows down',()=>{
  for(const [w,h] of screens){
    const draw=film(w,h),name=w+'x'+h
    let old,pace=0
    for(let f=sets*60+3;f<gone*60;f++){
      const t=f/60,now=draw(t),{line:l,dot}=now,when=name+' at '+t.toFixed(3)
      assert(l.length>1,when+': it is there')
      if(old&&t>rests+.02){
        const from=Math.max(old.line[0].s,l[0].s),to=Math.min(old.line.at(-1).s,l.at(-1).s)
        for(let i=0;i<=8;i++){
          const s=from+(to-from)*i/8,a=bit(old.line,s),b=bit(l,s)
          assert(beside([...old.line,l.at(-1)],b)<1e-4*h,when+': it slides sideways')
          // Slower than a fiftieth of the picture's height in a second looks like lying still.
          assert(far(a,b)>.02/60*h,when+': it stands still')
        }
        const tail=far(of(l[0]),of(old.line[0]))
        if(t>arrives+.02){assert(tail>pace*.999,when+': its end slows down from '+pace+' to '+tail);assert(far(of(l.at(-1)),dot)<.05,when+': its tip is off the dot')}
        pace=tail
      }
      old=now
    }
    // Its last bit is within the dot, and then it is gone.
    assert(far(of(old.line[0]),old.dot)<.006*h,name+': its end pops');assert.equal(draw(gone+1/60).line.length,0)
  }
})

test('it goes on where the river’s line ends: nothing there jumps, and that lies still in the picture',()=>{
  for(const [w,h] of screens){
    // The river's line runs out of the picture under the visitor, after some twenty metres.
    const seen=2.2,draw=film(w,h),name=w+'x'+h,still=draw(rests+.01).river;let old,lay
    for(let f=sets*60;f<=gone*60;f++){
      const t=f/60,{line:l,river:r,through,hall}=draw(t),when=name+' at '+t.toFixed(3),end=r[0],slope=r.length>1&&Math.atan2(r[1].y-end.y,r[1].x-end.x)
      // Behind the painting is still the hall, which may not cut the line that lies on it.
      for(const k of through)assert(t<-1?k===0:t<0||k===1,when+': hidden')
      // It moves with the hall while there is one, comes to rest, and lies still.
      if(t<rests-.62)assert(hall,when+': it leaves the hall')
      if(t>rests)for(const p of r.slice(0,-1).filter(p=>p.s<still.at(-1).s))assert(far(of(p),bit(still,p.s))<.01,when+': the river slides')
      if(r.length>1&&t<rests){if(lay)assert(far(of(end),lay)<.12/60*h,when+': it jumps');lay=of(end)}
      if(l.length>1&&t<frees-.05){
        // They lie on each other for a hand's breadth, as wide, as bright and on the same way.
        assert(far(of(l[0]),bit(r,hand))<.05,when+': they lie apart');assert(far(of(end),of(l[0]))<.006*h)
        assert(Math.abs(l[0].wide-r[0].wide)<.0005,when+': '+l[0].wide+' and '+r[0].wide+' wide')
        assert(Math.abs(l[0].glows-r[0].glows)<.06,when+': one glows '+l[0].glows+', the other '+r[0].glows)
        assert(Math.abs(l[0].leans-r[0].leans)<.01,when+': not the same red')
        assert(l.length<9||far(of(l[0]),of(l.at(-1)))<.005*h||Math.abs(Math.sin(Math.atan2(l[0].y-l[3].y,l[0].x-l[3].x)-slope))<.05,when+': there is a corner')
      }
      // Where all of it ends, on either line.
      const front=t<frees-.03?r.at(-1).s<seen&&of(r.at(-1)):l.length>0&&of(l[0])
      if(front&&old?.front){
        const pace=far(front,old.front)
        assert(pace>.03/60*h,when+': its end stands still')
        if(old.pace&&t<gone-.1)assert(pace<old.pace*1.25&&pace>old.pace*.75,when+': its end goes '+pace+' after '+old.pace)
        old={front,pace}
      }else old={front}
    }
  }
})

// As far as a place is from a box, and the tightest bend of a line.
const gap=(b,p)=>{
  const side=b.map((a,i)=>{const c=b[(i+1)%4];return (c[0]-a[0])*(p[1]-a[1])-(c[1]-a[1])*(p[0]-a[0])})
  return side.every(v=>v>0)||side.every(v=>v<0)?0:beside([...b,b[0]].map(([x,y])=>({x,y})),p)
}
const bend=(a,b,c)=>{const A=far(of(b),of(c)),B=far(of(a),of(c)),C=far(of(a),of(b));return A*B*C/(2*Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))||1e-9)}
test('it keeps off the words, and comes in along the row of the dots in a calm bow',()=>{
  // Where the words are on the page, as page.ts prints them. Upright they take two lines.
  const words=phone=>phone?[[26,168,318,232],[38,250,376,315]]:[[48,168,662,236]]
  for(const [w,h] of [...screens,[1280,800],[1366,1024],[768,1024],[744,1133],[430,932]]){
    const draw=film(w,h),name=w+'x'+h,phone=upright(w,h),m=onDesk(phone)
    for(let f=-54;f<gone*60-3;f++){
      const t=f/60,{line:l,dot}=draw(t),when=name+' at '+t.toFixed(3),[X,Y,W,H]=framed(t,w,h),pic=([x,y])=>{const [a,b]=seenAt(m,x,y);return [(a-X)/W*w,(b-Y)/H*h]}
      const boxes=words(phone).map(([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]].map(pic))
      for(const p of l)for(const b of boxes)assert(gap(b,of(p))>p.px,when+': '+gap(b,of(p)).toFixed(1)+' px from the words, and '+p.px.toFixed(1)+' wide')
      const n=Math.floor(l.length/16)
      if(n&&far(of(l[0]),of(l.at(-1)))>.03*h)for(let i=2*n;i<l.length;i+=n){const [a,b,c]=[l[i-2*n],l[i-n],l[i]];assert(bend(a,b,c)>7*b.px,when+': it bends sharply, '+bend(a,b,c).toFixed(1)+' px at '+b.px.toFixed(1)+' wide')}
      if(!phone&&t>arrives+.1&&t<gone-.15){
        const p=l.findLast(p=>far(of(p),dot)>.02*h),[x,y]=pic(dots(phone)[2]),[c,d]=pic([dots(phone)[2][0]+100,dots(phone)[2][1]])
        if(p)assert(Math.abs(Math.sin(Math.atan2(p.y-y,p.x-x)-Math.atan2(d-y,c-x)))<.2,when+': it does not come along the row')
      }
    }
  }
})

test('a jump shows the same line as playing',()=>{
  for(const [w,h] of [[1280,720],[390,844]]){
    const played=film(w,h),shown=new Map
    for(let f=-190;f<=160;f++)shown.set(f,played(f/60))
    for(const f of [150,-170,-60,96,97,-21,30,53,55,120,149])assert.deepEqual(film(w,h)(f/60),shown.get(f),w+'x'+h+' at '+f/60)
  }
})

// 33:29 of the film: the red line beside the first note was there in one picture and gone in the next.
test('between two stations the line has run into its end before it is no longer drawn',async()=>{
  const drawn=[],c=Object.create(Credits.prototype),place=(id,station)=>({id,matrix:new T.Matrix4(),station,ready:true})
  const line={length:10,root:new T.Group(),set:(to,from)=>drawn.push([to,from]),at:()=>new T.Vector3()}
  for(const [a,b,late,until] of [['open','snow',1.6,.2],['pool','films',1.2,.8],['films','lamp',2.9,.8],['lamp','year',3.2,-1.2]]){
    const p=place(a,{late,red:{leave:[0,0,0],from:lasts[a]-2}}),next=place(b,{red:{enter:[0,0,-9],until}})
    Object.assign(c,{links:new Map([[a,line]]),lights:{spark:none}})
    // It is drawn for half a second after its tip has arrived, at least.
    const shown=Math.max(late,until+.5);let old
    for(let f=0;f/60<shown;f++){
      drawn.length=0;c.lead(p,next,at[b]+f/60);const [[to,from]]=drawn,left=to-from
      if(f/60>until)assert.equal(to,10,a+': its tip is there')
      if(f/60<shown-.91)assert.equal(from,0,a+': all of it is there at '+f/60)
      if(old!==undefined&&f/60>until+.02)assert(left<=old&&old-left<.35,a+': it goes at once, '+(old-left)+' at '+f/60)
      old=left
    }
    assert(old<.02,a+': '+old+' is left of it at its last picture')
  }
})
