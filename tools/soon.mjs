// The hosted page names three things itself that the script would only ask for later or can't
// do yet: the few lines that hear an early press on Play, the one typeface that the page
// doesn't show and Play waits for, and the sound, whose head comes while the cover stands.
// src/previously/ahead.ts fetches what follows.
export function soon(page,sound,early){
  const put=(a,b)=>{
    if(page.split(a).length!==2)throw Error('Expected one '+a+' in the page')
    page=page.replace(a,()=>b)
  }
  put('<script type="module"',`<script defer fetchpriority="high" src="./${early}"></script>
  <script type="module"`)
  put('</body>',`  <link rel="preload" as="font" type="font/woff2" crossorigin href="./fonts/work.woff2">
  <audio id="soundtrack" preload="metadata" src="./${sound}"></audio>
</body>`)
  return page
}
