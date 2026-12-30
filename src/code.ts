// Where the film's code can be read. If this is empty, nothing links to it: neither the end
// screen (ending/after) nor the view of a picture being drawn (overture/drawing/show.ts).
export const code:string='https://github.com/flyryan/aatf-2026-ai-year-in-review'
export const away='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18L18 6M9 6h9v9"/></svg>'
export const link=(says:string)=>code&&`<a data-code href="${code}" target="_blank" rel="noopener noreferrer">${says}${away}<span class="sr"> (opens in a new tab)</span></a>`
