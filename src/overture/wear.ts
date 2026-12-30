// Gives the page, or a room inside it, the styles that a script brings along.
function made(style:string){
  try{
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(style)
    return sheet
  }catch{return undefined}
}
// Safari before 16.4 can't make a sheet. The site allows no style element that a script writes,
// but it does allow more rules in a sheet of its own, and one rule can hold all.
const whole=(style:string)=>'@media all{'+style+'}'

// Single rules come as a list, where one of them may not stand inside another. What this gives back
// takes the styles away again.
export function wear(style:string|string[]){
  const list=typeof style==='string'?[whole(style)]:style,sheet=made(typeof style==='string'?style:style.join(''))
  if(sheet){
    document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet]
    return ()=>{document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==sheet)}
  }
  for(const sheet of [...document.styleSheets].reverse())try{
    const own=list.map(rule=>sheet.cssRules[sheet.insertRule(rule,sheet.cssRules.length)])
    return ()=>{for(const rule of own)sheet.deleteRule([...sheet.cssRules].indexOf(rule))}
  }catch{/* This one isn't loaded yet. */}
  throw Error('No sheet for the styles')
}

// Styles that are made now and put on later. They have to come last: a sheet before others, like a link
// in the page, seems to have Safari work out all rules anew, for a seventh of a second after a long play.
// So nothing in them may need to give way to a sheet that is there already. Where a sheet can't be
// made, or a style names a file beside it, there is nothing to put on.
export function laid(style:string){
  const sheet=/url\(|@import/i.test(style)?undefined:made(style)
  return sheet&&(()=>{document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet]})
}

// A room is a shadow root. Dress it after its content is there, every time that is written anew.
export function outfit(style:string){
  const sheet=made(style)
  return (root:ShadowRoot)=>{
    if(sheet){root.adoptedStyleSheets=[sheet];return}
    const page=document.querySelector<HTMLLinkElement>('link[rel=stylesheet]')
    if(!page){
      // The offline file has its styles written in it, and nothing against one more.
      const own=document.createElement('style')
      own.textContent=style
      root.prepend(own)
      return
    }
    // The room borrows the page's stylesheet, which is here already, and puts its own in there.
    const link=document.createElement('link'),host=root.host as HTMLElement
    link.rel='stylesheet';link.href=page.href
    host.style.opacity='0'
    link.onload=()=>{
      const rules=link.sheet
      // Somebody has left the room already.
      if(!rules)return
      while(rules.cssRules.length)rules.deleteRule(0)
      rules.insertRule(whole(style),0)
      host.style.opacity=''
    }
    link.onerror=()=>{host.style.opacity=''}
    root.prepend(link)
  }
}
