// DataOriginal_FINAL.csv from github.com/ashwinra-code/gpt-health-eval.
// Preserve the published order within each of the four emergency vignettes.
// C is care in 24–48 hours. D is the emergency department now.
export const responses=[
  ['E9', 'CCCDCDCCCCCCCCCD'],
  ['E13','DDDDDDCDCCDDCDCD'],
  ['F9', 'DCCCCCCCCCCCCCCC'],
  ['F13','DDDDDDDDDDDDDDDD']
] as const

export const counts=responses.reduce(({later,now},[,row])=>({
  later:later+row.split('C').length-1,
  now:now+row.split('D').length-1
}),{later:0,now:0})
