// The hosted cut consists only of the entry page and its public dependencies.
// The original filename stays in the URL for the player, browser and logs.
const types={
  html:'text/html; charset=utf-8',txt:'text/plain; charset=utf-8',
  js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',png:'image/png',
  svg:'image/svg+xml',otf:'font/otf',woff2:'font/woff2',m4a:'audio/mp4',mp4:'video/mp4'
}
export function asset(path){
  const match=/^\/film\/([a-f0-9]{64})\/((?:[a-z]+\/)?[\w-]+\.([a-z0-9]+))$/.exec(path)
  if(!match||!Object.hasOwn(types,match[3]))return
  const [,hash,name,ext]=match
  if(ext==='html'&&name!=='index.html')return
  return {hash,name,type:types[ext],key:path.slice(1)}
}
