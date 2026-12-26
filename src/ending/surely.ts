import {decode,fetched,single,streaming} from '../overture/stream.ts'

// What a part of the ending can't be built without. If it is lost on its way, it is asked for once
// more at once. After that it waits until the film stops for it or somebody presses Play (reel.ts),
// so a broken line isn't asked again and again. The promise stays open until it is there. What falls
// silent without an error is asked for again by the press alone (stream.ts).
const capture=typeof location!=='undefined'&&new URLSearchParams(location.search).has('capture')
const waiting=()=>document.getElementById('screen')?.getAttribute('aria-busy')==='true'
// A file as one piece, for whoever asks again after an error itself.
export async function whole(url:string){
  const pieces:Uint8Array<ArrayBuffer>[]=[],type=await fetched(url,waiting,pieces)
  return new Blob(pieces,{type})
}
export class Surely{
  private readonly lost=new Set<()=>void>()
  private gone=false
  async ask<T>(get:()=>Promise<T>):Promise<T>{
    for(let first=true;;first=false)try{return await get()}catch(e){
      // Whoever takes single pictures wants to hear of it.
      if(!streaming||capture||this.gone)throw e
      if(!first)await new Promise<void>(go=>this.lost.add(go))
    }
  }
  // A picture of the film, one from its own address, and any other file.
  decode(image:HTMLImageElement){return this.ask(()=>decode(image))}
  async picture(url:string){const image=single(url);await this.decode(image);return image}
  file(url:string){return this.ask(()=>whole(url))}
  get missing(){return this.lost.size>0}
  again(){for(const go of [...this.lost]){this.lost.delete(go);go()}}
  // What it was for has been cleared away, perhaps half built.
  close(){this.gone=true;this.lost.clear()}
}
