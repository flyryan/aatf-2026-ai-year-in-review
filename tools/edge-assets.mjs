import {readdirSync,statSync,writeFileSync} from 'node:fs'
import {join,relative} from 'node:path'

// A Worker rollout takes the built site along as static assets. Cloudflare turns the whole
// upload down if one file is larger than this. The film's sound is, and viewers get it from
// the release bucket, so wrangler is told to leave it out.
const most=25*1024*1024,out=['audio/']
export function edgeAssets(root){
  writeFileSync(join(root,'.assetsignore'),out.map(dir=>'/'+dir+'\n').join(''))
  const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>relative(root,join(f.parentPath,f.name)))
  const large=files.filter(f=>!out.some(dir=>f.startsWith(dir))&&statSync(join(root,f)).size>most)
  if(large.length)throw Error('Too large for Cloudflare’s static assets (25 MiB): '+large.join(', '))
}
