import {openScore} from './view.ts'

async function bytes(key:string){
  const source=document.getElementById(key)!
  const raw=atob(source.textContent!)
  source.remove()
  const data=new Uint8Array(raw.length)
  for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i)
  return data.buffer
}

openScore(document,JSON.parse(document.getElementById('melody')!.textContent!),bytes)
