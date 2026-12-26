# The film's own pictures for the segment, from the repository's root:  sh art/ending/lamp/film.sh
# His paw at the lever, once as the fourth leaf and once very near, and him at the window after the burst.
W=working/ending/lamp; mkdir -p $W/light; rm -rf $W/film $W/lever $W/win-wide $W/win-phone
A=21.4,21.44,21.48,21.52,21.56,21.6,21.64,21.68,21.72,21.76,21.8,21.84,21.88,21.92,21.96
B=22,22.01,22.02,22.03,22.04,22.05,22.06,22.07,22.08,22.09,22.1,22.11,22.12
C=22.14,22.16,22.18,22.22,22.26,22.3,22.38,22.46,22.54,22.62,22.7,22.78
node tools/ending/shoot.mjs --at $A,$B,$C --size 1920x1080 --out $W/film
node tools/ending/shoot.mjs --at 21.8:21.98:.02,22,22.01,22.02,22.03,22.04,22.05,22.06,22.08,22.1,22.12 --size 3840x2160 --out $W/lever
rm -f $W/lever/sheet.jpg
for f in $W/lever/*.jpg; do ffmpeg -nostdin -v error -y -i $f -vf crop=1152:640:640:1060 -q:v 1 ${f%.jpg}.c.jpg; rm $f; done
node tools/ending/shoot.mjs --at 36.3:38.3:.0625 --size 1600x900 --out $W/win-wide
node tools/ending/shoot.mjs --at 36.3:38.3:.0625 --size 1234x900 --out $W/win-phone
