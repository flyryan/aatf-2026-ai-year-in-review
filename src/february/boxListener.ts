import {type C, type Paints, ease, keys, oval, paint, pulse, spot, tint, windowed} from '../overture/paint.ts'
import {head,type Gaze} from '../overture/face.ts'

const edge='#181317'
export function listen(c:C,p:Paints,t:number,reduced:boolean){
  const rise=ease(.41,1.86,t)
  const rapt=windowed(t,1.21,1.95,3.95,4.84)
  const close=windowed(t,4.69,4.92,5.77,6.02)
  const playing=1-ease(8,8.55,t)
  const sway=Math.sin(Math.PI*t-1.25)*playing
  const nod=Math.cos(2*Math.PI*(t-.081))*playing
  const listenIn=windowed(t,8.15,9.77,14.8,15.47)
  const found=windowed(t,15.23,16.44,16.86,17.64)
  const dx=2.65*sway-5.4*rapt+2.53*close-9.7*listenIn+3.7*found
  const dy=2.32*nod+Math.sin(t*2.75)-8.8*rapt+3.27*close+4*listenIn-11*found+3*pulse(t,17.59,.14)
  const gaze:Gaze={
    look:keys(t,[[0,-.39],[.43,-.66],[1.68,-.87],[2.28,-.79],[3.81,-.92],[4.56,-.61],[6,-.76],[6.48,-.59],[7.18,-.88],[8,-.84]]),
    down:keys(t,[[0,.73],[.55,.73],[1.49,.24],[1.96,.012],[2.82,.28],[3.23,.09],[3.96,.22],[4.43,.73],[6.04,.69],[6.63,.64],[7.06,.076],[8,.1]]),
    blink:reduced?0:Math.max(pulse(t,.387,.076),pulse(t,2.56,.081),close,pulse(t,6.91,.065)),
    smile:keys(t,[[0,.32],[.82,.45],[1.92,.94],[3.82,.75],[4.72,.12],[5.82,.13],[6.39,.69],[7.52,.94]]),
    wide:rapt+.44*ease(6.7,7.18,t),
    quirk:.43*windowed(t,.23,.72,1.49,1.81)+.64*windowed(t,6,6.31,6.74,7.12),
    glint:.2+.56*rapt,
    snap:reduced?0:.69*pulse(t,.19,.118)+.85*pulse(t,1.94,.129)+.5*pulse(t,3.98,.176)+.88*pulse(t,6.17,.131)
  }
  if(t>8){
    // Follow the paper down to its hinge, then find the missing fourth sail.
    gaze.down=keys(t,[[8,.10],[8.71,.84],[9.15,.46],[9.68,-.16],[10.8,-.3],[11.96,.18],[13,.44],[14.68,.12],[15.23,.05],[16.25,.22],[17.1,.14],[17.81,.22]])
    gaze.look=keys(t,[[8,-.84],[8.7,-.62],[9.7,-.98],[11.9,-.68],[13.65,-.91],[15.12,-1],[16.32,-.76],[17.55,-.91]])
    gaze.blink=reduced?0:Math.max(pulse(t,8.84,.073),pulse(t,13.52,.082),pulse(t,17.23,.071))
    gaze.smile=keys(t,[[8,.94],[8.89,.11],[10.2,.34],[14.6,.16],[15.45,.6],[16.24,1],[17.71,.84]])
    gaze.wide=.44+.55*found-.34*listenIn
    gaze.quirk=.81*listenIn+.44*found
    gaze.glint=.2+.51*found
    gaze.snap=.67*pulse(t,8.91,.162)+.65*pulse(t,16.27,.169)
  }
  // Torso and tail disappear behind the same back edge of the table.
  c.save()
  c.clip(new Path2D('M645 370 L856 338 L888 343 L921 348 L938 342 L939 324 L1110 298 V0 H640Z'))
  c.save();c.translate(928,351)
  c.rotate(.24+.075*Math.sin(3.13*t-.92)+.12*rapt)
  c.drawImage(p.tail,-86,-201,244,244);c.restore()
  c.drawImage(p.torso,704+dx*.62,209+dy*.56,296,282)
  c.restore()
  // The chin pivots at the bandanna. He follows the rising tower first,
  // then takes a bar with his eyes closed and lifts an ear for the reprise.
  const turn=.034+.062*rise+.046*sway-.041*nod-.19*close-.221*listenIn+.068*found
  spot(c,850+dx,271+dy,72,20,'#3d150e9d','#40181000')
  c.save()
  c.translate(851+dx,285+dy)
  c.scale(.609,.609)
  head(c,p,113+t,0,0,turn,reduced,false,undefined,gaze)
  c.restore()
}

export function restingPaw(c:C,t:number,reduced:boolean){
  // The elbow stays planted. Only the last two pads lift off the rim.
  const tap=reduced?0:(1-Math.cos((t-.018)*Math.PI*4))*.92*(1-ease(8,8.37,t))
  spot(c,903,371,63,16,'#210c08c1','#2a0f0900')
  spot(c,848,353,31,10,'#1f0e09a3','#30190800')
  c.save()
  const arm=new Path2D()
  arm.moveTo(926,314)
  arm.quadraticCurveTo(938,330,942,351)
  arm.quadraticCurveTo(948,370,942,375)
  arm.lineTo(941,371);arm.quadraticCurveTo(933,385,910,377)
  arm.bezierCurveTo(887,374,867,348,855,354)
  arm.bezierCurveTo(841,365,838,353-tap,838,353-tap)
  arm.quadraticCurveTo(826,357-tap,828,345-tap)
  arm.bezierCurveTo(824,352-tap,815,346-tap,823,333-tap)
  arm.bezierCurveTo(832,316-tap,852,323-tap,865,330)
  arm.bezierCurveTo(889,343,912,328,931,341)
  paint(c,arm,tint(c,877,324,873,368,'#8e7356','#554b40','#393739','#23232b','#1c1c24'))
  c.save();c.clip(arm)
  paint(c,'M813 343 Q838 305 874 333 Q894 344 908 335 Q904 340 884 342 L897 344 L868 339 Q841 327 821 350Z','#d4b4792b')
  paint(c,'M823 346 Q843 344 863 348 L856 344 Q880 348 894 363 L894 358 Q926 375 938 364 L951 390 L806 373Z','#16162261')
  paint(c,'M936 331 Q942 346 940 364 Q947 346 942 341Z','#e5cda933')
  c.save();c.translate(0,-tap)
  paint(c,'M822 337 Q836 314 860 329 Q841 322 830 334 L833 330Z M830 342 Q833 331 848 332 Q840 333 830 342 M842 347 Q846 339 855 341 Q848 342 842 347','#f1d2966b')
  paint(c,'M828 348 Q826 335 843 333 Q828 338 830 351 M838 356 Q837 343 851 341 Q839 346 841 357 M824 335 Q830 327 840 327 Q830 330 823 340Z',edge)
  c.restore()
  paint(c,'M882 345 L896 348 L907 355 L928 356 M883 352 L895 354 L906 362 L927 364 M881 358 L892 359 L906 368 L926 369',
    null,.98,'#bbb4a9bd')
  for(const [x,y] of [[882,345],[883,352]])oval(c,x,y,1.65,1.65,'#464043',0,.86,'#bcb9b6')
  c.restore()
  // Leave the top edge open where the upper arm turns into the elbow.
  paint(c,arm,null,1.12,edge)
  c.restore()
}
