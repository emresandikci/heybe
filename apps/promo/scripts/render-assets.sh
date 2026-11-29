#!/bin/sh
set -e
cd "$(dirname "$0")/.."
DOCS=../docs/docs/public
ASSETS=../../docs/assets

remotion render Demo out/demo.mp4 --codec=h264
cp out/demo.mp4 "$DOCS/demo.mp4"

remotion still SocialPreview "$ASSETS/social-preview.png"
remotion still Demo "$DOCS/demo-poster.png" --frame=290

# 15 fps, 960 px wide, two-pass palette keeps the gif small
ffmpeg -y -loglevel error -i out/demo.mp4 \
  -vf "fps=15,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" \
  "$ASSETS/demo.gif"
