import {resource} from '../overture/film.ts'
import type {April} from '../april/reel.ts'

const names=['workbench','portrait-bench','board','cheek','grasp','hall','memphis','empty-keys','typing-room',
  'print','study','nightdesk','teleprinter','bell','astronomy'] as const
export type Plates=Record<typeof names[number],HTMLImageElement>
export type Art=Plates&April['newsroom']
export const mayArt=async()=>{
  const images={} as Plates
  await Promise.all(names.map(async name=>{
    const im=new Image()
    im.src=resource('may/'+name+'.webp')
    await im.decode()
    images[name]=im
  }))
  return images
}
