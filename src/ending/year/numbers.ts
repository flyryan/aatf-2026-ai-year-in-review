import book from '../../../art/ending/year/windows.json' with {type:'json'}

// Every number that `year` and `names` show, in one place. The film still grows
// until the last news of December is in.
//
// By hand, on the day of the release:
export const film={
  // The film without its ending, in whole minutes, and how long it took.
  long:'31 minutes',when:'on the eighth day',
  // The opening, and how soon it was live.
  first:'52 seconds',live:'seven hours'
}
// Counted: the editions are the covers in public/days/. To renew them, after
// tools/archive.mjs has fetched the new days:
//   node art/ending/year/film.mjs      one picture for each second of the film
//   node art/ending/year/windows.mjs   packs covers and seconds, counts them
// The six large covers in the first street are chosen by hand in city.ts (near),
// and cut by art/ending/year/near.mjs. There is room for 375 covers and for
// 1950 seconds of film.
export const editions=book.days.length
export const december=book.days.filter(d=>d.startsWith('12')).length
