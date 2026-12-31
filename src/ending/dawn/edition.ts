import edition from './edition.json' with {type:'json'}

// What the old monitor shows on New Year's morning. edition.json chooses: until the
// first edition of the year is out, "waiting", the test card. After that the edition, as the site looks in a browser:
//   {"shows":"edition","date":"January 1, 2027","cover":"ending/dawn/edition.webp"}
// art/ending/dawn/edition.mjs writes it and says what comes next.
export type Edition={shows:'waiting'}|{shows:'edition',date:string,headline?:string,cover:string}
export const today=edition as Edition
// Every picture of the morning. Wide and upright each have their own.
export const pictures:readonly string[]=[...['wide','tall'].flatMap(k=>['','-blue','-fill','-him','-light-0','-light-1','-light-2'].map(n=>'ending/dawn/'+k+n+'.webp')),
  today.shows==='waiting'?'ending/dawn/town.webp':today.cover]
