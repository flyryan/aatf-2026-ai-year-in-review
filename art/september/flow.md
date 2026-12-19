# The Navier–Stokes shot

The lights in the opening and the lights above the observatory pool follow the same field. See [OpenAI’s illustration](https://openai.com/index/navier-stokes-solution/), [the description of the core and Figure 1](https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf#page=3) and [the inner reference profile, equation A.7 on page 129](https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf#page=129).

## What we calculated

In the variables of §3.1, let τ be the time remaining. Solve q − z²q^(2h) = τ. Then η = z / q^D, X = r² / (2q), D = ½ − h and A = ½ + h. On the inner reference interval, A.7 prescribes U = 4η and E = P (X / X_R)^0.1 / (1 + η²). The axial velocity is 4z / q and the azimuthal velocity is E / q^A. Incompressibility fixes the radial velocity by differentiating the axial velocity and multiplying by −r/2.

Each curve is an instantaneous streamline, integrated at τ = 1. Along it r² |u_z| is constant. The integration variable is log |z|, so even the very thin layer next to z = 0 gets enough samples. The clock and the azimuth use Simpson quadrature. Tracers on opposite sides wind in the same direction and leave by opposite ends. The tiny fast region narrows in radius like √τ and shortens like τ^D even as the particles stream out. We stop before τ reaches zero.

## Where the illustration takes liberties

The paper imposes a hierarchy of constants in A.6. For an illustration at screen scale we chose P = 11.25, X_R = 3 and h = 0.004. We selected 117 entry points, lengths, thicknesses and a camera angle using the public illustration as the silhouette reference. Gold is the film's visual link to the office windows. Light propagation and camera timing use a cinematic clock.

This depicts the explicit inner reference profile. It omits the regularization at the axis in Appendix B, the exterior, the oscillatory corrections and the rest of the proof. A moving highlight along a streamline is only a visual cue to direction. The proof concerns the equations for an idealized fluid subject to a specially constructed smooth force. It makes no prediction of infinite speed in a glass of water.

## Reproduce the model

Run `node --experimental-strip-types tools/navier-prep.mjs` and then `blender --background --factory-startup --python-exit-code 1 -P tools/navier-blender.py` from the project root. The script uses a fresh background process and writes the editable study under `working/september/blender/Observatory.blend`. The camera still lands in `working/qa/september/flow.png`.

`node --experimental-strip-types --test tests/navier.mjs` checks the profile, scaling, divergence, direction, first integral and quadrature. These checks exercise our illustration, separate from [the Lean proof](https://github.com/openai/NavierStokesAndEuler).

## Skunky at the pool rail

The camera rises from the water in front of Skunky and crosses the rail. Both paws have fixed positions on the curved bar. The head and body turn on separate pivots as the camera passes. The final view of each stays on screen when Skunky lifts his head. Dissolving to the full painting here would double his eyes and change his silhouette.

The head turns through five hand-drawn poses based on `art/september/september-portrait.webp`, `art/september/september-inbetweens.webp` and the painted profile in `public/september/witness.webp`. The eye socket in the last drawing anchors the blink and the upward glance. The torso and limbs use a 3D mesh.

Run `node --experimental-strip-types tools/navier-portrait.mjs --bake` and `node --experimental-strip-types tools/navier-coat.mjs --bake` to render the head, coat and grip sheets in `public/september`. Omit `--bake` to preview the angles in `working/qa/september/sculpt`.

Run `npm run navier` followed by `node --experimental-strip-types tools/navier-playback.mjs --full`. The offline test checks that each frame draws a single head and body at full opacity, including when seeking backward through the turn.

## The files behind the proof

The outgoing light follows the shortest import paths from `NavierStokes.lean` to every local dependency in [the published project](https://github.com/openai/NavierStokesAndEuler/tree/f9e8bc5b38b6e212696e8a30e3e91517af887bbd). The returning light waits for a file's last prerequisite. This gives 753 files including the root, 1,986 direct imports and 67 levels, excluding Mathlib and the separate Euler tree. Each point has a stable index in `src/september/imports.json`. The geometry, timing and illustrated paper cover are editorial choices. The animation shows the dependency order. It does not replay the agents' activity or execute a proof checker.

To reproduce the counts, save [the pinned source archive](https://codeload.github.com/openai/NavierStokesAndEuler/tar.gz/f9e8bc5b38b6e212696e8a30e3e91517af887bbd) as `working/september/research/ns-lean.tar.gz`. Run `python3 tools/navier-dependencies.py --check`. Omit `--check` to regenerate the diagram data and a local `module-key.txt` beside the archive. The tool reads the import lines directly from the tarball.
