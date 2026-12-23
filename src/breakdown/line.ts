import {CanvasTexture} from 'three'
import {left,next,rows,voice} from '../opus/words.ts'

// The empty line after the poem. Whatever is typed goes down on the page in
// the same hand as the lines before it, and nowhere else.
export class EmptyLine{
  text=''
  // Where the writing ends, as a part of the page's width.
  end=left
  constructor(readonly verse:CanvasTexture){}
  write(text:string){
    if(text===this.text)return
    this.text=text
    const canvas=this.verse.image as HTMLCanvasElement,c=canvas.getContext('2d')!,{width:w,height:h}=canvas,tall=h/rows,top=next.row*tall
    // Until something is typed, the line keeps the film's own next words.
    const line=text.replace(/\s+/g,' ').trimStart()||next.text
    c.save();c.beginPath();c.rect(0,top-tall*.12,w,tall*1.12);c.clip()
    c.fillStyle='#000';c.fillRect(0,top-tall*.12,w,tall*1.12)
    c.font=voice.you.replace(' ',' '+next.size+'px ')+', serif';c.textBaseline='alphabetic';c.fillStyle='#d80000'
    // It is written narrower first, and only then smaller.
    const wide=c.measureText(line).width||1,room=w*(.975-left),across=Math.min(next.stretch,Math.max(.92,room/wide)),small=Math.min(1,room/(wide*across))
    c.translate(w*left,top+tall*.675);c.scale(across*small,small);c.fillText(line,0,0);c.restore()
    this.end=text?left+wide*across*small/w:left
    this.verse.needsUpdate=true
  }
}
