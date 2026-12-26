import {assets} from './paint.ts'
import {loadCels,lettering,streaming} from './stream.ts'

export async function loadArt(){
  const fonts=lettering(['900 36px Gotham','700 20px Gotham','600 16px Jet','500 16px Work'])
  const images=await loadCels('overture',assets)
  if(!streaming)await fonts
  return images
}
