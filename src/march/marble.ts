import {type C,oval,spot,paint} from '../overture/paint.ts'

export function glass(c:C,x:number,y:number,d:number,strand?:(c:C)=>void){
  const r=16.3
  c.save()
  spot(c,x+4.4,y+1,27,13,'#441705cf','#45170700')
  spot(c,x,y+1,14,6,'#210e06e9','#37160400')
  c.translate(x,y-r+2.3)
  const g=c.createRadialGradient(-6,-9,1,0,-2,r+1)
  g.addColorStop(0,'#fff89a');g.addColorStop(.17,'#ff8354')
  g.addColorStop(.52,'#d03021');g.addColorStop(.81,'#7c1514');g.addColorStop(1,'#f34a24')
  const circle=oval(c,0,0,r,r,g,0,1.87,'#4d1812')
  c.save()
  c.clip(circle)
  // The glass turns with the rolling ball. The reflection stays on the
  // side facing the window as the strands inside move past.
  if(strand)strand(c)
  else{
    c.rotate(d/r)
    paint(c,'M-18 -8Q-8 -13 6 -2Q11 3 16 0Q10 10 -1 2Q-11 -10 -18 -1Z','#ffac5269')
    paint(c,'M-18 -3Q-8 -12 5 -1Q12 3 16 -1',null,1.42,'#ffc78a87')
  }
  c.restore()
  paint(c,'M-14 1Q-13 13 -1 15Q12 15 15 2Q8 11 -7 6Z','#ff6e3f9d')
  paint(c,'M-12 6Q-6 16 7 11Q-3 18 -12 6Z','#ffd87a')
  oval(c,-5,-9,5.9,3.44,'#fffde2',-.51)
  oval(c,3.14,-10,1.61,1.61,'#fffde2')
  paint(c,'M-14 -3C-10 -20 11 -19 14 -4',null,.89,'#ffcab2')
  c.restore()
}
