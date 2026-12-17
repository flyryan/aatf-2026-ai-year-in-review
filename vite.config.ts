import {defineConfig} from 'vite'
export default defineConfig({
  base: './',
  build:{target:'es2022',assetsInlineLimit:0,chunkSizeWarningLimit:950,rollupOptions:{output:{inlineDynamicImports:true}}},
  server:{fs:{deny:['.env','.env.*','**/.git/**','**/working/**','**/art/briefs/**']}}
})
