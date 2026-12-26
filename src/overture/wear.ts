// Gives the page the styles that a script brings along.
export function wear(style:string){
  try{
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(style)
    document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet]
  }catch{
    // Safari before 16.4 can't make a sheet. The site allows no style element that a script
    // writes, but it does allow one more rule in a sheet of its own, and one rule can hold all.
    for(const sheet of [...document.styleSheets].reverse())try{
      sheet.insertRule('@media all{'+style+'}',sheet.cssRules.length)
      return
    }catch{/* This one isn't loaded yet. */}
    throw Error('No sheet for the styles')
  }
}
