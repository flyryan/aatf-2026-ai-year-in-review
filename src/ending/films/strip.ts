import type {BufferAttribute,Mesh} from 'three'
import {ground,page} from '../../opus/land.ts'

// The town's own `drape` looks up the facet under every corner of a strip each
// time. The facets do not move sideways, so here that is done once: three
// corners of the land and how much each of them counts.
export class Strip{
  private readonly rest:Float32Array
  private readonly from:Uint16Array
  private readonly share:Float32Array
  private over=NaN
  constructor(readonly mesh:Mesh,columns=60,rows=38){
    const p=this.rest=(mesh.geometry.getAttribute('position').array as Float32Array).slice(),n=p.length/3,w=columns+1
    this.from=new Uint16Array(n*3);this.share=new Float32Array(n*4)
    for(let k=0;k<n;k++){
      const x=p[k*3],z=p[k*3+2],u=Math.min(columns-.001,Math.max(0,(x/page.w+.5)*columns)),v=Math.min(rows-.001,Math.max(0,(z/page.d+.5)*rows))
      const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*w+i
      const [q,s]=(i+j)%2?a+b<1?[[o,o+1,o+w],[1-a-b,a,b]]:[[o+w+1,o+w,o+1],[a+b-1,1-a,1-b]]:a>b?[[o,o+1,o+w+1],[1-a,a-b,b]]:[[o,o+w,o+w+1],[1-b,b-a,a]]
      this.from.set(q,k*3);this.share.set([...s,ground(x,z)],k*4)
    }
  }
  // `key` says which shape of the land this is. The same one is not laid twice.
  lay(field:ArrayLike<number>,key:number){
    if(this.over===key)return
    this.over=key
    const {rest,from,share}=this,{position,normal}=this.mesh.geometry.attributes as Record<string,BufferAttribute>
    const p=position.array as Float32Array,n=normal.array as Float32Array
    for(let k=0,o=0,s=0;o<p.length;k+=3,o+=3,s+=4)p[o+1]=rest[o+1]+field[from[k]]*share[s]+field[from[k+1]]*share[s+1]+field[from[k+2]]*share[s+2]-share[s+3]
    for(let o=0;o<p.length;o+=9){
      const ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=(Math.sqrt(x*x+y*y+z*z)||1)*(y<0?-1:1)
      for(let k=o;k<o+9;k+=3){n[k]=x/l;n[k+1]=y/l;n[k+2]=z/l}
    }
    position.needsUpdate=normal.needsUpdate=true
  }
}
