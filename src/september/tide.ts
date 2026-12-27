// Where the water of September's river painting lies, for the tool that mirrors the city in it
// (art/september/tide.mjs), the shader and the canvas river. Pixels of the painting.
// The painting stands upright 1,075 metres off. The river's own surface meets it on row 810.7.
export const layout={width:2060,height:1159,top:735,shore:84,guard:20,mirror:415,rows:519}
export const meets=810.7
const smooth=(a:number,b:number,x:number)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
// Near the city each street is mirrored at its own quay. The sky high above it lies in the water
// close to us, where there is one flat surface for all, with one line.
export const eases=[800,1150] as const
export const far=(line:number,y:number)=>line+(meets-line)*smooth(...eases,y)
