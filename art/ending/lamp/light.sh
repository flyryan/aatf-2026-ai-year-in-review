# The light study, from the repository's root:  BLENDER=blender sh art/ending/lamp/light.sh
# It needs a graphics card, and python3 with numpy and Pillow, and avifenc for the last step.
L=working/ending/lamp; A=art/ending/lamp; B=${BLENDER:-blender}; mkdir -p $L/light
node art/ending/stage-4/imprint/field.mjs $L/field && node $A/sheet.mjs && cp $A/place.json $L/light/ || exit 1
for s in wide tall; do $B -b --factory-startup -P $A/light.py -- $L/field $L/light $s 18 && $B -b -P $A/small.py -- $L/light $s || exit 1; done
python3 $A/pack.py
