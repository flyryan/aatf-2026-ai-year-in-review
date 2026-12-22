# The harbour singer

The starting point was the [September sky whale](../../public/september/whale.webp). The December camera needs the other side of the animal, the underside of the flippers and the way the tail twists in a bank. [NOAA’s field guide, page 9](https://repository.library.noaa.gov/view/noaa/42208/noaa_42208_DS3.pdf#page=9) and [the species profile](https://www.fisheries.noaa.gov/species/humpback-whale) helped with the long pectorals, small dorsal, tubercles, flukes and throat pleats. No outside art or model is embedded.

Run `blender -b --factory-startup --python-exit-code 1 -P tools/astra/humpback.py -- --proof` from the repo root. This produces the neutral mesh in `working/december/astra/model/Cantabile.blend`, four studio views, and the compact [film asset](humpback.json). The pose, light and moving surface markings are computed by the player. The Blender proofs use simple material zones to check the silhouette.

The source is metric, about 16 metres from nose to fluke. Mesh order is longitudinal, one pole at either end of each surface and closed rings in between. Each vertex uses three signed 16-bit film coordinates in little-endian order at 3,600 units per metre. Round details share a parametric ellipsoid. [The reader](../../src/astra/body.ts) rebuilds the triangles and smooth normals and also recovers each vertex’s position along the spine or flipper.

Check with `node --test tests/astra-singer.mjs`. Also inspect the saved blend from the side, above, and below. The animal’s origin is at swimming depth, so its belly belongs below the stage’s horizontal plane. The Blender render audit should report only that warning, with no loose parts, reversed surfaces, overlapping faces or missing resources.
