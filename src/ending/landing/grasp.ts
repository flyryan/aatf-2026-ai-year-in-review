import {type C,type Point,paint,sheet,spot,tint,oval} from '../../overture/paint.ts'
import {pencil} from '../../overture/hands.ts'
import type {Step} from '../../overture/shaders.ts'
import {shadow} from './shadow.ts'
import {flat,now} from './slice.ts'

// The writing paw of src/overture/hands.ts, line for line, with one thing it
// cannot do there: it lets the pencil go.
const edge='#181519',deep='#14131b'
const rim='#ffda9978',hint='#efd2a44a'

const body=new Path2D(
    'M2600 1030 Q1540 646 939 473 L957 474 Q916 464 893 454 L911 453 '+
    'C834 435 812 404 785 349 L788 371 L757 319 L762 341 '+
    'C736 310 715 269 665 248 Q647 237 621 237 Q609 237 588 227 L595 235 '+
    'Q518 220 475 236 L490 237 Q469 238 452 257 L463 253 '+
    'C437 277 441 295 409 331 Q404 336 398 352 Q363 388 369 416 L374 412 '+
    'Q386 441 428 423 Q421 433 426 470 Q419 526 437 548 L438 541 '+
    'Q455 562 483 539 Q498 573 524 579 L521 574 Q562 577 552 533 Q566 547 578 541 '+
    'C635 621 684 602 710 618 L744 643 L727 641 L757 656 L746 654 '+
    'Q920 773 2260 2110Z')
const flatPaw=(lift:number)=>new Path2D(
    'M-938 2280 Q-216 810 13 552 L0 563 Q23 543 56 496 L45 503 Q70 476 69 466 '+
    'C69 416 82 382 87 343 C90 314 96 306 117 289 Q148 256 161 270 '+
    'C184 246 199 238 214 240 L211 244 Q226 244 224 263 '+
    'Q253 245 259 265 C271 292 236 312 229 332 Q211 380 217 408 '+
    'C240 396 245 '+(354-lift)+' 282 '+(362-lift)+' Q291 '+(362-lift)+' 294 '+(368-lift)+' L297 '+(367-lift)+
    ' C310 '+(385-lift)+' 278 '+(406-lift)+' 273 '+(425-lift*.55)+
    ' C255 451 254 468 235 487 Q217 503 190 518 Q169 547 164 622 L158 609 '+
    'Q154 672 70 850 L-592 2320Z')
// Two shadows of each paw, one close to the desk and one far from it. Between
// them lies every height. Offsets go by the frame, not by the turn of the paw.
type Cast={x:number,y:number,w:number,h:number,near:HTMLCanvasElement,far:HTMLCanvasElement}
const casts=new Map<string,Cast>()
export const forgetPaws=()=>{casts.clear();flatOne=undefined}
function *throwOne(name:'grasp'|'brace'):Generator<Step,Cast>{
  const box=name==='grasp'?{x:240,y:120,w:2300,h:1150}:{x:-720,y:150,w:1140,h:1900},q=.28
  const draw=()=>{const g=flat(box.w*q,box.h*q);g.scale(q,q);g.translate(-box.x,-box.y);g.fillStyle='#fff';g.fill(name==='grasp'?body:flatPaw(0));return g}
  const made={...box,near:yield* shadow(draw(),6*q,'#2d1510',1),far:yield* shadow(draw(),18*q,'#2d1510',1)}
  casts.set(name,made)
  return made
}
export function *shadows():Generator<Step>{for(const name of ['grasp','brace'] as const)if(!casts.has(name))yield* throwOne(name)}
function cast(c:C,name:'grasp'|'brace',high:number){
  const s=casts.get(name)??now(throwOne(name))
  const m=c.getTransform(),k=Math.hypot(m.a,m.b),dark=.38-.14*high
  c.save();c.setTransform(m.a,m.b,m.c,m.d,m.e+(8+high*18)*k,m.f+(12+high*29)*k)
  const all=c.globalAlpha
  c.globalAlpha=all*dark*(1-high);c.drawImage(s.near,s.x,s.y,s.w,s.h)
  c.globalAlpha=all*dark*high;c.drawImage(s.far,s.x,s.y,s.w,s.h)
  c.restore()
}

function tracks(c:C,lines:string,nodes:Point[],width=4) {
  c.save()
  c.globalAlpha*=.76
  paint(c,lines,null,width,'#b0aea9')
  for(const [x,y] of nodes)oval(c,x,y,width*1.85,width*1.85,'#3f3c3e',0,width,'#bab8b3')
  c.restore()
}

export function grasp(c:C,tip:Point,angle:number,size:number,height:number,pressure:number,held:boolean){
  c.save()
  c.translate(...tip)
  c.rotate(angle+.634)
  c.scale(size,size)
  c.translate(-287,-550)
  // At contact, the projected point and its shadow meet. On the two lifts the
  // pencil separates from the page a fraction before the heel of the hand.
  c.save()
  c.translate(0,68*height)
  spot(c,537,585,256+height*52,58+height*33,'#42201161','#44201500')
  c.globalAlpha*=held?.69*(1-height*.965)**2:0
  paint(c,'M287 550 Q458 532 644 568 L709 621 Q483 596 287 550Z',
    tint(c,285,544,649,596,'#351d19a1','#33181154','#33181100'))
  c.restore()
  cast(c,'grasp',height*.8+.34)
  paint(c,body,tint(c,550,202,656,607,'#987c60','#54483f','#413c39','#383638','#2b2a30','#22222d'))
  c.save();c.clip(body)
  spot(c,787,433,269,167,'#d4dff516','#8c9bb300')
  paint(c,'M411 421 C475 336 591 293 696 267 L723 305 Q639 328 626 378 L659 368 Q626 399 587 423 L591 471 L481 472Z',
    tint(c,558,323,595,404,'#15141cb3','#121117e0','#111119'))
  paint(c,'M701 271 Q660 327 620 335 Q632 311 665 303 L653 305Z M606 402 Q614 371 638 348 Q626 374 625 387 L649 378 L627 397Z','#111219')
  paint(c,'M754 326 Q779 389 851 443 L836 420 L883 453 L877 448 Q977 519 1201 566 L1164 496 L762 294Z','#72849b64')
  paint(c,'M750 342 L784 414 L755 370 L760 387 L739 344Z M782 375 L802 422 L781 397 L789 411Z M832 443 L856 456 L844 446 L872 461 L858 457 L882 473Z','#b9c8d544')
  // Rounded pads seen behind the shaft.
  paint(c,'M425 437 C468 423 512 493 489 533 Q464 573 419 548Z',tint(c,425,512,491,509,'#826852','#51453e','#3c3635','#1b1a20'))
  paint(c,'M483 529 C507 505 515 486 544 499 Q567 552 536 571 Q502 596 483 529Z',
    tint(c,490,552,546,519,'#605042','#393637','#24232c','#171620'))
  paint(c,'M431 498 Q438 534 457 538 L449 532 Q460 538 474 535 Q457 546 437 538Z M497 537 L514 560 L512 553 Q519 567 536 566 Q502 571 497 537Z','#ffdda735')
  paint(c,'M481 543 Q507 515 491 474 Q510 483 507 497 Q538 492 550 509 L536 501 Q563 522 552 553 C548 507 530 502 506 501 Q507 524 484 544Z M572 544 Q575 522 569 515 L581 528 L583 545Z',deep)
  paint(c,'M553 520 Q631 578 737 561 L712 570 Q753 583 791 557 L779 568 Q832 568 894 631 L1430 1056 L1170 1109 L594 568Z','#100f1869')
  paint(c,'M582 545 Q637 596 724 583 L699 587 Q737 612 785 609 Q814 655 1216 980 L1147 1003 L559 552Z','#62718c36')
  paint(c,'M588 541 Q647 579 732 578 C656 586 612 562 588 541Z','#131219')
  paint(c,'M687 605 Q706 602 769 638 L743 628 L817 684 L808 672 L1167 955 L984 928Z','#8393ae34')
  tracks(c,'M800 525 L911 598 L929 670 M855 518 L942 571 L958 650 L1256 887 L1290 943 L1605 1182 M831 587 L887 628 L898 693 L1326 1041 M785 595 L858 646 L873 718 L1109 931 M884 447 L906 512 L948 536 L969 530 L1070 588 L1145 603 L1608 835 M980 563 L989 599 L1211 756 L1271 773 L1488 922 M751 648 L794 652 L832 683 L842 765',
    [[800,525],[855,518],[831,587],[785,595],[929,670]],5.25)
  c.restore()
  paint(c,body,null,5,edge)

  // A small occlusion just under the wood makes the pads read as a grip.
  c.save();c.clip(body);c.translate(287,550);c.rotate(-.634)
  paint(c,'M88 10 H555 V64 H88Z',tint(c,0,12,0,61,'#1b0e0fb8','#0c0b1200'))
  c.restore()
  // Held at one place, a third of the way up.
  if(held)pencil(c,472.3-230*Math.cos(-.634),413.8-230*Math.sin(-.634),-.634,700,true)
  c.save()
  c.translate(472,383)
  c.rotate(held?-.029*pressure:-.10)
  c.translate(-472,-383)
  const index='M369 417 Q365 394 399 352 Q403 339 415 328 C440 299 440 276 467 251 '+
    'Q515 227 524 286 Q516 343 480 370 Q476 399 425 420 Q389 444 372 413Z'
  paint(c,index,tint(c,395,324,469,391,'#8e7459','#655345','#51453e','#413937','#29262a'))
  paint(c,'M371 418 C356 393 395 371 401 349 C403 335 420 323 429 308 L422 327 L429 322 Q411 350 407 361 Q390 373 376 418Z M405 337 Q453 270 459 254 Q493 218 582 239 Q530 235 502 245 L513 244 Q456 254 431 318Z',rim)
  paint(c,'M373 416 Q386 425 402 419 L392 418 C428 410 468 374 473 346 Q483 354 480 367 Q518 329 506 279 Q536 327 483 371 C475 396 456 408 428 422 Q384 446 373 416Z','#231e208a')
  paint(c,'M367 405 Q381 365 399 352 Q403 331 416 323 C440 293 440 275 464 251 M372 410 Q378 447 430 418 Q474 400 481 367 Q520 340 511 291',null,4.1,edge)
  paint(c,'M505 277 Q526 300 520 328 L513 323 Q514 304 505 277 M471 339 Q484 352 480 370 Q476 366 471 339Z',deep)
  paint(c,'M381 405 Q391 377 409 364 Q391 385 381 405Z M426 325 Q444 289 469 270 L455 289 L465 281 Q439 312 439 319 L437 313Z M477 257 Q499 243 529 250 L504 251 L516 254Z',hint)
  c.restore()
  // The inside of the thumb yields slightly under writing pressure.
  c.save()
  c.translate(639,431);c.rotate(held?0:.07);c.scale(1+.013*pressure,1-.042*pressure);c.translate(-639,-431)
  const thumb='M648 390 C618 405 588 404 546 392 Q475 372 437 402 C414 424 425 457 455 474 '+
    'C495 505 548 486 588 511 Q618 534 700 536 L737 440 Z'
  paint(c,thumb,tint(c,536,383,520,515,'#7f6954','#584c43','#49423e','#393538','#25252d'))
  c.save();c.clip(new Path2D(thumb))
  spot(c,670,442,160,183,'#3a3738','#3a3738cf','#3a373800')
  paint(c,'M428 429 Q436 379 518 387 Q493 391 476 404 L485 402 Q442 413 428 429Z M466 404 Q514 379 578 409 Q510 389 466 404Z','#ffe3ae44')
  paint(c,'M433 438 C474 470 481 459 515 468 L501 462 L534 466 L520 461 Q579 461 632 500 L627 493 Q644 511 688 521 L657 545 L435 486Z','#201e2254')
  paint(c,'M516 456 Q507 435 521 422 Q513 433 516 456 M535 425 Q526 437 532 460 Q532 438 535 425Z','#1c16188c')
  paint(c,'M516 438 Q511 430 522 419 L520 428 L528 426 L522 438 L521 431 L519 447Z M540 432 Q543 413 555 414 L550 422 L556 420 L547 430 L549 424Z',hint)
  c.restore()
  paint(c,'M637 394 Q614 414 547 392 Q474 373 438 402 C411 428 429 459 451 472 Q473 492 521 495 C565 496 571 511 616 524',null,5,edge)
  paint(c,'M424 433 Q430 398 470 391 Q435 401 432 441 L429 437 L436 455Z M562 498 Q593 506 626 525 Q598 522 567 504Z M601 400 Q635 397 653 386 Q639 399 611 405Z',edge)
  c.restore()
  c.restore()
}

// It lies flat while the camera moves: then it is one picture. So many strokes
// over a moving room, and Chrome leaves a thin line across it in some frames.
let flatOne:HTMLCanvasElement|undefined
const arm={x:-720,y:225,w:1030,h:1300,q:1.15}
export function prepareBrace(){
  if(flatOne)return flatOne
  const c=sheet(arm.w*arm.q,arm.h*arm.q)
  c.scale(arm.q,arm.q);c.translate(-arm.x,-arm.y);drawn(c,flatPaw(0),0)
  return flatOne=c.canvas
}
// The paw that keeps the page flat, from the same file.
export function brace(c:C,x:number,y:number,scale:number,roll:number,release:number,moving=false){
  c.save()
  c.translate(x,y)
  c.rotate(roll)
  c.scale(scale,scale)
  c.translate(-207,-241)
  cast(c,'brace',release*.26)
  if(moving)c.drawImage(prepareBrace(),arm.x,arm.y,arm.w,arm.h);else drawn(c,flatPaw(release*22),release)
  c.restore()
}
function drawn(c:C,paw:Path2D,release:number){
  paint(c,paw,tint(c,91,265,201,510,'#95785a','#5b5045','#47413e','#393638','#2c2a30','#26252e'))
  c.save();c.clip(paw)
  spot(c,119,328,172,186,'#ffdb9c20','#d8994e00')
  paint(c,'M-202 1012 L-86 618 Q40 592 89 425 L88 469 Q109 394 113 358 Q98 474 111 456 L109 485 Q142 483 162 443 C166 474 220 445 248 410 Q232 466 201 482 Q234 468 259 430 L247 532 L43 976Z',
    tint(c,43,470,204,556,'#19172000','#18171f38','#12121cb0'))
  // Tufts catch the amber top light, the returning edge faces the blue window.
  paint(c,'M-285 932 Q8 536 66 480 Q94 405 97 326 Q80 432 96 446 L88 445 Q68 525 38 567 L61 552 Q-91 726 -285 932Z','#b98f583d')
  paint(c,'M-110 1207 Q125 706 147 611 Q149 510 206 493 L189 508 Q222 498 262 439 L246 555 L-94 1238Z','#667c973a')
  paint(c,'M103 357 C129 321 118 298 161 270 Q169 269 150 286 C137 304 134 340 113 360Z M146 355 C163 349 181 286 226 262 Q200 285 183 324 C172 361 148 364 146 355Z','#201d20a7')
  paint(c,'M155 269 Q121 303 115 354 Q102 363 92 382 Q111 354 122 308 Q129 288 155 269 M224 262 Q194 291 182 318 C167 360 156 351 151 380 Q165 367 161 350 Q177 290 224 262Z','#241d1d96')
  paint(c,'M211 241 Q173 250 136 305 L150 294 L139 313 Q185 261 205 256 L185 260 L214 246 M148 265 Q107 299 90 337 Q117 304 146 283 L134 288 L155 272 M247 252 Q200 279 179 324 Q200 301 221 294 L202 301 Q215 282 249 265Z',rim)
  paint(c,'M125 387 Q127 366 138 356 L131 373 L139 366 L130 390 L132 378Z M96 435 Q97 418 105 410 L102 433 L101 423 M158 372 Q161 360 175 353 L168 362 L176 358 L165 369 L167 363Z M196 311 Q200 301 216 298 L205 306 L219 301 L203 313 L209 306Z M121 315 L136 301 L128 312 L137 308 L125 319Z',hint)
  paint(c,'M160 269 C123 299 136 326 109 356 Q119 344 125 319 Q131 293 156 269 M225 262 C168 300 185 343 153 355 C180 335 166 303 219 260 M229 330 Q207 385 223 407 L207 424 Q216 405 209 394 C206 382 216 347 229 330Z',edge)
  c.save();c.translate(221,407);c.rotate(-release*.31);c.translate(-221,-407)
  paint(c,'M208 421 Q223 415 246 385 Q261 359 286 363 Q264 362 244 400 Q232 408 208 421Z','#211e20')
  paint(c,'M212 427 C252 408 257 354 300 367 L305 399 C284 394 258 442 217 457Z',tint(c,241,388,276,430,'#927459','#584b40b3','#322e3000'))
  paint(c,'M238 407 C251 385 267 362 291 366 Q274 370 256 391 L268 385 L250 401 L254 393Z',rim)
  paint(c,'M236 428 Q241 425 246 419 M240 429 L247 422',null,1.7,'#e4bc797a')
  c.restore()
  tracks(c,'M83 503 L51 564 L23 577 L-266 1111 M122 525 L103 566 L113 593 L99 625 L73 638 L-121 1050 M143 559 L128 599 L134 619 L112 681 L-143 1255 M90 539 L66 584 L26 603 L-231 1120 M85 600 L41 620 L-169 1074',
    [[83,503],[122,525],[143,559]],3.85)
  c.restore()
  paint(c,paw,null,4.4,edge)
}
