import layers from '../../art/riemann/layers.json' with {type:'json'}
import {lettering,loadCels,streaming} from '../overture/stream.ts'

// Keep the shot's resources independent of the rest of November. The
// standalone cut can also be played and captured offline on its own.
export const images=[...layers.backgrounds,...layers.overlays]
export type Art=Record<string, HTMLImageElement>
export async function loadArt(){
  const fonts=Promise.all(['900 36px Gotham','700 20px Gotham','600 16px Jet','500 16px Work'].map(s=>document.fonts.load(s)))
  lettering(fonts)
  const [plates,dome]=await Promise.all([loadCels('riemann',images),loadCels('october',['vault'])])
  if(!streaming)await fonts
  return {...plates,...dome}
}
