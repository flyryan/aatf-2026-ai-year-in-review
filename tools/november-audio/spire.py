"""An overlapping last bow for Tomorrow and the pickup to No Push."""
from pathlib import Path
import runpy
from types import SimpleNamespace

import numpy as np

# Use the same singers, organ stops and stage as the flight. The first
# three beats stay on E. The voices change together with the camera
# at +.370, thinning to a single line on its way into the vortex.
def carry():
    piece = Path(__file__).resolve().parents[1]/"riemann-score.py"
    band = SimpleNamespace(**runpy.run_path(str(piece)))
    band.seats()
    band.s.j.seed(1120)
    beat = .4275
    def at(q):
        return .370+q*beat

    def voices():
        for q, length, chord, g, linked in [
            (-3, 3, [52, 59, 68, 76], -26.7, ""),
            (0, 4, [52, 61, 69, 76], -29.4, "BS"),
            (4, 4, [None, 59, 68, 76], -33.6, "S"),
            (8, 4, [None, None, None, 73], -39, ""),
        ]:
            for seat, note, trim in zip("BTAS", chord, [-.37, -.63, -.8, -1.23]):
                if note:
                    band.sing(seat, at(q), note, g+trim, beat*length,
                              "ah" if q<=0 else "oh", "f" if q<=0 else "mf",
                              3.9 if q<0 else -3.4, seat in linked)
        for desk, n, g in (("pedal", 40, -29.7), ("manual", 59, -31.6),
                          ("trombone", 52, -28.1), ("violins", 88, -24.9)):
            band.play(desk, at(-3), n, g, 3*beat, attack=.24, tail=.49, room=.96, shape=3.2)
        for q, key in [(-3, 76), (-2, 78), (-1, 80)]:
            band.play("violins-soft", at(q)-.036, key, -25.8, beat, tail=.24, room=.85)
            band.play("horn", at(q)-.043, key-24, -24.8, beat+.036, tail=.24, room=.91)
        for j, n in enumerate((76, 71, 68, 71, 76, 80)):
            band.play("short-violins", at(-3+j*.5), n, -29.1+.52*j, .144, tail=.114, room=.72)
    x = band.s.a.perform(-2, 8, [(20261120, voices)], [-2,0,6], [1.31,1.3,1.05])
    t = band.s.time(10)-2
    # As the lower instruments of No Push arrive on beat one, let
    # the new E give up its weight and leave the held soprano clear.
    weight = np.interp(t, [-2, .30, .57, 1.30, 4.5], [1.08, 1.08, .83, .65, .72])
    return x*weight[:,None]
