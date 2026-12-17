// Offline authoring only. One explicit named job. No network during builds.
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {parseEnv} from 'node:util'
import sharp from 'sharp'
const model = 'google/gemini-nano-banana-3'
const name=process.argv[2]
if (!/^[a-z][a-z0-9-]+$/.test(name||'')) throw new Error('Provide a brief name.')
const spec=JSON.parse(await readFile('art/briefs/'+name+'.json','utf8'))
const out=process.argv.includes('--stage')?'working/art-review':'public/art'
const characterRule="For any depiction of Skunky, keep the canonical bare muzzle. Never show teeth, white triangles, fangs, canines or a toothy grin. An open mouth has a dark interior with only a small pink tongue. Keep his ears bare unless the action specifically requires a headset."
const apiKey=process.env.OPENROUTER_API_KEY || (process.env.REVIEW_ENV_FILE && parseEnv(await readFile(process.env.REVIEW_ENV_FILE,'utf8')).OPENROUTER_API_KEY)
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY or REVIEW_ENV_FILE.')
for (const dir of ['working/masters','working/qa',out]) await mkdir(dir,{recursive:true})
const target='working/masters/'+name
if (await stat(target+'.png').catch(()=>null)) throw new Error('Master already exists for '+name)
const refs=await Promise.all(spec.refs.map(async file=>{
 if(!/^(reference|masters)\/[\w-]+\.(jpg|png|webp)$/.test(file))throw new Error('Invalid reference path')
 const bytes=await readFile('working/'+file)
 const {format}=await sharp(bytes).metadata()
 return {type:'image_url',image_url:{url:'data:image/'+format+';base64,'+bytes.toString('base64')}}
}))
const body={model,prompt:spec.prompt+'\n\n'+characterRule,aspect_ratio:spec.ratio,resolution:spec.resolution||'1K',background:spec.transparent?'transparent':'opaque',input_references:refs}
console.log('Starting',name,model,body.resolution,body.aspect_ratio)
const response=await fetch('https://openrouter.ai/api/v1/images',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(300000)})
const res=await response.json()
if(!response.ok || !res.data?.[0]?.b64_json) throw new Error('OpenRouter '+response.status+': '+(res.error?.message?.slice(0,300)||'Image missing'))
if(res.model && !res.model.startsWith(model)) throw new Error('Unexpected model '+res.model)
const image=Buffer.from(res.data[0].b64_json,'base64')
const metadata=await sharp(image).metadata()
const provenance={model,provider:'OpenRouter',name,width:metadata.width,height:metadata.height,alpha:metadata.hasAlpha,usage:res.usage,sha256:createHash('sha256').update(image).digest('hex')}
await writeFile(target+'.png',image,{flag:'wx'})
await writeFile(target+'.json',JSON.stringify(provenance,null,2))
console.log(name,provenance)
await sharp(image).resize({width:spec.width||2048,withoutEnlargement:true}).webp({quality:91,alphaQuality:100,effort:5}).toFile(out+'/'+name+'.webp')
await sharp(image).resize({width:1000,height:820,fit:'inside'}).webp({quality:87}).toFile('working/qa/'+name+'.webp')

