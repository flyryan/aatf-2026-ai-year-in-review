// Every time on screen stands with its date, written the same way everywhere:
// 'December 17, 7:29 PM', and where a phone has no room for it 'Dec 17, 7:29 PM'.
// Minutes are counted from midnight on that day of December 2026. A clock that runs
// past midnight, or on into the new year, turns its date over by itself.
export function moment(day:number,minutes:number,short=false){
  const all=Math.floor(minutes+1e-6),d=day+Math.floor(all/1440),m=(all%1440+1440)%1440,h=Math.floor(m/60)
  const date=d>31?(short?'Jan ':'January ')+(d-31):(short?'Dec ':'December ')+d
  return date+', '+(h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' AM':' PM')
}
