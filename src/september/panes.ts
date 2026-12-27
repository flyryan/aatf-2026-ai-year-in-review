// Coordinates on the 2060 px tower painting, relative to (1150,100).
// The windows go all the way round. About fifty of a hundred face us, so
// these 26 are the caption's 26 percent, though they fill half of this side.
// Each balcony hides a different amount of glass. The two spring points
// and the feet follow opposite sides of each painted stone mullion.
type Arch=[tipX:number,tipY:number,leftX:number,leftY:number,rightX:number,rightY:number,
  sillLeftX:number,sillLeftY:number,sillRightX:number,sillRightY:number]
const arches:Arch[]=[
  [181,773,165,799,196,795,163,883,196,885],
  [230,770,211,794,249,793,211,885,252,885],
  [281,767,259,793,304,793,261,885,308,885],
  [334,765,313,790,357,788,317,885,362,884],
  [385,765,367,789,404,789,372,883,414,882],
  [433,767,420,791,450,789,428,881,459,880],

  [447,616,439,634,458,637,448,703,467,705],
  [416,609,403,630,430,632,409,700,437,702],
  [371,606,354,629,391,630,358,698,397,699],
  [324,606,304,630,345,628,307,698,349,698],
  [274,610,255,632,294,632,257,701,299,699],
  [228,615,210,637,245,636,210,706,248,702],

  [226,484,210,507,241,502,210,560,243,554],
  [268,476,250,497,287,496,252,553,292,549],
  [314,471,297,493,333,491,299,548,337,547],
  [358,472,343,492,373,495,346,547,378,548],
  [399,476,388,497,413,497,393,550,419,553],

  [384,363,375,380,397,380,378,421,402,424],
  [345,359,333,379,364,378,335,418,368,420],
  [306,358,290,379,324,376,291,418,327,418],
  [264,362,249,381,281,379,250,424,284,419],

  [261,263,245,283,276,282,245,314,278,311],
  [300,259,285,279,314,278,286,310,317,309],
  [337,261,325,280,350,281,326,310,354,311],

  [305,183,297,196,314,197,298,215,317,216],
  [260,185,250,199,271,196,250,221,272,218],
]

export const towerScale=1000/2060
export const panes=arches.map(([x,y,l,a,r,b,p,h,q,k],j)=>{
  const on=j===0?110.53:111.78+.104*j
  const sill=(h+k)/2
  // The far side of the arch falls away more steeply as the floor curves.
  const glass='M'+p+' '+h+'L'+l+' '+a+
    ' Q'+l+' '+(y+5)+' '+x+' '+y+' Q'+r+' '+(y+5)+' '+r+' '+b+
    ' L'+q+' '+k+'Z'
  return {on,glass,top:x,y,width:r-l,sill,mid:(x*.55+(p+q)*.225),light:y+(sill-y)*.51}
})
