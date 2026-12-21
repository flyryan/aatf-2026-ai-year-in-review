// Return to the objects from the earlier chapters. Adjacent entries include
// the assets on both sides of every moving cut, even on a cold seek.
export const assets:Record<string,string[]>={
  january:['plaster'],march:['board'],june:['chip'],'november/finale':['switchboard'],
  october:['vault','desk','exchange'],
  riemann:['oak','sidereal','arch','quay','pane']
}
const tray=['board','plaster'],office=['desk','oak','switchboard']
export const shots:Record<number,string[]>={
  60:['vault','desk','chip','oak'],63:['vault','chip',...office],67:[...office,'sidereal'],
  73:['oak','sidereal',...tray],81:['sidereal',...tray,'vault'],
  91:[...tray,'vault','chip'],95:['vault','chip','exchange'],
  100:['chip','exchange','arch','quay','pane'],285:['desk','switchboard']
}
