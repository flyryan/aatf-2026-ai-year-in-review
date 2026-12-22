export {satellite} from './launch.ts'
export {aurora} from './aurora.ts'
export {voyage as storm,voyage as ultraviolet,voyage as monitor,voyage as physics} from './voyage.ts'

const storm=['sky-gulf','cyclone','sky-starlight','sky-dome']
const instrument=['sky-relay','sky-sentry','sky-bindings']
export const assets:Record<string,string[]>={
  satellite:['city','ward','nightwatch','earth','sky-booster','sky-catcher'],
  storm,
  ultraviolet:[...storm,'sky-study',...instrument],
  monitor:['sky-starlight','sky-dome','sky-study',...instrument],
  physics:['sky-study',...instrument],
  aurora:['sky-fjord','sky-catcher'],
}
