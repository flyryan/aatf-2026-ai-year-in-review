#!/bin/bash
# The pictures of "Look around", from the project's own history:
#   art/ending/films/pictures.sh <folder with the pictures of stories.json>
# All 16:9, 1280 wide, on the hall's night blue. Strips are cut to the rows that
# show the point, and frame numbers at the edge of two work pictures are cut off.
set -e
from=$1 to=$(cd "$(dirname "$0")/../../.." && pwd)/public/ending/films
put(){ magick "$from/$2" ${3:+-crop} ${3:+"$3"} ${3:++repage} -resize 1280x720 -background '#081929' -gravity center -extent 1280x720 -quality 76 -define webp:method=6 "$to/$1.webp"; }
put swirl-1 swirl-1-old-and-gold-model.jpg
put swirl-2 swirl-2-lights-only.jpg
put swirl-3 swirl-3-film.jpg
put firstcut-1 firstcut-1-prototype.jpg
put firstcut-2 firstcut-2-film.jpg
put windmill-1 windmill-2-blender.jpg
put windmill-2 windmill-1-bell-before-after.jpg
put windmill-3 windmill-3-film.jpg
put butterfly-1 butterfly-2-video-reference.jpg 1411x795+0+0
put butterfly-2 butterfly-1-wrong-landing.jpg
put butterfly-3 butterfly-3-profile.jpg
put butterfly-4 butterfly-4-film-front.jpg
put butterfly-5 butterfly-5-film-landing.jpg
put typing-1 typing-1-first-paws.jpg 750x468+0+0
put typing-2 typing-2-video-reference.jpg
put typing-3 typing-3-rebuilt-paw.jpg 752x672+0+0
put typing-4 typing-4-film.jpg
put pool-1 pool-1-video-reference.jpg
put pool-2 pool-2-blender.jpg
put pool-3 pool-3-first-browser.jpg
put pool-4 pool-5-film-face.jpg
put pool-5 pool-6-film-vortex.jpg
put dial-1 dial-1-countdown.jpg
put dial-2 dial-2-lock-and-sparks.jpg
put dial-3 dial-3-film.jpg
put proved-1 proved-1-first.jpg 277x156+22+2
put proved-2 proved-2-solid-gold.jpg 1230x692+20+4
put proved-3 proved-3-film-forming.jpg
put proved-4 proved-4-film.jpg
put pencil-1 pencil-1-before.jpg
put pencil-2 pencil-2-redrawn.jpg
put pencil-3 pencil-3-film.jpg
