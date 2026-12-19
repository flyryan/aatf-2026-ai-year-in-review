// The head turns a little less than the body. Ink each view on the same
// camera arc as the coat. The mouth, lashes and white tufts need their own
// silhouettes as the lens clears the far cheek. Projecting a single profile
// onto a sphere folds those details across his nose.
//
// Drawings measured in a 360-unit square from september-portrait, the
// september-inbetweens study and the witness painting in its bind pose.
// Run with --bake to publish the atlas, without for a contact sheet.
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {smooth as ease} from '../src/stage/math.ts'
import {portraitSheet,profileEye} from '../src/september/pose.ts'

const root=fileURLToPath(new URL('../',import.meta.url))
const poses=[0,.29,.47,.714,1]
const num=/-?(?:\d*\.)?\d+/g
const ink='#181318'
const fixed=x=>Number(x.toFixed(3))

// Use one-sided slopes at the ends. Inside the arc, set the tangent to
// zero at each extremum so even a tiny eyelid cannot fold over itself.
function tween(angle){
  const j=Math.max(0,poses.findIndex(a=>a>=angle)-1)
  const dt=poses[j+1]-poses[j],p=(angle-poses[j])/dt
  function value(...a){
    const slope=i=>(a[i+1]-a[i])/(poses[i+1]-poses[i])
    const smooth=(x,y)=>x*y>0?2*x*y/(x+y):0
    const d=slope(j),l=j?smooth(slope(j-1),d):d,r=j<poses.length-2?smooth(d,slope(j+1)):d
    return fixed(a[j]+dt*(p*p*(3-2*p)*d+p*(1-p)*(l*(1-p)-r*p)))
  }
  function trace(...keys){
    const points=keys.map(s=>s.match(num).map(Number))
    if(keys.length!==poses.length||keys.some(s=>s.replace(num,'')!==keys[0].replace(num,'')))throw Error('Check the strokes at '+keys[0])
    let n=0
    return keys[0].replace(num,()=>{const i=n++;return String(value(...points.map(row=>row[i])))})
  }
  return {value,trace}
}

function portrait(angle,pixels){
  const {value:v,trace}=tween(angle)
  const side=ease(.4,.68,angle),back=ease(.68,1,angle)
  const marks=[],defs=[]
  function path(d,fill,width=0,stroke=ink,opacity=1){
    marks.push(`<path d="${d}" fill="${fill}" stroke="${width?stroke:'none'}" stroke-width="${width}" opacity="${opacity}"/>`)
  }
  function oval(x,y,rx,ry,fill,stroke='none',width=0,rot=0){
    marks.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" transform="rotate(${rot} ${x} ${y})"/>`)
  }
  function start(transform='',opacity=1){marks.push(`<g transform="${transform}" opacity="${opacity}">`)}
  function clip(d){
    const id='c'+defs.length
    defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`)
    marks.push(`<g clip-path="url(#${id})">`)
  }
  function end(){marks.push('</g>')}
  function grad(stops,attribute='x2="0" y2="1"',type='linearGradient'){
    const id='g'+defs.length
    const colors=stops.split(' ')
    defs.push(`<${type} id="${id}" ${attribute}>`+colors.map((color,i)=>
      `<stop offset="${i/(colors.length-1)}" stop-color="#${color}"/>`).join('')+`</${type}>`)
    return 'url(#'+id+')'
  }
  const warm=grad('6f5944 473b32 302b2b 22212b 191822','cx=".34" cy=".28" r=".75"','radialGradient')
  const earTone=grad('71563c 3b302b 282228 211f27')
  const blade=grad('fff6dc fffbed f9efdc d7cbbd b6b0af 8d8990','x1=".35" x2=".95" y2=".64"')
  const plush=grad('fffbeb fff8e6 f8eed9 ecdccd d0c2b6 b1aaab','cx=".36" cy=".32" r=".7"','radialGradient')
  function ear(x,y,w,h,turn,side=1){
    start(`translate(${x} ${y}) rotate(${turn}) scale(${w/31*side} ${h/37})`)
    path('M-29 -2C-29 -36 6 -50 23 -27C41 -2 27 35 6 36Q-31 38 -29 -2Z',earTone,3.4)
    path('M-12 -29Q10 -44 24 -20Q7 -38 -12 -29','#b5a086')
    path('M-21 -1C-15 -37 24 -33 21 1Q19 25 -2 27L2 21L-7 20Q6 6 -2 10L-11 14Q1 -5 -21 -1Z',grad('241c23 403138 785446 a4775e'),2.4)
    path('M-4 18Q4 -5 12 -7Q20 3 10 17Q0 24 0 19Z','#d9a377',0,ink,.3)
    end()
  }

  // The far ear passes behind the skull before reappearing behind the stripe.
  ear(v(76,91,95,177,255),v(110,111,116,116,121),v(30,24,20,20,21),37,-19,-1)
  oval(v(192,227,229,234,272),v(135,135,135,125,110),28,39,earTone,ink,3,-14)
  const skull=trace(
    'M52 211 C76 189 63 141 102 107 C139 76 214 63 264 115 C296 145 283 186 312 201 Q327 220 312 249 Q288 299 201 300 Q96 326 52 211Z',
    'M51 211 C80 197 53 150 95 110 C132 73 218 55 264 101 C302 140 284 169 317 196 Q327 225 308 249 Q286 291 198 304 Q90 322 51 211Z',
    'M51 212 C73 201 53 151 94 111 C134 73 212 55 265 99 C301 127 286 169 324 199 Q332 220 315 249 Q281 296 192 307 Q90 320 51 212Z',
    'M61 224 C96 214 70 159 112 117 C161 66 226 56 271 107 C306 147 294 198 321 214 Q315 219 309 213 Q288 307 185 307 Q104 325 72 224Z',
    'M75 224 C87 205 65 155 112 108 C161 61 234 52 277 107 C302 139 304 171 324 185 Q318 189 311 185 Q322 273 177 316 Q86 314 75 224Z')
  path(skull,warm,3.6)
  path(trace(
    'M181 115 Q237 115 252 164 Q248 153 239 151 Q256 171 253 193 Q260 189 271 197 Q264 161 266 145 Q233 112 181 115Z',
    'M164 99 Q229 102 259 164 Q253 154 245 154 Q262 172 256 195 Q269 189 278 199 Q266 170 270 146 Q237 98 164 99Z',
    'M147 94 Q220 94 254 147 Q252 142 238 141 Q263 168 257 185 Q267 181 281 188 Q268 158 271 137 Q236 92 147 94Z',
    'M125 99 Q202 84 237 139 Q229 135 218 133 Q242 151 246 183 Q254 177 271 187 Q260 158 257 131 Q221 78 125 99Z',
    'M108 92 Q203 80 246 135 Q237 127 224 127 Q247 144 248 167 Q257 157 268 174 Q260 146 249 118 Q176 77 108 92Z'), '#918179',0,ink,.1)
  if(back>0){
    start('',back)
    path('M165 83Q290 58 307 171L297 162Q321 196 312 217L302 202Q304 240 281 265Q262 257 246 247Q215 143 165 83Z','#26242d',2.6)
    end()
  }

  // Cool stripe rolls over the nape and is joined to the crown. The near
  // ear travels over that stripe rather than changing texture as it turns.
  if(angle>.48){
    const k=ease(.48,1,angle)
    start('',ease(.48,.64,angle))
    clip(skull)
    start(`translate(${315-97*k} 74) scale(${k} 1)`)
    path('M-69 7Q83 -21 95 120L83 110Q98 143 88 167L83 154Q76 189 47 202Q25 177 32 130L23 145C22 73 -24 38 -69 7Z',grad('ede7dd d4ced0 bdb7bf 928990 6e6770'))
    path('M-29 14Q28 29 57 96L50 87Q68 121 63 143Q55 75 -29 14','#f0e9e2',0,ink,.33)
    path('M21 42Q66 76 81 130Q74 86 21 42','#f0e9e2',0,ink,.35)
    end()
    end()
    end()
  }

  // In front the far eye looks inward. The bridge of his nose occludes
  // the entire socket and then the far cheek. Keep the iris inside the lid.
  function eye(x,y,width,height,irisX,irisY,irisWidth,flip=false){
    const k=width/54,dy=height/64
    start(`translate(${x} ${y}) scale(${flip?-k:k} ${dy})`)
    const white=profileEye.path
    path('M-28 -18C-24 -48 15 -52 25 -18Q13 -37 -12 -28Z','#6c5545',0,ink,.2)
    path('M-23 -24Q-5 -52 17 -28Q-6 -47 -23 -24','#4b3b33')
    path(white,grad('adaaa9 f7f6ef fffcf7 fbf5e7'),2.3)
    clip(white)
    oval(irisX,irisY,irisWidth,20.5,grad('0b080c 100e12 211211 653719 a75c29'),ink,2.4)
    oval(irisX-.54,irisY-1.2,irisWidth*.67,14.1,'#100c10')
    oval(irisX+irisWidth*.37,irisY-9.3,Math.min(3.75,irisWidth*.32),4.2,'#fffee9','none',0,-22)
    oval(irisX+irisWidth*.57,irisY-2.4,1.35,1.61,'#fff0b6')
    end()
    path('M-25 -12Q-20 -38 6 -35C18 -34 21 -23 33 -30Q30 -22 24 -21Q24 -13 26 -8Q18 -29 2 -29Q-13 -31 -25 -12Z','#171317')
    path('M-23 -9Q-19 -30 -9 -31L-22 -34L-18 -30Z',ink,0,ink,.27+side*.73)
    end()
  }
  const farWidth=1-ease(.423,.525,angle)
  if(farWidth>0){
    clip(skull)
    const x=v(119,94,68,36,36),y=195
    const w=v(1,.68,.42,.22,.14)*farWidth
    start(`translate(${x} ${y}) scale(${w} 1)`)
    path('M-46 19C-63 -33 -21 -92 9 -76Q47 -56 46 32Q26 53 -4 55Z',grad('f5ebd7 fff9e9 faedd9 f5e3d0'))
    path('M-29 -44C-20 -69 4 -81 16 -60Q-10 -67 -29 -44Z','#201717',.85)
    end()
    eye(x,y,53*w,62,v(-10,-4.5,2,3,3),11,14,true)
    end()
  }
  const mask=trace(
    'M198 221 C192 191 200 125 235 116 C272 107 296 165 276 207 Q243 201 218 233Z',
    'M136 222 C148 161 143 131 184 116 C221 103 268 163 243 204 Q196 207 176 237Z',
    'M97 224 C107 166 115 128 150 117 C190 105 237 163 212 207 Q177 204 162 236Z',
    'M90 222 C96 156 116 119 139 118 C169 117 213 174 184 213 Q162 206 143 238Z',
    'M74 224 C81 190 77 125 100 140 C120 149 146 191 129 225 Q121 222 105 238Z')
  path(mask,grad('f1e9db fcf6e4 f9f4e7 f3e4cd'))
  clip(mask)
  path(mask,'none',6,'#716355',.13)
  end()
  path(trace(
    'M223 135 C224 116 252 120 265 147 Q248 127 223 135Z',
    'M180 135 C183 115 214 122 226 147 Q207 126 180 135Z',
    'M150 131 C156 111 188 122 199 144 Q175 124 150 131Z',
    'M122 133 C127 115 155 127 166 148 Q147 127 122 133Z',
    'M89 153 C95 132 114 150 120 167 Q102 142 89 153Z'),'#231a18',1.1)
  const near=profileEye
  eye(v(240,195,165,132,near.x),v(195,195,195,195,near.y),
    v(53,55,54,47,near.width),v(64,63,64,63,near.height),
    v(-10,-11,-12,-13,near.irisX),v(10,12,12.3,12.4,near.irisY),v(15,14,14,12,12))

  // Ink the contour of the tufts and jaw on the visible side. The outline
  // under the smile becomes the silhouette when the far cheek rolls away.
  const jaw=trace(
    'M39 204 Q52 202 63 192 Q70 188 84 205 Q92 211 95 211 Q139 219 154 227 Q181 216 204 228 Q227 211 266 208 Q295 190 323 204 L313 209 Q329 219 327 235 L317 227 Q326 245 311 264 L310 251 C298 294 237 299 212 313 Q174 328 151 311 Q128 303 107 298 Q80 290 68 281 C60 274 55 270 50 251 L49 263 Q35 249 43 227 L32 236 Q33 218 47 207Z',
    'M47 206 Q59 205 70 194 Q76 200 79 204 Q87 211 91 214 Q99 217 104 222 Q121 213 144 230 Q174 211 208 209 Q276 175 322 208 L307 206 Q324 218 319 246 L310 232 Q313 256 297 268 L299 254 C276 290 225 295 177 315 Q147 329 126 309 Q112 305 91 297 Q75 291 66 286 C55 280 49 275 47 255 L43 262 Q38 245 50 228 L39 235 Q40 223 54 210Z',
    'M52 222 Q61 220 65 209 Q63 209 72 217 Q76 220 79 221 Q82 221 85 222 Q94 216 115 230 Q155 208 190 209 Q267 175 322 212 L304 209 Q321 222 319 246 L310 234 Q312 255 297 268 L298 254 C273 291 214 299 164 315 Q132 327 112 308 Q100 300 88 294 Q80 289 78 286 C76 282 75 281 72 280 L61 276 Q51 267 47 256 L46 251 Q43 233 52 222Z',
    'M35 232 Q55 225 67 217 Q78 216 87 219 Q95 220 98 222 Q103 222 106 223 Q116 221 128 228 Q150 210 186 208 Q214 181 265 199 L252 201 Q280 202 289 220 L274 217 Q296 226 291 248 L281 236 C282 279 228 308 164 307 Q146 307 132 313 Q117 318 107 309 Q103 304 106 296 C107 290 108 283 103 277 L87 280 Q67 283 55 276 L51 273 Q37 265 32 252Z',
    'M43 231 Q63 226 71 216 Q78 215 81 221 Q85 224 89 224 Q93 226 93 226 Q93 229 94 230 Q114 222 125 222 Q148 210 165 216 L151 221 Q180 221 193 236 L181 233 Q199 244 200 263 L186 254 C191 293 154 307 136 310 Q128 311 117 312 Q105 312 98 305 Q97 302 101 296 C102 291 102 283 95 278 L84 280 Q71 280 62 275 L54 270 Q43 261 42 251Z')
  path(jaw,plush)
  clip(jaw)
  // Cold reflected light on the far rim with warm, broken brushwork inside.
  path(jaw,'none',16,'#69584d',.052)
  const curl=trace(
    'M277 208 Q305 194 331 205 Q311 203 307 212 Q327 213 333 246 Q320 231 314 230 Q322 259 302 286 L302 266 Q283 306 194 316 C244 295 285 271 287 239 L292 246 Q297 224 277 208Z',
    'M218 208 Q277 168 327 208 Q313 201 296 206 Q321 210 329 257 Q325 247 306 231 Q317 250 285 290 L289 270 Q254 299 166 322 C209 299 256 268 263 232 L270 244 Q272 209 218 208Z',
    'M199 207 Q264 166 326 211 Q312 205 285 210 Q317 216 324 262 Q322 249 305 233 Q317 258 280 292 L285 272 Q245 306 144 322 C219 297 253 256 252 229 L261 237 Q255 205 199 207Z',
    'M190 207 Q240 172 285 200 Q264 197 244 204 Q275 204 303 227 Q288 217 267 218 Q303 238 297 272 L281 249 Q288 300 143 316 C209 294 238 260 234 238 L242 243 Q228 217 190 207Z',
    'M128 225 Q163 198 178 213 Q160 219 152 221 Q187 219 202 237 Q193 235 177 232 Q211 253 201 272 L186 255 Q203 301 105 321 C132 306 156 285 156 261 L164 268 Q165 240 128 225Z')
  path(curl,grad('fceedb cfc8c4 bab6b6 9998a1'),0,ink,.73)
  path(curl,'none',4,'#d4c9b8',.22)
  path(curl,'none',1.6,'#eadfcd',.25)
  // Broken light along the temple, cheek tips and chin follows the
  // underlying angles. Keep the bright rim inside the silhouette.
  start(`translate(${v(269,252,243,199,132)} ${v(206,202,202,204,221)}) scale(${v(.95,1.14,1.26,1.36,.84)} 1)`,.54)
  path('M-6 6Q19 -3 31 -4Q19 -7 7 -4Q33 -9 57 8Q27 -6 -6 6','#fff8e2')
  path('M15 3Q37 14 50 27Q46 19 40 14Q59 23 64 35Q64 13 15 3','#faf3e3')
  path('M14 9Q35 26 34 51Q29 34 27 36Q35 49 19 60Q29 31 14 9','#fff8eb')
  path('M-66 109Q2 76 21 53Q7 82 -66 109','#f8ecdc')
  path('M27 24Q40 47 31 70Q52 39 27 24','#eddfd1')
  end()
  const faceX=v(180,117,81,54,58),faceY=v(241,241,241,241,238)
  start('',.25)
  oval(faceX,faceY,70,31,grad('fff9e7 fbf4e5 fbeeda','cx=".5" cy=".5" r=".65"','radialGradient'))
  end()
  end()
  const lip=trace(
    'M144 274 Q160 281 180 273 Q218 289 239 248 C217 284 205 307 180 307 Q158 307 144 274Z',
    'M113 274 Q127 282 146 280 Q175 280 198 248 C187 273 178 313 145 304 Q135 304 113 274Z',
    'M82 274 Q95 280 112 280 Q143 282 169 248 C160 273 145 313 115 304 Q105 302 82 274Z',
    'M102 278 Q105 277 108 274 Q127 266 142 248 C136 273 128 300 109 302 Q110 291 102 278Z',
    'M94 276 Q95 276 97 271 Q104 266 106 262 C114 273 111 293 98 301 Q104 285 94 276Z')
  path(lip,grad('221319 511c21 8a3436'),2.7)
  clip(lip)
  const tongueX=v(180,160,130,122,106)
  start(`translate(${tongueX} 303) rotate(${v(0,-30,-33,-42,-49)})`)
  path('M-34 -7Q-29 -22 -2 -15Q24 -20 37 -4V12H-34Z',grad('c46455 f38e7a ffad99'),1.55,'#681e25')
  path('M-11 -16Q-4 -17 1 -8Q1 -15 6 -16','#94342d')
  end()
  end()
  const cornerX=v(240,198,169,142,106),cornerY=v(248,248,248,248,262)
  function dimple(x,y,s){
    start(`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`)
    path('M-12 1Q-4 -8 16 3', 'none',7,'#816554',.22)
    path('M-11 -1Q2 -9 16 4Q4 1 -11 -1Z',ink,1.03)
    end()
  }
  dimple(cornerX,cornerY,v(1,1,1,1,.69))
  // Draw both lobes of the muzzle on one curve. After the nose clears
  // the outer cheek, the lower edge is the silhouette of this same curve.
  const corner=v(120,82,50,39,43)
  const recess=ease(.456,.535,angle)
  if(recess<1){
    // The split below the nose travels along the first arc of the lip.
    // Attaching the strokes here avoids two diverging lines at half turn.
    const [u,v0,x1,y1,x2,y2]=lip.match(num).map(Number)
    const p=ease(.012,.187,angle),q=1-p
    const x=p*p*u+2*p*q*x1+q*q*x2,y=p*p*v0+2*p*q*y1+q*q*y2
    path(`M${v(180,111,73,46,46)} 258 Q${x-1} 267 ${x} ${y} M${u} ${v0} Q${v(129,91,59,52,52)} ${266+ease(.126,.29,angle)*v(24,24,16,9,9)} ${corner} 249`, 'none',2.55,'#20151b',1-recess)
    dimple(corner,249,-v(1,.66,.3,.05,.05)*(1-recess))
  }
  const tip=jaw.indexOf('L'),point=jaw.substring(0,tip).trim().split(' ').slice(-2).join(' ')
  // A small line of warm shadow tucks the nose into the cheek, turning
  // into the actual edge of the snout once the far eye is hidden.
  if(side>0){
    const bridge=jaw.slice(0,jaw.indexOf('Q',jaw.indexOf('Q')+1))
    path(bridge,'none',2.4,ink,ease(.46,.55,angle))
  }
  path('M'+point+' '+jaw.slice(tip,-1)+' L'+jaw.slice(1,jaw.indexOf('Q')),'none',2.64)

  // The muzzle has a fixed bridge but the polished top of the nose turns
  // into silhouette. Its specular spot stays on the lit edge.
  const nose=trace(
    'M153 243 C153 224 206 225 207 243 C208 253 191 263 181 264 Q161 261 153 243Z',
    'M87 244 C88 227 136 229 137 244 C137 255 119 265 111 264 Q89 262 87 244Z',
    'M49 244 C51 226 96 229 96 244 C96 255 79 266 72 264 Q53 262 49 244Z',
    'M21 235 C20 221 54 221 53 234 C53 241 44 245 40 258 Q25 256 21 235Z',
    'M36 237 C37 227 52 225 54 230 C57 238 50 239 49 252 Q37 249 36 237Z')
  path(nose,grad('705341 433329 211a17 0d0d10 33231f'),2.85,'#151015')
  clip(nose)
  const highlight=v(180,106,69,34,43)
  const w=v(20,17,16,9,6),y=v(238,239,239,232,233)
  oval(highlight,y,w,w*.23,grad('f6d9ad 6c5240'), 'none',0,-3)
  oval(highlight-w*.2,y-.74,w*.55,w*.115,'#fae3c4')
  oval(v(199,130,89,47,52),v(253,255,255,249,244),6.73,3.62,'#110d0d','none',0,-38)
  end()
  ear(v(283,282,277,242,176),v(110,111,113,122,141),v(30,30,31,31,27),v(37,39,39,38,40),v(18,27,27,19,-7))
  const hair=trace(
    'M253 103 Q222 84 190 112 Q194 99 204 90 Q177 100 173 136 Q157 123 160 94 Q149 102 145 120 Q135 101 141 82 Q119 81 109 87 Q119 59 149 58 Q136 49 125 48 Q151 33 196 47 Q189 35 180 30 Q208 35 226 62 Q224 56 229 48 Q233 76 253 103Z',
    'M252 100 Q210 76 156 111 Q164 97 170 93 Q143 99 125 136 Q112 112 126 85 Q100 93 91 107 Q95 79 132 65 Q105 65 96 71 Q116 44 163 50 Q156 40 144 31 Q192 28 218 59 Q215 47 218 36 Q225 57 237 67 Q241 71 244 75 Q251 88 252 100Z',
    'M246 100 Q199 76 134 108 Q140 99 151 90 Q108 104 101 133 Q92 111 102 86 Q84 90 67 106 Q77 76 108 66 Q88 63 79 67 Q104 42 150 52 Q140 39 132 30 Q169 31 199 58 Q197 44 201 36 Q211 57 223 65 Q230 70 236 76 Q242 88 246 100Z',
    'M232 98 Q191 83 129 106 Q138 95 150 91 Q110 104 91 128 Q93 111 103 93 Q91 93 79 105 Q84 75 124 62 Q108 58 97 61 Q125 36 180 56 Q171 42 153 31 Q190 34 215 59 Q211 50 214 38 Q221 61 234 69 Q244 76 250 88 Q241 97 232 98Z',
    'M245 123 Q210 76 134 136 Q140 123 152 113 Q122 113 101 133 Q103 119 112 110 Q96 119 80 138 Q85 100 111 81 Q88 77 74 81 Q110 46 163 63 Q152 48 146 33 Q184 45 210 72 Q211 56 215 45 Q218 71 231 78 Q240 84 249 108 Q244 117 245 123Z')
  start('translate(0 4)',.34)
  path(hair,'#100c12')
  end()
  path(hair,blade,2.7)
  clip(hair)
  path(hair,'none',8,'#8e7f77',.18)
  start(`translate(${v(45,19,8,21,17)} ${v(1,0,0,0,20)})`)
  path('M61 116Q86 76 140 72L107 71Q126 63 191 78Q115 68 61 116','#fffdf3')
  path('M45 103Q91 30 176 66Q113 46 45 103','#fffffa')
  path('M97 150Q102 88 165 78Q123 85 97 150','#fffffe',0,ink,.96)
  path('M112 137Q125 91 179 76Q137 85 112 137','#fffdf3')
  path('M112 25Q162 35 178 74Q154 44 112 25','#e0cfb8',0,ink,.48)
  path('M54 79Q86 46 147 58Q86 42 54 79','#e4d8cb')
  path('M119 37Q168 39 193 77L174 65Q168 54 119 37','#fffcf1',0,ink,.94)
  path('M231 119Q189 82 150 83L171 85Q144 85 124 94Q164 74 231 119','#b2aab1',0,ink,.54)
  path('M215 84Q195 55 187 39Q183 58 215 84','#fffbeb',0,ink,.76)
  path('M223 118Q207 83 176 73L191 86L166 79Q189 89 223 118','#d8cbc0',0,ink,.65)
  end()
  end()
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="${pixels}" height="${pixels}" stroke-linejoin="round" stroke-linecap="round"><defs>${defs.join('')}</defs>${marks.join('')}</svg>`)
}

async function draw(bake){
  const {cols,rows,tile}=portraitSheet
  const width=bake?cols:4,count=bake?cols*rows:12,n=bake?tile:320
  const cels=[]
  for(let i=0;i<count;i++){
    const input=await sharp(portrait(i/(count-1),n*3)).resize(n,n).png().toBuffer()
    cels.push({input,left:i%width*n,top:Math.floor(i/width)*n})
  }
  const atlas=sharp({create:{width:width*n,height:count/width*n,channels:4,background:bake?'#0000':'#233846'}}).composite(cels)
  if(!bake){
    const dir=resolve(root,'working/qa/september/sculpt')
    await mkdir(dir,{recursive:true})
    await atlas.png().toFile(resolve(dir,'portrait-proof.png'))
    return
  }
  const {size}=await atlas.webp({quality:90,alphaQuality:100,smartSubsample:true,effort:5})
    .toFile(resolve(root,'public/september/portrait.webp'))
  console.log('portrait',count,'views,',size,'bytes')
}
await draw(process.argv.includes('--bake'))
