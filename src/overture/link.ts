// The second of the film that a link leads to: "#t=1213", or what "#play&t=1213" on AI News Daily
// said before the address forgot it (early.js).
export const leadsTo=(hash=location.hash)=>new URLSearchParams(hash.slice(1)).get('t')??document.getElementById('start')?.dataset?.at??null
