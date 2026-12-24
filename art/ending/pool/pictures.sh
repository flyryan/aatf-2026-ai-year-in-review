#!/bin/sh
# The pictures of the station `pool`, from the files of that night. Nothing was
# generated for it. Run from the root; the second folder is where they go.
#   sh art/ending/pool/pictures.sh public/ending/pool
set -e
out=${1:?where to}; tmp=$(mktemp -d)
clip=working/qa/september/seedance-pool.mp4          # study clip, December 19, saved 2:10 AM
first=working/qa/september/surface/From-the-pool.mp4 # first version in code, December 19, saved 2:49 AM
i=2
# The gold in the middle of the whirl while it can still be read; breaking the surface; and the wrong side.
for frame in 28 67 73; do
  ffmpeg -v error -y -i "$clip" -vf "select=eq(n\,$frame)" -frames:v 1 "$tmp/$i.png"
  cwebp -quiet -q 84 -m 6 "$tmp/$i.png" -o "$out/study-$i.webp"
  i=$((i+1))
done
# The part of the picture without the film's words at the left.
ffmpeg -v error -y -ss 3.5 -i "$first" -vf "crop=iw*840/1280:ih*640/720:iw*440/1280:ih*40/720,scale=1008:768:flags=lanczos" -frames:v 1 "$tmp/first.png"
cwebp -quiet -q 86 -m 6 "$tmp/first.png" -o "$out/first.webp"
ls -l "$out"
