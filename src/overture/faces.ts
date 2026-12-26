// What devices have themselves, for a typeface of the film that never comes. The size, in percent,
// keeps the lines from getting wider than in our own: a narrower one only leaves room. The first
// name that the device knows is taken. Both its names are there, because some only know one.
const plain=['Arial','ArialMT','Liberation Sans','Roboto','Helvetica Neue']
const heavy=['Arial Bold','Arial-BoldMT','Liberation Sans Bold','Helvetica Neue Bold','HelveticaNeue-Bold','Roboto Bold','Roboto-Bold','Roboto']
const stand:Record<string,readonly [size:number,names:readonly string[],weight?:string][]>={
  Gotham:[[97,heavy]],
  Work:[[100,plain,'100 599'],[97,heavy,'600 900']],
  Jet:[[99,['Menlo Bold','Menlo-Bold','Consolas Bold','Consolas-Bold','Liberation Mono Bold','DejaVu Sans Mono Bold','DejaVuSansMono-Bold','Droid Sans Mono']]],
  Caveat:[[69,['Bradley Hand Bold','BradleyHandITCTT-Bold','Segoe Print Bold','SegoePrint-Bold','Segoe Print','SegoePrint','Ink Free','InkFree','Liberation Sans Italic','Roboto Italic','Roboto-Italic','Arial Italic','Arial-ItalicMT']]],
  Newsreader:[[95,['Georgia','Liberation Serif','Noto Serif','NotoSerif','Times New Roman','TimesNewRomanPSMT']]]
}
// How wide the longest handwritten lines are in our own, in ems. The hands of the devices differ too
// much for one size: none of these may get wider, and the film measures that before it writes.
export const hand:Record<string,Record<string,number>>={
  Caveat:{'All right, now make it stop.':9.2,'and leave it free to roam.':8.59,'Now put a house on top,':8.19,'so it looks like home.':6.89}
}
export const local=(family:string)=>(stand[family]??[]).flatMap(([,names])=>names).map(n=>`local("${n}")`).join()
export const near=(family:string,own:string,most=100)=>(stand[family]??[]).map(([size,names,weight=own])=>
  `@font-face{font-family:${family};font-weight:${weight};size-adjust:${Math.min(size,most)}%;src:${names.map(n=>`local("${n}")`)}}`)
