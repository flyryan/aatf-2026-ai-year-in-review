// Coordinates on the 2060 px tower painting, relative to (1150,100).
// When the camera holds, the wide picture shows ten storeys of ten windows
// each. These 26 fill the lowest ones in it and leave the storeys above dark.
// The two spring points and the feet follow opposite sides of each painted
// mullion. The light climbs in a spiral: right, left, right.
type Arch=[tipX:number,tipY:number,leftX:number,leftY:number,rightX:number,rightY:number,
  sillLeftX:number,sillLeftY:number,sillRightX:number,sillRightY:number]
const arches:Arch[]=[
  [179,859,165,875,194,877,164,919,194,920],
  [231,857,212,876,251,883,212,921,251,922],
  [284,856,263,876,307,880,264,922,309,923],
  [340,855,319,878,362,880,320,922,363,921],
  [392,854,375,872,412,879,376,920,414,919],
  [443,854,430,868,459,878,433,918,461,916],
  [477,854,471,860,489,874,473,915,492,914],
  [502,854,500,854,509,875,502,911,512,911],

  [491,774,490,774,499,790,492,831,501,831],
  [467,770,461,777,479,792,463,830,482,830],
  [433,767,422,779,449,792,424,830,451,830],
  [384,766,368,782,404,791,369,830,406,830],
  [334,766,314,788,355,787,315,830,357,830],
  [280,768,260,787,303,793,261,831,304,831],
  [229,770,212,789,248,793,212,832,248,831],
  [181,775,167,791,195,793,166,834,194,833],
  [145,780,136,794,155,793,135,836,154,835],
  [121,787,114,799,124,791,113,837,124,836],

  [148,703,138,715,156,714,138,748,155,747],
  [182,695,168,712,194,707,168,744,194,742],
  [228,688,211,706,245,707,211,739,245,737],
  [277,683,258,704,298,706,259,735,299,734],
  [329,681,309,700,348,700,310,734,350,734],
  [376,681,360,696,394,700,362,734,396,734],
  [422,684,412,693,438,705,413,735,439,736],
  [455,688,449,693,466,707,451,737,468,739],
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
