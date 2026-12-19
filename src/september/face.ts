import {type C,paint,tint,oval,spot,mix,ease,windowed} from '../overture/paint.ts'

const ink='#170f12'
const ivory='#fff5de'

function ear(c:C,x:number,y:number,side:number,s:number){
  c.save()
  c.translate(x,y)
  c.rotate(.33*side)
  c.scale(s,s)
  oval(c,0,0,32,42,tint(c,-28,-33,14,24,'#bca480','#54463d','#322d30','#19171d'),0,4,ink)
  oval(c,0,5,22,29,tint(c,-4,-23,3,26,'#2c2028','#493335','#ad775b'),0,3,ink)
  paint(c,'M-11 26Q-17 15 -9 3Q-8 10 -4 12Q-5 6 5 -1Q12 -5 14 -9Q15 7 7 11Q15 10 17 6Q18 25 6 29Z','#ce9c77',1.5,'#6b4438')
  c.restore()
}

// The farther eye turns behind the bridge of the nose. The near eye
// stays trained on the same point of light below the railing.
function eye(c:C,x:number,y:number,which:number,width:number,side:number,blink:number,t:number){
  if(width<.004)return
  c.save()
  c.translate(x,y)
  c.scale(width,1)
  c.rotate(-which*.065+.42*side)
  const brow='M-24 -48Q-8 -78 20 -52Q3 -60 -24 -48Z'
  paint(c,brow,'#3b2924',1.5)
  c.translate(0,25*blink)
  c.scale(1,Math.max(.02,1-blink))
  const shape=paint(c,'M-29 27C-32 -1 -27 -30 -7 -35Q15 -39 24 -16C32 7 28 24 23 31Q-4 20 -29 27Z',tint(c,0,-34,0,28,'#c5c7ce','#f9f3e5','#fffef3','#fffcf4'),3.2,ink)
  paint(c,which>0?'M-9 -35Q11 -36 28 -43Q26 -34 16 -32Q24 -23 25 -14Q14 -33 -9 -35':'M6 -33Q-11 -35 -29 -43Q-26 -34 -18 -32Q-25 -23 -26 -15Q-17 -34 6 -33',ink,2,ink)
  c.save()
  c.clip(shape)
  const u=-which*4-8*side+Math.sin(2.2*t),v=12-4*side
  oval(c,u,v,15.7,23,tint(c,u,-3,u,39,'#100913','#231419','#734018','#d39b50'),0,2)
  oval(c,u-2,v-2,10.6,17,'#130d13')
  oval(c,u+4,v-12,4.9,7.2,'#fffff0',.14)
  oval(c,u+8,v-3,1.9,2.1,'#fff9d6')
  oval(c,u-6,v+7,2.2,1.3,'#ffdf84')
  c.restore()
  c.restore()
}

export function face(c:C,t:number,turn:number,lift:number){
  const side=Math.sin(turn*Math.PI/2),far=Math.cos(turn*Math.PI/2)
  const under=ease(.26,1,turn)
  const blink=windowed(t,31.075,31.143,31.171,31.242)
  const g=(a:number,b:number)=>mix(a,b,side)
  const silhouette=tint(c,-92,-88,99,44,'#96785d','#433834','#312b2c','#1e1d24','#18161e')
  c.save()
  c.rotate(.038*side-.018*lift)
  const farEarX=-104*far+105*side
  if(turn<.34)ear(c,farEarX,-71+11*side,-1,1-.24*side)
  else oval(c,farEarX,-66+14*side,22,29,tint(c,69,-81,101,-32,'#8d6d4f','#322826','#19171d'),-.42,4,ink)
  const earX=105*far-1.5*turn
  if(turn<.37)ear(c,earX,-73+40*turn,1,1.02-.14*side)
  const profile=ease(.1,.936,turn)
  const lineLeft=g(-118,-102)
  const skull=paint(c,`M${lineLeft} -18C${lineLeft} -97 -57 -115 -4 -114C69 -115 109 -78 117 -12
    Q123 17 136 30Q125 31 119 27Q132 50 131 63L122 59Q112 86 110 90L105 82
    Q83 110 38 108Q-46 115 ${g(-92,-58)} 85Q${g(-110,-85)} 76 ${g(-123,-91)} 55L${g(-135,-85)} 63
    Q${g(-135,-92)} 45 ${g(-124,-89)} 32L${g(-140,-93)} 37Q${lineLeft} 11 ${lineLeft} -18Z`,silhouette,4,ink)
  paint(c,`M-4 -113Q98 -114 113 -37L121 -13L110 -26Q105 -53 77 -74Q67 -84 55 -89Q32 -98 -4 -113`,'#ac9d91')
  // Cream eye patches and the white sweep across both cheeks.
  const cheek=tint(c,-94,-80,62,96,'#ead6ac','#fff7db','#fff7e3','#f6e6ca','#c8aea2')
  const mx=-132*side,my=g(48,11)
  c.save()
  c.globalAlpha*=ease(.65,.82,side)
  paint(c,`M${mx} ${my}Q${mx} ${my-6} ${mx+15} ${my-9}
    Q${mx+27} ${my-11} ${mx+33} ${my-29}L${mx+61} 24L${mx-3} ${my+5}Z`,cheek)
  c.restore()
  const left=-51*far-83*side
  const right=51*far-75*side
  c.save()
  c.clip(skull)
  const narrow=1-ease(.13,.543,turn)
  if(narrow>.001)oval(c,left+14*side,-2+15*(1-narrow),46*narrow,73*narrow**.74,cheek,-.09)
  oval(c,right,0,g(47,34),74,cheek,.04+.32*side)
  c.save()
  c.globalAlpha*=1-ease(.331,.485,turn)
  eye(c,left+14*side,1,-1,narrow,side,blink,t)
  c.restore()
  eye(c,right,1,1,g(1,.573),side,blink,t)
  c.restore()
  const lipRight=g(126,5)
  const base=g(106,101)

  paint(c,`M${g(-124,-136)} ${g(60,15)}
    Q${g(-130,-105)} ${g(11,4)} ${g(-73,-110)} ${g(18,-3)}
    Q${g(-34,-120)} ${g(27,1)} ${mx} ${my-3}
    Q${g(18,-99)} ${g(46,18)} ${g(59,-38)} ${g(20,18)}
    Q${g(95,-7)} 11 ${lipRight+7} 36
    L${lipRight-6} 35 Q${lipRight+9} 49 ${lipRight+2} 65 L${lipRight-4} 58
    Q${lipRight-4} 69 ${lipRight-14} 85 L${lipRight-12} 72
    Q${g(93,-4)} ${base-4} ${g(37,-35)} ${base+3}
    Q${g(10,-43)} ${base+13} ${g(-27,-60)} ${base+4}
    Q${g(-83,-107)} ${g(102,99)} ${g(-124,-112)} ${g(60,58)}Q${g(-123,-138)} ${g(60,60)} ${g(-124,-136)} ${g(60,15)}Z`,tint(c,-27,16,-15,109,'#fcf1da','#fff9e8','#f9e9cc','#bfaaa0'))
  c.save()
  c.globalAlpha*=under
  paint(c,`M${mx-2} ${my+2}Q${mx} ${my-9} ${mx+15} ${my-9}
     Q${mx+27} ${my-11} ${mx+33} ${my-29}`,null,3,'#453127')
  c.restore()
  const smile=g(0,-95)
  const lip=g(-42,-99),corner=g(45,-82)
  const leftY=g(70,51),rightY=g(69,44),chin=g(104,77)
  paint(c,`M${lip} ${leftY}Q${smile} ${g(82,50)} ${corner} ${rightY}
    Q${g(27,-87)} ${g(103,77)} ${g(0,-107)} ${chin}
    Q${g(-19,-96)} ${g(103,69)} ${lip} ${leftY}Z`,'#401417',3.3,ink)
  paint(c,`M${g(-21,-101)} ${g(91,72)} Q${g(-5,-96)} ${g(78,69)} ${g(3,-94)} ${g(87,67)}
    Q${g(12,-93)} ${g(82,65)} ${g(19,-91)} ${g(91,63)}
    Q${g(1,-94)} ${g(113,74)} ${g(-21,-101)} ${g(91,72)}`,'#e47762')
  paint(c,`M${g(-65,-138)} ${g(55,17)}Q${g(-47,-129)} ${g(84,62)} ${g(0,-89)} ${g(70,48)}
    Q${g(38,-81)} ${g(86,42)} ${g(65,-78)} ${g(54,53)}`,null,3.25,'#38211d')
  paint(c,`M${g(55,-86)} ${g(55,35)}Q${g(64,-79)} ${g(51,34)} ${g(69,-72)} ${g(59,41)}`,null,2.7,'#43322b')
  c.save()
  c.translate(mx,my)
  c.scale(g(1,.44),g(1,.69))
  paint(c,'M-25 -3C-25 -19 -9 -20 0 -20C20 -20 30 -11 24 0Q19 13 2 17Q-17 13 -25 -3Z',tint(c,-12,-17,8,16,'#87643f','#48311e','#2c1e16','#100d10'),3.6,ink)
  oval(c,-6,-10,11.5,3.6,'#f6deba',-.08)
  oval(c,14,4,6.2,2.7,'#100a0a',-.56)
  c.restore()
  // Soft cheek light from the wake.
  c.save();c.globalCompositeOperation='screen'
  spot(c,mx,39,87,68,'#fff0b922','#ffeabe00')
  c.restore()
  c.save()
  c.translate(-side*8,4*profile)
  paint(c,`M-103 -65Q-100 -87 -76 -97Q-92 -97 -111 -85Q-96 -118 -58 -122Q-39 -127 -18 -121
    L-69 -139Q-9 -147 32 -117L17 ${g(-152,-143)}Q61 -136 76 -106L78 -123
    Q106 -90 111 -47Q124 -22 130 14L119 1Q118 44 96 74L97 58Q${g(97,94)} 83 ${g(92,66)} 84
    C${g(104,101)} -4 ${g(73,59)} -103 ${g(22,-18)} -85
    Q${g(-8,-48)} -81 ${g(-17,-64)} -68L${g(-14,-53)} -79
    Q${g(-40,-70)} -59 ${g(-53,-91)} -50 Q${g(-55,-87)} -74 ${g(-26,-73)} -92Q-72 -91 -103 -65Z`,
    tint(c,-56,-119,66,21,'#fff7df','#fdf7e5','#e4decd','#bab9b8','#96939c'),3.4,ink)
  paint(c,'M-91 -95Q-33 -140 6 -107L-25 -101Q-42 -109 -91 -95M-49 -132Q17 -136 59 -84Q11 -122 -49 -132M36 -125Q81 -97 91 -39L79 -50Q69 -84 36 -125',ivory)
  c.restore()
  if(turn>.068){
    c.save()
    const edge=earX+27-92*ease(.068,.364,turn)
    c.beginPath()
    c.moveTo(edge,-128);c.quadraticCurveTo(edge+52,-62,edge,1);c.lineTo(162,1);c.lineTo(162,-128);c.clip()
    ear(c,earX,-73+40*turn,1,1.02-.14*side)
    if(under>0){
      c.globalAlpha*=under
      c.translate(earX,-33+40*(turn-1))
      paint(c,'M-22 -3Q-8 -4 -2 -13L-5 -2L-12 2L-7 9Q-13 5 -21 12Z',silhouette)
    }
    c.restore()
  }
  c.restore()
}
