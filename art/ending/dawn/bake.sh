#!/bin/sh
# All bakes of the morning. From the repository's root.
B=${BLENDER:-blender};O=working/ending/build/dawn/bake;export PYTHONDONTWRITEBYTECODE=1
log=$(mktemp);trap 'rm -f "$log"' EXIT
bake(){ $B -b --factory-startup --python-exit-code 1 -P art/ending/dawn/bake.py -- "$@" >"$log" 2>&1;code=$?;grep -v -e '^Fra' -e render "$log";[ $code = 0 ]||exit $code; }
WIDE="--box -420,-219.7,1600,900";TALL="--box 0,-742,1000,2040 --upright 1"
case "$1" in
 light) bake $O/wide $WIDE --steps 9 --layers behind,things --samples 256;bake $O/tall --upright 1 --box 0,-120,1000,900 --steps 9 --layers behind,things --samples 256;;
 fill) bake $O/wide $WIDE --scale .5 --fill 1 --samples 512;bake $O/tall $TALL --scale .5 --fill 1 --samples 512;;
 landing) # one grey mask of the shadows on the empty desk, for the bursts' light in the landing
  for k in 1 0;do bake $O/landing$k --box -760,-260,2160,1215 --scale .5 --sun "-63.4,22" --soft 3 --samples 512 --without him,wall --window 0 --shadows $k;done;;
esac
