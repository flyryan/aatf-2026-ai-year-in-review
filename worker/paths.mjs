// The hosted cut consists only of the entry page and its public dependencies.
// The original filename stays in the URL for the player, browser and logs.
const types={
  html:'text/html; charset=utf-8',txt:'text/plain; charset=utf-8',
  js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',png:'image/png',
  svg:'image/svg+xml',otf:'font/otf',woff2:'font/woff2',m4a:'audio/mp4',mp4:'video/mp4'
}
// The page once more, packed with Brotli when the release is made. Its name is one
// that every Worker so far lets in.
export const packedPage='index-br.txt'
// Check the same allowlist before reading a local file and before serving it.
// Only November's two artwork folders need an extra level of nesting.
export function filmType(name){
  const ext=/^(?:[a-z]+\/)?[\w-]+\.([a-z0-9]+)$/.exec(name)?.[1]??
    /^november\/(?:workshop|finale)\/[\w-]+\.(avif|webp)$/.exec(name)?.[1]
  if(!ext||!Object.hasOwn(types,ext))return
  if(ext==='html'&&name!=='index.html')return
  return types[ext]
}
export function asset(path){
  const match=/^\/film\/([a-f0-9]{64})\/(.+)$/.exec(path)
  if(!match)return
  const [,hash,name]=match,type=filmType(name)
  if(type)return {hash,name,type,key:path.slice(1)}
}
