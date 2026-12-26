// How much faster than normal somebody watches, 1 at least. Whatever is prepared ahead has
// that much less time and begins earlier.
export const hurry=()=>typeof document==='undefined'?1:Math.max(1,Number(document.body?.dataset?.rate)||1)
