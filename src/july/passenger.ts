import {type C,ease,keys,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {kicks} from './timing.ts'

// The image is registered in 820-unit stage coordinates. The lower jaw
// overlaps the scarf. Neither paw is on the moving neck or head layer.
const face=new Path2D('M186 28H645V353L632 360L601 383L589 416Q573 414 559 425Q543 453 444 489Q386 511 376 502L357 475L326 475L302 467L187 422Z')
const chest=new Path2D('M0 491H310L335 474L368 480L379 502Q439 492 552 430L577 431L599 451L619 513L736 679V820H0Z')
const knot=new Path2D('M575 425L595 413L619 387L665 360L710 351V522H619L585 480L568 468Z')

function eye(c:C,near:boolean,lid:number,dy:number,dx:number,shine:number){
  c.save()
  if(!near)c.transform(.459,0,-.017,.816,99.9,38.7)
  // Paint only inside the cream patch. Both pupils track the same
  // pass. The eyelid closes down to the cheek and follows its curve.
  const patch=new Path2D('M372 269Q385 223 415 226Q464 222 467 278L461 319Q414 318 378 334Z')
  if(near)paint(c,patch,tint(c,419,228,421,332,'#ecddbf','#f7eedb','#f8eed9'))
  else paint(c,patch,tint(c,419,228,420,329,'#e8d2ab','#f2e2c4','#f7ead1'))
  const left=386+lid*2,base=326,top=241+lid*68
  const lash=new Path2D()
  lash.moveTo(left,base)
  lash.bezierCurveTo(374+16*lid,289+30*lid,394,top-1,419,top)
  lash.bezierCurveTo(455,top+1,468-24*lid,283+31*lid,450,316)
  if(lid<.98){
    const iris=new Path2D(lash)
    iris.quadraticCurveTo(404,318,386,326)
    c.save();c.clip(iris)
    c.fillStyle=tint(c,412,241,414,320,'#b4b0b0','#fffcf7','#fffdf3')
    c.fillRect(370,231,97,109)
    const x=405+dx,y=297+dy
    oval(c,x,y,21.8,31.7,tint(c,x,y-25,x,y+28,'#08080e','#211516','#78401e'),.125,2.34,'#110c10')
    oval(c,x-2,y-1,16.8,24.5,'#09070b',.112)
    oval(c,x+7.2,y-12.6,5.22,6.9,'#fffefa',.1)
    if(shine>.03)oval(c,x+4,y+13,2.29*shine,2.41*shine,'#ffe6ab')
    c.restore()
  }
  paint(c,lash,null,4.8,'#1c1213')
  paint(c,'M380 329Q410 315 460 316Q408 320 380 329','#271b18')
  if(lid<.7){
    paint(c,'M397 '+(top+2)+'q18 5 35 0q-13 -6 -35 0','#140d12')
  }
  c.restore()
}

export type PassengerPose={nod:number,blink:number,dx:number,dy:number,shine:number,reach:number,rise:number}
function passengerPose(t:number,low:boolean):PassengerPose{
  const dawn=t>70
  const phase=low?0:t
  const beat=low?0:kicks.reduce((v,x)=>v+pulse(t,x+.23,.21),0)
  const look=low?0:dawn?ease(77.96,79.43,t)*(1-.86*windowed(t,81.4,83.53,85,86.87)):ease(19.71,21.76,t)
  const lean=low?0:dawn?ease(76.27,78.33,t):windowed(t,14.25,16,19.51,21.19)
  const blink=low?0:Math.max(...[15.8,18.71,21.42,77.81,81.18,84.44,87.23,89.83,92.21].map(p=>windowed(t,p-.09,p-.013,p+.032,p+.146)))
  const target=low?0:keys(phase,[[14,1],[15,-2],[15.6,3],[16.38,-2],[17.5,3],[18.25,-1],[19.24,4],[20.65,-1],[77,-2],[78,3],[79.4,-2],[80,-2],[81.34,1],[83,-4],[85,-1],[85.9,3],[87.32,-4],[89.3,1],[90.86,3],[92,-1]])
  const nod=low?0:Math.sin(phase*3.12)*.008+.038*look-.023*lean-.016*beat
  return {nod,blink,dx:target,dy:1.72*beat+3*lean-look*11,shine:.5+beat*.35,
    reach:4*lean,rise:1.81*look-2.12*beat-Math.sin(phase*3.52)*1.3}
}

function rider(c:C,image:HTMLImageElement,t:number,low:boolean,pose:PassengerPose){
  const plate=source(image)
  c.save()
  c.clip(knot)
  c.translate(578,444)
  c.rotate(low?0:.025+.042*Math.cos(9.5*t)+.022*Math.sin(t*15+1.2))
  c.drawImage(plate,-578,-444,820,820)
  c.restore()

  // The silhouette under the muzzle continues into the black nape.
  paint(c,'M343 421L545 367L575 414L590 439L547 451Q490 502 378 512Z','#2b2426')
  paint(c,'M367 464L528 412L482 464Q432 495 376 504Z','#f2e2d0')
  c.save()
  c.translate(469-pose.reach,463-pose.rise)
  c.rotate(pose.nod);c.translate(-469,-463)
  c.save();c.clip(face)
  c.drawImage(plate,0,0,820,820)
  c.restore()
  eye(c,true,pose.blink,pose.dy,pose.dx,pose.shine)
  eye(c,false,pose.blink,pose.dy,pose.dx,pose.shine)
  c.restore()
  c.save()
  c.clip(chest);c.drawImage(plate,0,0,820,820)
  c.restore()
  // Stitch the front half of the knot over the scarf.
  c.save();c.clip(new Path2D('M545 432L574 415L597 430L600 468L568 474L547 464Z'))
  c.drawImage(plate,0,0,820,820);c.restore()
}

export function carriageWindow(c:C,w:number,h:number,t:number,low:boolean,image:HTMLImageElement,arrive:number,crop=1,pose?:PassengerPose){
  if(arrive<=0)return
  const size=Math.min(w*(w/h<1.12?.796:.401),h*.716)
  const slide=low?0:1-arrive
  const x=w-size*.854+slide*size
  const y=h-size*.99
  c.save();c.translate(x,y);c.scale(size/820,size/820)
  // Window frame and Skunky share the *same* carriage transform. The
  // window is in the foreground. Its wood doesn't move with the city.
  const rim=new Path2D()
  const top=-(y+h*(1/crop-1))*820/size-60
  rim.moveTo(680,820);rim.lineTo(680,top+239)
  rim.quadraticCurveTo(680,top+107,576,top+69)
  rim.lineTo(180,top-54)
  rim.lineTo(900,top-54);rim.lineTo(900,820)
  paint(c,rim,tint(c,678,0,810,0,'#4b2b1d','#815635','#2d2122'),10,'#19151a')
  c.save();c.translate(19,0)
  paint(c,rim,null,17,'#ae7747')
  paint(c,rim,null,4.7,'#ffd58c');c.restore()
  paint(c,'M606 580 Q628 132 763 139L848 814H659Z',tint(c,648,325,762,350,'#261920','#653630','#a15332'),7,'#2c1e1c')
  // Carry the painted cross-section of the sill down to the frame
  // edge. Its upper moulding drops 48.4 units per 100 left of the paw.
  const plate=source(image)
  // It reaches further to the left than all the rest. So it is pushed in from beyond the
  // edge, and has joined the frame before that comes into the picture.
  const late=low?0:213*(1-ease(0,.146,arrive))
  c.save();c.translate(late,0);c.transform(1,-.484,0,1,0,1.54)
  c.drawImage(plate,0,plate.height*.75,plate.width*6/820,plate.height*.25,
              -328,615,332,205)
  c.fillStyle=tint(c,-236,0,0,0,'#3b1c128f','#371a1100')
  c.fillRect(-328,679,328,143)
  c.restore()
  rider(c,image,t,low,pose??passengerPose(t,low))
  c.save();c.globalCompositeOperation='screen'
  spot(c,223,433,224,203,t>70?'#ffd88230':'#ffdc871a','#ffd77700')
  c.restore()
  c.restore()
}
