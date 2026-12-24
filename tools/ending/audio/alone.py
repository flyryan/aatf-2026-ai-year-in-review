# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The landing's sound for a film that ends with the landing.

    uv run --python 3.10 --offline tools/ending/audio/alone.py

    public/ending/landing.m4a   December's sound and the landing behind it

Everything up to the glow is the music and the room of print.py, played again
from the same notes. The violin that carries the credits stays away, the fifth
note rings out, and the room fades with the picture's last second.
"""
import json

import numpy as np

import join
import print as desk_
import sounds
from stage import at, beat, duration, frames, gain, keep, loudness, parts, pre, ramp, read, root, save, sr

LENGTH = 56.                                                # `alone` in src/ending/timing.ts


def main():
    assert f"alone={LENGTH:.0f}" in (root/"src/ending/timing.ts").read_text()
    parts.mkdir(parents=True, exist_ok=True)
    desk_.play("landing")
    info = json.loads((parts/"landing.json").read_text())
    stems = {k: desk_.fetch(f"landing-{k}") for k in info["stems"]}
    rest = sum(x for k, x in stems.items() if k not in ("red", "gold"))
    low = desk_.signal.butter(2, 30, fs=sr, btype="highpass", output="sos")

    def balance(lead):
        x = lead+desk_.clear(rest, lead)
        return desk_.signal.sosfilt(low, x, axis=0).astype("f4")
    # As loud as in the long version, where the violin is counted too.
    trim = gain(desk_.TARGET["landing"]-loudness(desk_.window(balance(stems["red"]+stems["gold"]), "landing"))[0])
    music = balance(stems["gold"])*trim
    carry = np.zeros_like(music)
    nxt = read(root/"working/december/audio/Next.wav", 2)
    carry[:len(nxt)] = nxt
    music = music+desk_.speaker(carry)
    fx = sounds.Effects()
    sounds.landing(fx)
    whole = music+fx.finish()
    whole = whole*desk_.limiter(whole)
    t = np.arange(len(whole))/sr-pre
    out = whole*(1-ramp(t, LENGTH-1.6, LENGTH-.05))[:, None]
    save("Alone", out[:frames(pre+LENGTH)])
    # The same music as in the long version, sample for sample but for the
    # encoder's rounding, until the glow begins.
    try:
        long = join.load("Handles")
        a, b = frames(pre+1), frames(pre+50.5)
        off = np.abs(long[a:b]-out[a:b]).max()
        print(f"against the long version up to the glow: at most {20*np.log10(off+1e-9):.0f} dB")
    except FileNotFoundError:
        pass
    print(f"last five seconds {loudness(out[frames(pre+51):frames(pre+56)])[0]:.1f} LUFS")
    join.main("Alone", LENGTH, "landing.m4a")


if __name__ == "__main__":
    main()
