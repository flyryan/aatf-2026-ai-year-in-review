import {defineConfig} from 'vite'
// The behind-the-scenes page: https://flyryan.github.io/aatf-2026-ai-year-in-review/
export default defineConfig({
  root:'behind',
  base:'/aatf-2026-ai-year-in-review/',
  build:{target:'es2022',outDir:'../dist/behind',emptyOutDir:true,assetsInlineLimit:0},
})
