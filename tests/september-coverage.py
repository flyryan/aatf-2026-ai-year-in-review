"""Run after npm run september with uv run --offline --with playwright python tests/september-coverage.py."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright
from film_browser import engine, silence

root = Path(__file__).resolve().parents[1]
url = (root / 'AATF-2026-September.html').as_uri()
sheet = json.loads((root / 'art/september/cues.json').read_text())
bar = 60 * sheet['beats'] / sheet['bpm']
starts = [item['bar'] * bar for item in sheet['shots']]
end = round(sheet['bars'] * bar)
# Include chapter transitions, the frame where the river stops being drawn
# under the clouds, and both sides of the portrait layout breakpoint.
times = sorted(set(range(end)) | set(starts) | {10.95, 19.83, 68.4, 119.8, 181.18, end - .02})
sizes = [(960, 360), (1120, 360), (800, 450), (554, 512), (600, 512), (390, 844), (320, 794)]


def coverage(page, width, height):
    return page.evaluate("""([w,h,start,frames,stills])=>{
      const screen=document.querySelector('#screen'), c=screen.getContext('2d')
      const small=document.createElement('canvas')
      small.width=192;small.height=108
      const q=small.getContext('2d',{willReadFrequently:true})
      function draw(t,still,color){
        // A repeat of a held Navier frame is a deliberate no-op.
        // Visit another shot first, as a direct seek would.
        if(still)capture(start+30,w,h)
        c.fillStyle=color;c.fillRect(0,0,w,h)
        capture(start+t,w,h,still)
        q.drawImage(screen,0,0,small.width,small.height)
        return q.getImageData(0,0,small.width,small.height).data
      }
      const failures=[]
      capture(start,w,h)
      for(const still of [false,true]){
        for(const t of still?stills:frames){
          const a=draw(t,still,'#ff00ff'), b=draw(t,still,'#00ff00')
          // Count pixels carrying the previous colour through the grade.
          // Ignore antialiasing and small GPU rounding differences.
          let count=0
          for(let j=0;j<a.length;j+=4){
            if(a[j]-b[j]>8 && b[j+1]-a[j+1]>8 && a[j+2]-b[j+2]>8)count++
          }
          if(count>2)failures.push({t,still,count})
        }
      }
      return failures
    }""", [width, height, sheet['start'], times, [t + .34 for t in starts]])


with sync_playwright() as pw:
    browser = pw.webkit.launch() if engine == 'webkit' else pw.chromium.launch(channel='chrome', args=['--mute-audio'])
    page = browser.new_page(offline=True)
    silence(page)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url + '?capture')
    page.wait_for_function("typeof capture === 'function'")
    page.evaluate('document.fonts.ready')
    for w, h in sizes:
        leaks = coverage(page, w, h)
        print(w, h, len(times), 'moving frames and', len(starts), 'stills', leaks[:4], flush=True)
        assert not leaks, (w, h, leaks)
    # Turn the player while the city is under glass. The picture has to match
    # one drawn at the new size from the start, not the old one squeezed in.
    turned = """async(before)=>{
      const screen=document.querySelector('#screen')
      for(const [w,h] of [...before,[540,960]])capture(%s,w,h)
      const small=document.createElement('canvas');small.width=54;small.height=96
      const q=small.getContext('2d');q.drawImage(screen,0,0,54,96)
      return [...q.getImageData(0,0,54,96).data]
    }""" % (sheet['start'] + 66.4)
    first = page.evaluate(turned, [[1600, 900]])
    page.reload()
    page.wait_for_function("typeof capture === 'function'")
    page.evaluate('document.fonts.ready')
    fresh = page.evaluate(turned, [])
    change = sum(abs(a - b) for a, b in zip(first, fresh)) / len(fresh)
    print('rotation', round(change, 3), flush=True)
    assert change < 1, change
    assert not errors, errors
    browser.close()
