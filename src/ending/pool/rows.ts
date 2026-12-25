import {unpack} from '../../overture/plates.ts'

// Skunky's coat and his head are paintings of 33 and 30 megabytes, with a hundred
// angles in rows. A browser gives a painting to the graphics card whole, at its first
// use, and Chrome needs 26 milliseconds for that, in the middle of a picture of the
// film. So each row becomes a painting of its own, and they go over one by one.
type Draw=(image:CanvasImageSource,...at:number[])=>void
// One unpacked picture, as soon as it is there. Whoever has left by then gets none.
function* one(work:Promise<ImageBitmap>):Generator<void,ImageBitmap>{
  const got:{here?:ImageBitmap,failed?:unknown,over?:true}={}
  work.then(b=>{if(got.over)b.close();else got.here=b},e=>{got.failed=e??Error('row')})
  try{
    while(!got.here){if(got.failed)throw got.failed;yield}
    const b=got.here;got.here=undefined
    return b
  }finally{got.over=true;got.here?.close()}
}
export class Rows{
  private all=new Map<CanvasImageSource,{tile:number,rows:ImageBitmap[]}>()
  // Whoever draws the painting on this canvas gets the row that is asked for. As long
  // as that is not there, it is the painting itself, as everywhere else in the film.
  serve(c:CanvasRenderingContext2D){
    const draw=c.drawImage.bind(c) as Draw
    c.drawImage=((image,x,y,...at)=>{
      const cut=this.all.get(image),row=cut?.rows[Math.floor(y/cut.tile)]
      if(row)draw(row,x,y%cut!.tile,...at);else draw(image,x,y,...at)
    }) as Draw as typeof c.drawImage
  }
  // One row for every picture of the film. `use` draws it for the first time.
  *cut(image:HTMLImageElement,tile:number,use:(row:ImageBitmap)=>void):Generator<void>{
    const whole=yield* one(image.decode().then(()=>unpack(image))),rows:ImageBitmap[]=[]
    this.all.set(image,{tile,rows})
    try{
      for(let y=0;y<whole.height;y+=tile){
        const row=yield* one(createImageBitmap(whole,0,y,whole.width,tile))
        rows.push(row);use(row)
      }
    }finally{whole.close()}
  }
  drop(){for(const {rows} of this.all.values())for(const row of rows)row.close();this.all.clear()}
}
