// Offline authoring only: one named brief, one painting, one receipt.
//   node art/ending/dawn/paint.mjs NAME [NAME ...]
// The key comes from OPENROUTER_API_KEY or the file named by REVIEW_ENV_FILE.
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {parseEnv} from 'node:util'
import sharp from 'sharp'
const model='google/gemini-nano-banana-3'
const key=process.env.OPENROUTER_API_KEY||parseEnv(await readFile(process.env.REVIEW_ENV_FILE,'utf8')).OPENROUTER_API_KEY
const masters='working/ending/build/dawn3/masters/'
await mkdir(masters,{recursive:true})
const rule='For any depiction of Skunky, keep the canonical bare muzzle. Never show teeth, white triangles, fangs, canines or a toothy grin. Keep his ears bare.'
async function paint(name){
  const spec=JSON.parse(await readFile((process.env.BRIEFS||'art/ending/dawn/briefs/')+name.replace(/-\d$/,'')+'.json','utf8'))
  const target=masters+name
  if(await stat(target+'.png').catch(()=>null)){console.log(name,'exists');return}
  const refs=await Promise.all(spec.refs.map(async file=>{
    // Four opaque megapixels as PNG are more than one request may hold.
    const {hasAlpha}=await sharp(file).metadata()
    const bytes=await (hasAlpha?sharp(file).png():sharp(file).jpeg({quality:96,chromaSubsampling:'4:4:4'})).toBuffer()
    return {type:'image_url',image_url:{url:'data:image/'+(hasAlpha?'png':'jpeg')+';base64,'+bytes.toString('base64')}}
  }))
  const body={model,prompt:spec.prompt+'\n\n'+rule,aspect_ratio:spec.ratio,resolution:spec.resolution||'2K',background:spec.transparent?'transparent':'opaque',input_references:refs}
  const response=await fetch('https://openrouter.ai/api/v1/images',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(300000)})
  const res=await response.json()
  if(!response.ok||!res.data?.[0]?.b64_json){console.log(name,'FAILED',response.status,res.error?.message?.slice(0,300));return}
  const image=Buffer.from(res.data[0].b64_json,'base64')
  const {width,height,hasAlpha}=await sharp(image).metadata()
  await writeFile(target+'.png',image,{flag:'wx'})
  await writeFile(target+'.json',JSON.stringify({model,provider:'OpenRouter',name,width,height,alpha:hasAlpha,cost:res.usage?.cost,sha256:createHash('sha256').update(image).digest('hex')},null,2))
  console.log(name,width,height,hasAlpha,res.usage?.cost)
}
await Promise.all(process.argv.slice(2).map(name=>paint(name).catch(e=>console.log(name,e.message))))
