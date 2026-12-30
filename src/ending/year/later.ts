// What came after the first full cut, as windows of the last tower.
//
// `noted` are the windows whose eight seconds had a note from Ryan on December 24, counted from
// the water up: his 22 notes on the film of that morning. They go dark, and light up again with
// the same moment as the film shows it now. Above them stand seconds that the first full cut did
// not have. The pictures of both, in this order, are on public/ending/year/later.avif. To draw
// them again, when the film has changed:
//   node --experimental-strip-types art/ending/year/later.mjs
export const noted=[5,10,12,23,45,51,60,61,70,73,76,109,118,137,145,171,201,211,215,219,223,225] as const
// How many windows of new seconds the sheet has.
export const fresh=26
export const cell={w:128,h:72,g:4,across:9} as const
export const cells=noted.length+fresh,down=Math.ceil(cells/cell.across)
export const size=[cell.across*(cell.w+2*cell.g),down*(cell.h+2*cell.g)] as const
