#!/bin/bash
# Usage: pi-run.sh <command...>   Runs the command in a throwaway 1 GB container that has the pi files of ../pi in place, as the image will.
# SCRATCH: folder with py/ (pyte) and room for the assembled config. EXTRA: more docker options.
C=$(cd "$(dirname "$0")/.." && pwd)/pi; H=$C/../measure
exec docker run --rm --memory=1g --memory-swap=3g --cpus=0.9 -e NRP_API_KEY -v $C:/opt/pi-config:ro -v $C/pi-wrapper:/usr/local/bin/pi:ro -v $H:/measure:ro -v $SCRATCH/py:/py:ro $EXTRA \
  --entrypoint bash ffund/workspace-vscode-opencode-repro:latest -c 'export PATH=/usr/local/bin:$PATH; cd /home/coder/workspace; '"$*"
