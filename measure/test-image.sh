#!/bin/bash
# Tests a built image before it is pushed. Usage: test-image.sh <image> <folder for logs and screenshots>   (needs NRP_API_KEY, and env.sh for the browser)
cd "$(dirname "$0")"; export IMAGE=$1 SHOTS=$2; . ./env.sh; R="docker run --rm --memory=1g --memory-swap=3g --cpus=0.9"
( NB=$PWD/nb-small ENVCHECK=1 timeout 150 node vscode.mjs t1 image > $2/i-kernel.log 2>&1 ) &                    # notebook, Ctrl+Enter, clean environment
( AGENT=pi timeout 200 node vscode.mjs t2 image > $2/i-all.log 2>&1 ) &                                          # VS Code + pi + training
( $R -e NRP_API_KEY -v $PWD:/measure:ro -v $SCRATCH/py:/py:ro --entrypoint bash $IMAGE -c 'python3 /measure/pi-tui.py /measure/scenarios/plan.json' > $2/i-pi.log 2>&1 ) &
$R --entrypoint bash $IMAGE -c 'id -un; which pi python rg fd pdftotext cloudflared; pi --version; pwd; ls -ld . ; python -c "import torch, torchvision, xgboost, lightgbm, sklearn, pandas, matplotlib; print(torch.__version__, xgboost.__version__, lightgbm.__version__)"; code-server --list-extensions; env | grep -i -E "key|token|secret"' > $2/i-basic.log 2>&1
c=$(docker run -d --rm --memory=1g --cpus=0.9 -p 127.0.0.1::8080 $IMAGE --enable-proposed-api ms-toolsai.jupyter); sleep 8; echo "default start: http $(curl -s -o /dev/null -w '%{http_code}' -L http://$(docker port $c 8080 | head -1))" >> $2/i-basic.log; docker exec $c ps -o user,args 1 | cut -c1-200 >> $2/i-basic.log; docker stop -t 2 $c > /dev/null
wait
