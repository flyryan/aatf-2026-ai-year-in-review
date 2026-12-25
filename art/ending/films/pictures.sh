#!/bin/bash
# The pictures of "Look around", from the project's own history:
#   art/ending/films/pictures.sh <folder with the pictures of stories.json>
# All 16:9, 1280 wide, on the hall's night blue. Strips are cut to the rows that
# show the point, and frame numbers at the edge of two work pictures are cut off.
# Those that show the film as it is come from the film itself: film.mjs.
set -e
from=$1 to=$(cd "$(dirname "$0")/../../.." && pwd)/public/ending/films
put(){ magick "$from/$2" ${3:+-crop} ${3:+"$3"} ${3:++repage} -resize 1280x720 -background '#081929' -gravity center -extent 1280x720 -quality 76 -define webp:method=6 "$to/$1.webp"; }
put swirl-1 swirl-1-old-and-gold-model.jpg
put swirl-2 swirl-2-lights-only.jpg
put firstcut-1 firstcut-1-prototype.jpg
put windmill-1 windmill-2-blender.jpg
put windmill-2 windmill-1-bell-before-after.jpg
put butterfly-1 butterfly-2-video-reference.jpg 1411x795+0+0
put butterfly-2 butterfly-1-wrong-landing.jpg
put butterfly-3 butterfly-3-profile.jpg
put typing-1 typing-1-first-paws.jpg 750x468+0+0
put typing-2 typing-2-video-reference.jpg
put typing-3 typing-3-rebuilt-paw.jpg 752x672+0+0
put pool-1 pool-1-video-reference.jpg
# What the camera sees, and the room from above, close enough to find the red arrow.
magick -size 1280x720 xc:'#081929' \( "$from/pool-2-room.png" -crop 412x432+330+0 +repage -filter Lanczos -resize 687x720! \) -composite \
  \( "$from/pool-2-above.png" -crop 250x306+168+0 +repage -filter Lanczos -resize 589x720! \) -geometry +691+0 -composite -quality 84 -define webp:method=6 "$to/pool-2.webp"
put pool-3 pool-3-first-browser.jpg
put dial-1 dial-1-countdown.jpg
put dial-2 dial-2-lock-and-sparks.jpg
put proved-1 proved-1-first.jpg 277x156+22+2
put proved-2 proved-2-solid-gold.jpg 1230x692+20+4
put pencil-1 pencil-1-before.jpg
put pencil-2 pencil-2-redrawn.jpg
