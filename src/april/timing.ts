// Absolute film time, in seconds. April follows the 169-second March cut.
const glass=169
const proof=glass+24
const flight=proof+10
const press=flight+8
const rally=press+10
export const april={glass,test:glass+6,access:glass+16,proof,flight,press,rally,
  card:rally+4.42,results:rally+5.24,end:rally+11} as const
