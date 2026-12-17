import {type C,type Paints,keys,oval,paint,spot,tint,ease,pulse,windowed} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {blink} from '../february/desk.ts'

const edge='#19151b'
function arms(c:C,breath:number){
  // The nearer elbow and both paws rest on the tabletop. The shoulder
  // rises as he breathes, while the cheek stays in contact with the far paw.
  paint(c,'M834 421 Q844 448 848 473 C853 501 840 512 815 513 L732 514 Q719 517 707 513 C700 518 691 517 686 512 C671 509 684 487 706 481 Q723 472 759 476 L794 469 Q783 425 799 415 Z',
    tint(c,758,437,764,515,'#715d4d','#443e3d','#38353a','#24232b'),2,edge)
  paint(c,'M781 484 C800 478 816 480 828 463 L819 474 L828 467 Q820 489 792 494 Q825 490 846 484 Q834 510 812 511 L738 512 Q703 510 687 512 Q695 501 714 494Z','#13131d4e')
  paint(c,'M686 512 Q684 497 701 491 Q686 501 689 512 M705 514 Q701 503 716 497 Q705 505 708 514 M730 514 Q725 507 736 500 Q731 508 733 513',edge)
  paint(c,'M684 503 Q693 484 723 483 L714 487 L723 486 Q697 490 684 503 M691 505 Q695 497 704 494 Q697 498 691 505','#bfa07977')
  c.save()
  c.translate(0,breath)
  paint(c,'M777 472 C791 458 778 414 790 405 C813 383 851 432 847 472 L848 480 L835 494 L828 491 L820 497 L784 486Z',tint(c,788,406,846,479,'#544b49','#35333b','#23232b','#323039'),0)
  paint(c,'M786 409 C806 392 848 420 848 469 M783 442 Q787 461 776 471',null,2,edge)
  paint(c,'M809 410 Q838 420 842 448 Q835 434 825 431 L833 443 Q820 426 809 425Z','#ffe5ab29')
  c.restore()
  for(let i=0;i<3;i++){
    const x=806+i*9,y=449+i*6+breath,h=484+i*8
    const trace=new Path2D()
    trace.moveTo(x,y);trace.lineTo(x+3,h-13);trace.lineTo(x-10,h)
    trace.lineTo(762+i*7,h);trace.lineTo(756+i*7,h+5)
    paint(c,trace,null,1.17,'#c7bcb599')
    oval(c,x,y,2.5,2.5,'#373335',0,1.29,'#d5c9bcaa')
    oval(c,756+i*7,h+5,1.97,1.97,'#bfb1a3')
  }
  spot(c,704,478,79,29,'#140d15e3','#140d1500')
  paint(c,'M729 456 C711 449 705 419 675 432 Q644 442 635 464 C621 472 628 492 644 491 Q654 497 662 491 Q675 497 684 490 L697 486 C713 482 726 496 736 491 Q746 494 751 484 C757 470 740 459 729 456Z',
    tint(c,674,440,670,494,'#886b50','#574a3e','#443b37','#26242a','#1d1e24'),2,edge)
  paint(c,'M644 490 Q634 478 647 470 Q637 481 649 490 M662 490 Q653 478 666 473 Q656 481 666 490 M683 489 Q672 477 684 473 Q676 479 686 488 M735 490 Q738 479 723 475 Q741 478 739 490',edge)
  paint(c,'M633 468 Q642 450 660 448 L656 452 L664 451 Q645 459 633 468 M667 472 Q676 461 683 470 Q676 467 667 472 M717 463 Q743 465 745 477 Q738 468 717 463','#edcd8d6e')
}
export function sleepy(c:C,p:Paints,t:number,low:boolean){
  const asleep=windowed(t,1.25,2.62,7.45,8.07)
  const lift=ease(7.38,8.45,t)
  const breath=2.15*Math.cos(t*2.36)*asleep
  const rise=keys(t,[[0,-49],[.94,-29],[1.26,-42],[2.57,0],[7.49,0],[7.93,-61],[8.32,-48],[8.72,-54]])
  const x=733-4*asleep+lift*12
  const y=463+rise
  c.save()
  c.clip(new Path2D('M615 0H1050V531L626 470Z'))
  c.save()
  c.translate(888,476+breath)
  c.rotate(.14+.09*Math.cos(t*1.64-.27)+.32*asleep-.43*pulse(t,8.05,.36))
  c.drawImage(p.tail,-102,-232,282,282);c.restore()
  c.save()
  c.translate(733,466+breath)
  c.rotate(.017*breath+.11*asleep)
  c.drawImage(p.torso,-116,-106+rise*.61,257,252)
  c.restore()
  c.restore()
  spot(c,754,509,158,23,'#210d09ed','#2d110c88','#150b0c00')
  spot(c,647,489,61,14,'#1f0c09d8','#2d120d00')
  arms(c,breath)
  spot(c,x-25,y-1,112,22,'#25130dac','#240f0d00')
  c.save()
  c.translate(x,y);c.scale(.722,.722)
  head(c,p,131+t,0,0,-.05-.258*asleep+.031*lift+.004*breath,low,false,undefined,{
    look:-.89+.1*asleep,down:keys(t,[[0,-.01],[1.2,.17],[3,-.03],[7.8,-.22],[8.52,.12]]),
    blink:Math.max(keys(t,[[0,.05],[.73,.31],[1,.62],[1.32,.1],[1.79,.92],[2.05,.75],[2.41,1],[7.52,1],[7.84,0]]),low?0:blink(t,[8.19],.062)),
    wide:.1+.9*lift,glint:.28+.55*lift,smile:.06+.93*ease(7.97,8.55,t),
    snap:pulse(t,7.51,.15)+.28*pulse(t,4.69,.19),quirk:.26+.45*lift
  })
  c.restore()
}