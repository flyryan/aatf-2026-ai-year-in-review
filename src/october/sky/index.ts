export {satellite} from './launch.ts'
export {aurora} from './aurora.ts'
export {voyage as storm,voyage as ultraviolet,voyage as books,voyage as physics} from './voyage.ts'

const storm=['sky-gulf','cyclone','sky-starlight','sky-dome']
export const assets:Record<string,string[]>={
  satellite:['city','ward','shackle','nightwatch','earth','sky-booster','sky-catcher'],
  storm,
  ultraviolet:[...storm,'sky-study','sky-bindings'],
  books:['sky-starlight','sky-dome','sky-study','sky-bindings'],
  physics:['sky-study','sky-bindings'],
  aurora:['sky-fjord','sky-catcher'],
}
