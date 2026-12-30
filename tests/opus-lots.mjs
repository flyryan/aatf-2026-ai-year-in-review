import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

test('no cottage goes up around the camera',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
  try{
    const load=name=>server.ssrLoadModule('/src/opus/'+name+'.ts')
    const {view}=await load('shots'),{lots,cottages}=await load('town'),{ground}=await load('land')
    for(const shape of [2.16,16/9,1.42,1.21,.75,.46])for(let b=45;b<139;b+=1/24){
      const {eye,lot}=view(b,shape).view
      cottages.forEach(({w,d,h,peak},i)=>{
        // When it starts to rise, as in stage.ts.
        if(i===lot||b<(shape<1.2?47.25+.3*i:44.85+.42*i))return
        const [x,z,turn]=lots.row[i],c=Math.cos(turn),s=Math.sin(turn),u=eye.x-x,v=eye.z-z
        const out=[Math.abs(u*c-v*s)-w/2,Math.abs(u*s+v*c)-d/2,eye.y-ground(x,z)-h-peak]
        assert.ok(Math.hypot(...out.map(n=>Math.max(0,n)))>.6,`beat ${b.toFixed(2)}, shape ${shape.toFixed(2)}: the camera stands in cottage ${i}`)
      })
    }
  }finally{await server.close()}
})
