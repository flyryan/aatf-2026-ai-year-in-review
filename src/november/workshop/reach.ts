import {type C,oval,paint,tint} from '../../overture/paint.ts'
import {ink} from './stage.ts'

// The reach is drawn from the thumb side of a right hand. The local origin
// stays on the index pad, including when the controller turns to face us.
const contour='#49241f',crease='#763921a6'
const scale=.173
export function reachPose(t:number,approach:number){
  const lift=1-approach
  return {
    wrist:.18*lift+.012*Math.sin(2.1*t),
    fold:.13*lift+.016*Math.cos(2.7*t),
    thumb:-.119*lift+.016*Math.sin(2.6*t-.45),
  }
}

function cuff(c:C){
  paint(c,'M1193 150Q1215 99 1260 84L3550 -785L3570 -130L1430 518Q1373 550 1268 461Z',
    tint(c,1267,78,1430,514,'#415169','#2d394e','#1a253a','#121c2b'),14,ink)
  paint(c,'M1263 87Q1433 91 1461 482M1310 103L2071 -172M1485 413Q1591 316 1839 239',
    null,7,'#c4d2d43d')
  paint(c,'M1339 476L1412 433Q1422 477 1391 511Z','#0e1523')
  paint(c,'M1107 208Q1120 127 1174 121L1247 105C1357 124 1413 312 1411 431L1284 491Q1213 489 1107 208Z',
    tint(c,1208,131,1372,443,'#fff9dd','#f4dfbb','#ddc5a8','#b49b8a'),10,ink)
  paint(c,'M1122 194Q1157 89 1234 243Q1288 353 1282 471Q1213 456 1122 194Z','#7a5240',6,'#5e463a')
  paint(c,'M1181 131C1251 135 1304 328 1303 449',null,7,'#ffefcc')
  oval(c,1354,366,23,25,'#debb85',0,7,'#8a5f40')
  paint(c,'M1347 361L1361 371M1348 373L1361 360',null,6,'#9c673c')
}

function foldedFingers(c:C){
  // The fingertips turn back toward the palm. The far two nails peek
  // around the middle finger, with one continuous shaded web behind them.
  paint(c,'M486 469L910 430L863 589L729 663C775 643 811 663 814 691C814 707 782 720 746 730Q759 770 670 773Q680 821 619 807L531 793Q490 785 453 739L404 716Q357 686 407 574Z',
    tint(c,631,502,571,798,'#562d29','#84412b','#aa5e3d','#ad6548'),10,contour)
  paint(c,'M521 552Q561 590 636 545L756 529L595 672Q565 634 489 651Q526 613 521 552Z','#552a2091')
  paint(c,'M518 547Q538 615 462 668M570 566Q597 604 554 662M483 655Q535 633 573 673M669 778Q663 736 614 729M748 734Q737 705 688 700M445 735Q534 782 605 748',
    null,7,'#5a2921')
  paint(c,'M406 596Q387 678 410 704Q388 694 387 663Z','#f8b679')
  paint(c,'M598 797Q609 774 649 791Q655 794 655 803Q618 805 598 797ZM684 763Q696 742 725 747Q737 748 738 755Q726 765 684 763ZM757 714Q771 685 803 694Q802 704 757 714Z',
    '#c07a60',4,'#7a3b2c')
}

function indexAndPalm(c:C){
  // Carry the silhouette across the first knuckle without a seam.
  const skin=tint(c,631,286,735,542,'#ffdaa3','#f4b47c','#e99b65','#b96a44','#955036')
  paint(c,'M1166 146Q1046 152 993 181C850 264 677 317 555 327Q492 332 460 394L396 486L303 566Q262 589 248 631L206 700Q171 732 155 775L110 858Q86 902 127 903C168 903 223 851 247 790Q304 745 339 686C389 656 418 630 454 590L503 564Q546 568 582 540Q636 556 670 542Q700 569 739 571L1006 451Q1100 356 1276 390C1262 293 1227 174 1166 146Z',
    skin,11,contour)
  paint(c,'M1156 155Q1029 168 989 195C879 262 645 342 571 348Q511 350 463 414L407 484Q495 394 555 388C674 378 855 272 945 243Q1015 182 1156 155Z','#ffda9a')
  paint(c,'M110 866L168 754L200 716L254 631Q262 597 309 571L435 460Q492 378 543 381Q458 416 424 503L314 587L274 632L226 710L188 752Z','#ffdfac')
  paint(c,'M106 892Q154 907 233 791L274 745L330 680Q420 613 454 561Q495 538 516 504L496 562L451 585Q408 638 335 681Q288 752 244 783Q192 900 124 898Z','#ab553885')
  paint(c,'M446 591Q499 570 515 531M549 489Q559 520 583 540M615 459Q611 508 670 542M718 536Q717 504 691 470M1020 435Q1078 376 1151 359',
    null,6,crease)
  paint(c,'M178 752Q199 745 208 764M193 738Q216 733 222 751M249 793Q254 775 247 766M266 613Q290 604 302 629M282 602Q303 598 313 615M335 686L343 658',
    null,5,'#97472599')
  paint(c,'M104 883Q125 837 146 819Q160 814 166 834Q158 870 133 888Q110 899 104 883Z',
    tint(c,122,850,151,871,'#ffe0c6','#edac8c','#d58266'),6,'#974927')
  paint(c,'M110 881Q126 844 146 826',null,6,'#fff4cc')
}

function thumb(c:C){
  const arc='M846 384C763 473 732 534 673 565L595 615Q515 686 528 727C541 788 611 759 710 689Q763 644 845 620Q956 579 992 501Q1045 319 961 298Q857 324 846 384'
  // Feather the base into the palm, retaining the web as the only crease.
  const flesh=c.createLinearGradient(898,392,860,616)
  flesh.addColorStop(0,'#f5ac7000')
  flesh.addColorStop(.38,'#f4a96cda')
  flesh.addColorStop(.59,'#efab71')
  flesh.addColorStop(1,'#da8551')
  paint(c,arc,flesh)
  paint(c,'M795 435Q715 546 662 573L595 615Q515 686 528 727C541 788 611 759 710 689Q763 644 845 620Q956 579 992 501L1010 446',
    null,9,contour)
  paint(c,'M551 750Q605 761 710 672Q758 632 833 610Q927 569 971 490Q937 570 846 612Q771 633 699 690Q577 782 551 750Z','#ae593aad')
  paint(c,'M536 722Q548 681 590 671Q615 675 627 713Q610 744 565 755Q540 750 536 722Z',
    tint(c,555,677,600,740,'#ffdab7','#efad88','#cd7858'),6,'#944325')
  paint(c,'M544 726Q547 701 582 681',null,7,'#fff2cf')
  paint(c,'M662 618Q691 632 699 665M681 607Q707 622 713 651',null,5,crease)
}

function swivel(c:C,x:number,y:number,angle:number){
  c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
}

export function hand(c:C,t:number,approach:number){
  const pose=reachPose(t,approach)
  c.save();c.scale(scale,scale);c.translate(-123,-877)
  c.save();swivel(c,1200,253,pose.wrist);cuff(c);c.restore()
  c.save();swivel(c,555,520,pose.fold);foldedFingers(c);c.restore()
  indexAndPalm(c)
  swivel(c,882,452,pose.thumb)
  thumb(c)
  c.restore()
}
