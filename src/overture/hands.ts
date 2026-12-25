import {type C,type Point,paint,spot,tint,oval} from './paint.ts'
import {whole} from '../stage/whole.ts'

// Local x runs along the pencil from the writing point to the ferrule.
export function pencil(c:C,x:number,y:number,angle:number,length=175,red=false){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(length/175,length/175)
  const lacquer=red?['#9e2b27','#fb7657','#ac3026','#641e21']:['#d38b31','#ffc65d','#ca6522','#883817']
  paint(c,'M0 0 L29 -7 L170 -7 Q175 -7 175 -3 L175 3 Q175 7 170 7 L29 7Z',tint(c,0,-7,0,7,...lacquer),1.5,'#422415')
  paint(c,'M1 0 L29 -7 L26 -3 L30 1 L28 4 L29 7Z',tint(c,18,-5,18,6,'#ffdfae','#eaa867','#964825'))
  paint(c,'M0 0 L10 -2.25 L9 0 L10 2.5Z',red?'#b82b21':'#241e21',.8)
  paint(c,'M29 -4 L143 -4',null,1.1,'#ffe18d')
  paint(c,'M143 -7 H167 V7 H143 Z',tint(c,0,-7,0,7,'#443633','#b49360','#f8dfa5','#574631','#373034'),.65)
  for(let x=145;x<165;x+=4)paint(c,'M'+x+' -6v12',null,1,'#3a2a22a0')
  paint(c,'M164 -7 H173 Q176 -7 176 -4 L176 4 Q176 7 173 7 H164 Z',tint(c,0,-7,0,7,'#b24332','#ff9272','#b43c30'),1)
  c.restore()
}

// Overhead cels. These coordinates share the two pose studies' drawing grids.
// Each outline continues from one side of the forearm to the other. The wrist
// never has a seam, even when it bends to follow the line of type.
const edge='#181519',deep='#14131b'
const rim='#ffda9978',hint='#efd2a44a'

function cast(c:C,path:Path2D,high:number) {
  // Shadow offsets are in device pixels, unlike the silhouette and pen widths.
  const m=c.getTransform(),k=Math.hypot(m.a,m.b)
  c.save()
  c.shadowColor='rgba(45,21,16,'+(.38-.14*high)+')'
  c.shadowOffsetX=(8+high*18)*k
  c.shadowOffsetY=(12+high*29)*k
  c.shadowBlur=(12+high*24)*k
  paint(c,path,'#39271e')
  c.restore()
  whole(c)
}

function tracks(c:C,lines:string,nodes:Point[],width=4) {
  c.save()
  c.globalAlpha*=.76
  paint(c,lines,null,width,'#b0aea9')
  for(const [x,y] of nodes)oval(c,x,y,width*1.85,width*1.85,'#3f3c3e',0,width,'#bab8b3')
  c.restore()
}

// Left paw braces the book. The heel bears the weight while the thumb eases
// off the paper slightly before the hand retreats.
export function brace(c:C,x:number,y:number,scale:number,roll:number,release:number){
  c.save()
  c.translate(x,y)
  c.rotate(roll)
  c.scale(scale,scale)
  c.translate(-207,-241)
  const lift=release*22
  const paw=new Path2D(
    'M-938 2280 Q-216 810 13 552 L0 563 Q23 543 56 496 L45 503 Q70 476 69 466 '+
    'C69 416 82 382 87 343 C90 314 96 306 117 289 Q148 256 161 270 '+
    'C184 246 199 238 214 240 L211 244 Q226 244 224 263 '+
    'Q253 245 259 265 C271 292 236 312 229 332 Q211 380 217 408 '+
    'C240 396 245 '+(354-lift)+' 282 '+(362-lift)+' Q291 '+(362-lift)+' 294 '+(368-lift)+' L297 '+(367-lift)+
    ' C310 '+(385-lift)+' 278 '+(406-lift)+' 273 '+(425-lift*.55)+
    ' C255 451 254 468 235 487 Q217 503 190 518 Q169 547 164 622 L158 609 '+
    'Q154 672 70 850 L-592 2320Z')
  cast(c,paw,release*.26)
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
  c.restore()
}

// The extended index is the registration point for the words and the tap.
// Flex shortens the distal joint in projection while the other fingers curl.
export function readAlong(c:C,x:number,y:number,scale:number,roll:number,flex:number,height:number){
  c.save()
  c.translate(x,y)
  c.rotate(roll)
  c.scale(scale,scale)
  const dx=flex*20,dy=flex*12
  c.translate(-627-dx,-217-dy)
  const paw=new Path2D()
  paw.moveTo(1760,2490)
  paw.bezierCurveTo(1110,1149,863,766,817,625)
  paw.lineTo(816,638)
  paw.bezierCurveTo(795,542,768,497,744,490)
  paw.bezierCurveTo(692,479,681,456,650,420)
  paw.bezierCurveTo(635,403,612,396,613,373)
  paw.lineTo(616,376)
  paw.bezierCurveTo(619,345,655,347,681,369)
  paw.quadraticCurveTo(659,359,674,320)
  paw.bezierCurveTo(663,299,625+dx,286+dy,622+dx,247+dy)
  paw.quadraticCurveTo(620+dx,231+dy,627+dx,217+dy)
  paw.lineTo(633+dx,220+dy)
  paw.lineTo(631+dx,216+dy)
  paw.bezierCurveTo(652+dx,210+dy,671+dx*.6,248+dy*.7,697,261)
  paw.quadraticCurveTo(705,265,719,281)
  paw.bezierCurveTo(739,269,752,271,771,286)
  paw.bezierCurveTo(798,278,810,293,830,307)
  paw.bezierCurveTo(857,331,861,388,871,425)
  paw.quadraticCurveTo(889,440,898,453)
  paw.lineTo(890,450)
  paw.quadraticCurveTo(933,498,960,520)
  paw.lineTo(947,516)
  paw.bezierCurveTo(1197,764,1586,1445,2190,2490)
  paw.closePath()
  cast(c,paw,height)
  paint(c,paw,tint(c,692,223,862,479,'#776452','#51463d','#433f3d','#383539','#2b2a31','#22222b'))
  c.save();c.clip(paw)
  spot(c,674,297,178,201,'#f8c37f2b','#87503300')
  paint(c,'M609 250 Q667 312 698 323 Q700 366 749 414 L725 409 Q758 457 828 470 L813 461 Q833 468 863 470 Q934 478 1209 900 L1970 2358 L1100 2280 L715 538 L586 370Z',
    tint(c,680,306,806,484,'#110e1500','#090a101e','#15131c97'))
  // Curl of the little finger seen through the space behind the thumb.
  paint(c,'M658 300 Q690 327 702 366 C695 374 682 374 673 369 L657 349Z',tint(c,688,323,672,361,'#141217','#262428','#434243'),3.2)
  paint(c,'M679 319 Q709 369 706 396 Q686 377 667 368 Q691 378 700 384 Q697 359 679 319Z','#17151b')
  paint(c,'M621 360 Q643 342 679 369 L706 390 Q711 365 689 327 Q717 363 713 403 Q696 401 669 380 Q643 358 621 360Z','#1c181e9c')
  paint(c,'M613 379 C624 341 662 349 690 388 Q655 367 634 378 L641 373 Q624 376 613 386Z',tint(c,634,352,648,391,'#cda370','#916f4c8c','#9b775000'))
  paint(c,'M618 372 Q634 348 663 363 Q639 357 626 375 L626 370Z',rim)
  paint(c,'M653 407 Q645 390 660 380 L655 391 L657 388 L652 399 M668 416 L664 402 L669 407 L668 397 L673 409Z','#fed29430')
  // The index has a compressed pad and a narrow reflected light at its tip.
  c.save();c.translate(707,301)
  c.transform(1-dx/80,0,0,1-dy/84,0,0)
  c.translate(-707,-301)
  paint(c,'M625 219 C610 260 660 295 679 312 Q657 302 649 297 L603 259Z','#21191a90')
  paint(c,'M615 208 Q650 204 713 282 Q675 259 670 261 L683 265 L667 261 Q644 256 625 224 L629 245 Q624 235 620 214Z',rim)
  paint(c,'M624 229 Q636 269 668 286 L653 273 L672 281 Q627 250 624 229Z M667 278 Q676 268 693 268 L678 274 L690 273 L676 280 L680 275Z','#ffd99b47')
  paint(c,'M678 285 Q685 277 700 275 Q686 280 683 288 M686 288 Q691 282 697 282 Q693 285 690 289Z','#2b242198')
  c.restore()
  paint(c,'M706 268 Q721 287 737 295 Q745 308 761 321 Q738 320 724 295 Q719 284 706 268 M760 276 C782 291 792 309 809 311 C784 318 775 294 760 276Z','#18171b')
  paint(c,'M713 289 L746 275 Q724 284 761 319 Q735 312 713 289 M770 288 Q789 281 813 312 Q798 317 770 288Z','#2d2929a6')
  paint(c,'M728 280 Q750 271 766 286 L745 281 L753 285 L737 282Z M780 290 Q792 282 808 297 L788 292 L794 295Z',hint)
  paint(c,'M730 327 L743 333 L754 359 L743 344 L744 351Z M771 318 L786 333 L791 350 L780 335 L779 342Z M672 437 L712 459 L695 448 L732 463 Q712 460 688 441Z','#f2ce9133')
  paint(c,'M744 325 Q757 329 760 350 Q753 333 744 325 M788 321 Q799 326 802 344Z M696 456 Q740 485 759 478 L752 484 L789 494 L776 495 L791 516Z','#1514198f')
  spot(c,1035,794,164,282,'#625c593d','#816e4c00')
  paint(c,'M827 304 Q854 355 857 423 L867 411 L867 435 Q889 444 945 512 Q1214 816 1483 1376 L1474 1205 L860 268Z','#7f9bb550')
  paint(c,'M798 538 Q831 559 849 613 L828 589 Q869 708 1175 1190 L1221 1287 L942 1080 L670 528Z','#64708732')
  tracks(c,'M816 529 L841 575 L836 603 L1063 976 L1116 1021 L1412 1574 M824 485 L856 534 L852 556 L866 581 L902 589 L1034 802 L1073 821 L1157 959 L1197 974 L1448 1435 M870 469 L905 517 L935 527 L1134 808 L1150 868 L1270 1077 M877 616 L1045 899 L1065 959 L1417 1530 M867 499 L888 535 L930 545 L965 592 L1008 612 L1218 916 L1365 1170 M872 539 L887 561 L915 569 L962 635',
    [[816,529],[824,485],[870,469],[877,616],[962,635]],4.2)
  c.restore()
  paint(c,paw,null,4.3,edge)
  c.restore()
}

// Tip (287,550) is pinned to the graphite trace. The index rests along the
// upper flat of the pencil, the far pads support it and the thumb crosses it.
export function grasp(c:C,tip:Point,angle:number,size:number,height:number,pressure:number,red=false){
  c.save()
  c.translate(...tip)
  c.rotate(angle+.634)
  c.scale(size,size)
  c.translate(-287,-550)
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
  // At contact, the projected point and its shadow meet. On the two lifts the
  // pencil separates from the page a fraction before the heel of the hand.
  c.save()
  c.translate(0,68*height)
  spot(c,537,585,256+height*52,58+height*33,'#42201161','#44201500')
  c.globalAlpha*=.69*(1-height*.965)**2
  paint(c,'M287 550 Q458 532 644 568 L709 621 Q483 596 287 550Z',
    tint(c,285,544,649,596,'#351d19a1','#33181154','#33181100'))
  c.restore()
  cast(c,body,height*.8+.34)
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
  pencil(c,287,550,-.634,700,red)
  c.save()
  c.translate(472,383)
  c.rotate(-.029*pressure)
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
  c.translate(639,431);c.scale(1+.013*pressure,1-.042*pressure);c.translate(-639,-431)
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

// Index and thumb meet at the lifted corner. On release the pads separate
// before the wrist rotates inward to follow the page down.
// Skunky writes with his left paw. Mirror the pencil grip about its tip, so
// the arm comes from the lower left and the shaft leans the other way.
export function leftGrasp(c:C,[x,y]:Point,angle:number,size:number,height:number,pressure:number,red=false){
  c.save();c.translate(x,y);c.scale(-1,1)
  grasp(c,[0,0],angle,size,height,pressure,red)
  c.restore()
}
export function pinchCorner(c:C,x:number,y:number,scale:number,roll:number,open:number,height:number){
  c.save()
  c.translate(x,y)
  c.rotate(roll)
  c.scale(scale,scale)
  const gap=20*open
  const body=new Path2D('M1730 930 Q368 135 209 55 L219 57 Q173 37 149 7 '+
    'L153 17 Q112 -55 71 '+(-60-gap)+' L78 '+(-61-gap)+' Q33 '+(-69-gap)+' 6 '+(-55-gap)+
    ' C-14 '+(-46-gap)+' -46 '+(-13-gap)+' -35 '+(-3-gap)+' Q-25 '+(9-gap)+' -6 '+(-1-gap)+
    ' L12 '+(-11-gap)+' Q44 -20 45 -12 Q40 2 25 '+(4+gap)+' C-8 '+(-13+gap)+' -29 '+(1+gap)+' -22 '+(20+gap)+
    ' Q-17 '+(35+gap)+' 13 '+(42+gap)+' C18 '+(64+gap)+' 45 76 62 73 Q92 102 132 108 '+
    'L128 110 L146 116 Q179 133 226 183 L217 166 Q387 295 1510 1150 Z')
  cast(c,body,height)
  paint(c,body,tint(c,67,-60,105,94,'#82674e','#55493f','#3f3937','#363338','#25252d'))
  c.save();c.clip(body)
  spot(c,53,-10,64,43,'#0c0b13d1','#100f1600')
  c.save();c.translate(0,-gap)
  paint(c,'M-38 -7 C-23 -37 12 -66 48 -63 Q101 -60 114 -23 Q80 -46 59 -25 Q51 -30 28 -12 L-27 9Z',
    tint(c,-9,-42,25,-10,'#927657','#695745','#50443b','#393236'))
  paint(c,'M-32 -13 Q13 -68 54 -59 Q19 -56 8 -43 L22 -47 Q2 -37 -17 -20 L-9 -32Z',rim)
  paint(c,'M-27 -9 Q7 -15 21 -38 Q19 -31 12 -27 Q24 -33 26 -40 Q37 -34 55 -45 Q43 -17 18 -14 L-17 6Z','#211c1d69')
  paint(c,'M-19 -23 Q-9 -37 6 -42 L-2 -35 L8 -38 Q-4 -32 -11 -23 L-10 -28Z M14 -42 Q28 -57 45 -52 Q37 -53 34 -48 L33 -51 Q20 -48 14 -42Z',hint)
  paint(c,'M10 -35 Q12 -28 8 -22 L14 -29 L9 -18 M42 -38 Q45 -23 31 -19 Q39 -23 42 -38 M48 -34 Q48 -26 44 -23Z','#231d1e')
  c.restore()
  paint(c,'M13 44 Q21 28 45 39 C58 54 58 76 107 81 L82 80 L119 99 L31 83Z','#100f186b')
  paint(c,'M61 74 Q37 51 43 40 Q47 56 60 58 Q60 68 69 75Z',edge)
  paint(c,'M113 -32 Q131 1 163 29 L152 25 L203 58 L191 49 L288 101 L219 22 L118 -51Z','#8ca3bb52')
  spot(c,340,200,270,134,'#77839832','#60627200')
  paint(c,'M70 42 Q114 76 156 76 L140 80 Q178 84 397 243 L304 295 L91 120Z','#1b19234d')
  spot(c,120,1,47,66,'#dfbe8d20','#ddc19600')
  paint(c,'M109 6 Q124 20 136 23 L123 16 L142 22 L135 14 L148 23 L144 18 L165 32 L150 28 L158 34 L135 27Z M87 2 L105 -16 L98 -5 L110 -12 L99 1 L98 -1Z','#cec4ae38')
  c.save();c.translate(0,gap)
  paint(c,'M91 -5 Q57 12 37 3 C-22 -21 -44 15 -5 33 Q16 45 48 48 Q80 64 107 64 L117 14Z',
    tint(c,42,-6,34,51,'#75604d','#514740','#433c39','#302e32'))
  spot(c,96,34,42,38,'#3c3937','#3d3835b2','#3e393900')
  paint(c,'M-23 12 Q-12 -4 16 3 L5 5 L23 7 L-4 9 L2 6Z M4 20 Q10 3 17 10 L12 17 L19 15 L11 24 L12 19Z',hint)
  paint(c,'M-19 25 Q-31 -9 7 -5 C41 -2 59 12 92 -5 M-12 29 Q10 43 45 48 L73 59',null,2.5,edge)
  paint(c,'M25 30 Q21 16 31 10 Q26 17 25 30 M28 27 Q27 18 34 13 Q30 21 28 27Z','#16151d92')
  c.restore()
  tracks(c,'M125 67 L174 92 L186 121 L453 329 L468 359 L892 690 M150 53 L202 82 L214 112 L312 185 L334 192 L651 417 M118 88 L146 100 L164 130 L365 281 L375 306 L729 579 M179 59 L211 74 L234 106 L463 263 L492 270 L737 405',
    [[125,67],[150,53],[118,88],[179,59]],2.6)
  c.restore()
  paint(c,body,null,3,edge)
  c.restore()
}
