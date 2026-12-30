import {defineConfig,type Plugin} from 'vite'
// Every part of three.js that the film uses. The development server keeps them bundled. One that it
// only finds halfway through a visit makes it bundle them again, and the scenes that load after that
// get a second three.js, which doesn't know the textures of the first: their panes stay empty.
const three=['three','three/examples/jsm/geometries/RoundedBoxGeometry.js','three/examples/jsm/libs/fflate.module.js','three/examples/jsm/utils/BufferGeometryUtils.js']
// The server looks through the film's own pages for more packages. It would otherwise read every .html
// here, templates and finished films included, and stop at the first that isn't a page yet.
const pages=['*.html','!AATF-*.html']
const one:Plugin={name:'one-three',apply:'serve',
  // Tests that open no page say noDiscovery and need none of it.
  config:c=>c.optimizeDeps?.noDiscovery?undefined:{optimizeDeps:{include:three,...!c.optimizeDeps?.entries&&{entries:pages}}},
  // The tools draw with a server that never reloads the page. Should a second three.js be asked for
  // there after all, no picture may come of it.
  configureServer(server){
    if(server.config.server.hmr!==false)return
    let first:string|undefined
    server.middlewares.use((request,_,next)=>{
      const version=/\/deps\/three\.js\?v=(\w+)/.exec(request.url??'')?.[1]
      if(version&&version!==(first??=version)){
        console.error('three.js was loaded twice, so some pictures would be wrong. Start again.')
        process.exit(1)
      }
      next()
    })
  }}
export default defineConfig({
  base: './',
  plugins:[one],
  build:{target:'es2022',assetsInlineLimit:0,chunkSizeWarningLimit:950,rollupOptions:{output:{inlineDynamicImports:true}}},
  server:{fs:{deny:['.env','.env.*','**/.git/**','**/working/**','**/art/briefs/**']}}
})
