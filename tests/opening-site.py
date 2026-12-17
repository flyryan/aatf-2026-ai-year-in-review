"""Play the published opening and compare its responses to the approved site build."""
from base64 import b64decode
from hashlib import sha256
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit
import argparse

from playwright.sync_api import sync_playwright, expect

cli = argparse.ArgumentParser()
cli.add_argument("url")
cli.add_argument("--phone", action="store_true", help="Use a portrait touch viewport in WebKit")
cli.add_argument("--quick", action="store_true", help="Seek through the film for a short preflight")
args = cli.parse_args()
root = Path(__file__).resolve().parents[1]
site = root / "working/overture/site"
base = args.url.rstrip("/") + "/"
host = urlsplit(base).netloc
kind = "webkit" if args.phone else "chrome"
out = root / "working/qa/hosted" / host.replace(":", "-") / kind
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.webkit.launch() if args.phone else pw.chromium.launch(channel="chrome")
    ctx = browser.new_context(viewport=dict(width=390, height=844) if args.phone else dict(width=1440, height=900),
                              is_mobile=args.phone, has_touch=args.phone, device_scale_factor=2 if args.phone else 1)
    p = ctx.new_page()
    def capture(label):
        if args.phone:
            # Playwright injects a style element for every WebKit screenshot,
            # which violates the site's CSP. Read the film canvas directly.
            src = p.evaluate("document.querySelector('#screen').toDataURL('image/jpeg', .88)")
            (out / f"{label}-film.jpg").write_bytes(b64decode(src.split(",", 1)[1]))
        else:
            p.screenshot(path=out / f"{label}.jpg", quality=88, caret="initial")

    def wait_until(predicate, timeout):
        # Keep the production CSP active. Playwright's wait_for_function uses eval.
        deadline = monotonic() + timeout
        while not p.evaluate(predicate):
            if monotonic() > deadline:
                raise AssertionError((predicate, errors))
            p.wait_for_timeout(70)

    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:240]) if m.type == "error" else None)
    p.on("request", lambda r: errors.append(r.url[:140]) if urlsplit(r.url).netloc not in ("", host) else None)
    p.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.add_init_script("""{
        window.seeks = 0
        window.Audio = new Proxy(window.Audio, {construct(T,args){
          window.track = new T(...args)
          track.addEventListener('seeking',()=>window.seeks++)
          return track
        }})
        window.addEventListener("securitypolicyviolation", e => console.error(e.violatedDirective, e.blockedURI))
    }""")
    response = p.goto(base)
    assert response.status == 200 and p.url == base, (p.url, response.status)
    assert "noindex" in response.headers.get("x-robots-tag", "")
    expect(p.locator('meta[name="robots"]')).to_have_attribute("content", "noindex,nofollow")
    expect(p.locator("#start .invitation")).to_have_text("Play opening", timeout=20000)
    assert not errors, errors
    capture("poster")
    if args.phone:
        p.tap("#start")
    else:
        p.click("#start")
    expect(p.locator("body")).to_have_attribute("data-state", "playing")
    wait_until("track.currentTime > .3 && !track.paused && !track.muted", 8)
    print(kind, "started with sound", flush=True)
    for t, cue in [(9, "January 2"), (15, "writes a five"), (24, "city"), (31, "Navier"),
                   (36, "spiral"), (38, "5 agents wrote code in parallel"),
                   (42, "10,000 agents had solved a Millennium Prize Problem"), (49, "turns the page")]:
        if args.quick:
            p.evaluate("""t=>{const r=document.querySelector('#position');r.value=t;r.dispatchEvent(new Event('input'))}""", t)
        wait_until(f"Number(document.querySelector('#position').value)>={t}", 18)
        expect(p.locator("#caption")).to_contain_text(cue)
        wait_until("!track.seeking && !track.paused", 3.5)
        delta = p.evaluate("Math.abs(track.currentTime - Number(document.querySelector('#position').value))")
        assert delta < .10, (t,delta)
        capture(t)
        print(kind, t, "audio offset", round(delta,3), flush=True)
    expect(p.locator("#replay")).to_be_visible(timeout=9000)
    expect(p.locator("#position")).to_have_value("52")
    if not args.quick:
        assert p.evaluate("window.seeks") == 0, "Audio was restarted during continuous playback"
    p.click("#info")
    expect(p.locator("#notes")).to_be_visible()
    expect(p.locator("#notes a")).to_have_count(5)
    expect(p.locator('#notes a[href^="https://www.claymath.org/"]')).to_be_visible()
    p.click("#close")
    p.click("#replay")
    wait_until("track.currentTime > .12 && track.currentTime < 3 && !track.paused", 3)
    p.click("#screen")
    expect(p.locator("body")).to_have_attribute("data-state","paused")
    assert not errors, errors
    print(kind, "reached 52s, opened sources and replayed", flush=True)
    # A muted passage in the file still advances the audio clock. Decode the
    # score the browser actually loaded and check each ear through the reveal.
    floor = p.evaluate("""async () => {
        const bytes = Uint8Array.from(atob(track.currentSrc.split(',')[1]), c => c.charCodeAt(0))
        const ctx = new OfflineAudioContext(2, 1, 48000)
        const score = await ctx.decodeAudioData(bytes.buffer)
        const step = score.sampleRate / 10
        let quietest = 1
        for (let channel = 0; channel < 2; channel++) {
            const pcm = score.getChannelData(channel)
            for (let i = 36 * score.sampleRate; i < 45 * score.sampleRate; i += step) {
                let power = 0
                for (let j = i; j < i + step; j++) power += pcm[j] * pcm[j]
                quietest = Math.min(quietest, power / step)
            }
        }
        return 10 * Math.log10(quietest)
    }""")
    assert floor > -38, f"Music drops out during the comparison ({floor} dBFS)"
    print(kind, "quietest 100 ms from 36 to 45s", round(floor, 1), "dBFS", flush=True)
    if not args.phone:
        paths = [f for f in site.rglob("*") if f.is_file() and f.name != "_headers"]
        for f in paths:
            path = "" if f.name == "index.html" else f.relative_to(site).as_posix()
            # Use the same network path as the player. The shared zone prepends
            # its crawler policy to robots.txt, so compare the site's part.
            status, digest, robots = p.evaluate(r"""async path=>{
              const r=await fetch('/'+path,{cache:'no-store'})
              let bytes=await r.arrayBuffer()
              if(path==='robots.txt'){
                const own=new TextDecoder().decode(bytes).split('# END Cloudflare Managed Content').pop()
                bytes=new TextEncoder().encode(own.trimStart())
              }
              const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
              return [r.status,Array.from(hash,v=>v.toString(16).padStart(2,'0')).join(''),r.headers.get('x-robots-tag')]
            }""", path)
            assert status == 200 and digest == sha256(f.read_bytes()).hexdigest(), (path, status, digest)
            assert "noindex" in robots, path
        assert not errors, errors
        for path in ["research/", "AATF-2026-Editorial-Outline.html", "AATF-AI-Year-in-Review-2026.html", "_headers"]:
            assert p.evaluate("async path=>(await fetch('/'+path)).status", path) == 404, path
        print(len(paths), "files verified against local build, unpublished paths absent")
    browser.close()
print("PASS", kind, base)
