cd /home/coder/workspace; echo zebra42 > note.txt
export PI_CODING_AGENT_DIR=/tmp/pi/agent; mkdir -p $PI_CODING_AGENT_DIR; cp /pi-models.json $PI_CODING_AGENT_DIR/models.json
A=/opt/opencode-config; X=/opt/node/lib/node_modules/@earendil-works/pi-coding-agent/examples/extensions
M="--provider kilo-anon --model kilo-auto/free --session-dir /home/coder/workspace/.pi-sessions --skill $A/skills --append-system-prompt $A/AGENTS.md"
case $1 in
 plain) python3 /measure/agent.py "pi" 1 pi $M; SHOW=1 python3 /measure/agent.py "pi #2" 1 pi $M; ls -la .pi-sessions; head -c 600 .pi-sessions/*.jsonl | head -20;;
 plan) python3 /measure/agent.py "pi + plan mode + question" 1 pi $M -e $X/plan-mode -e $X/question.ts; SHOW=1 python3 /measure/agent.py "pi + plan mode, --plan" 0 pi $M --plan -e $X/plan-mode -e $X/question.ts;;
 small) export NODE_OPTIONS="--max-semi-space-size=1 --max-old-space-size=256" MALLOC_ARENA_MAX=1 MALLOC_TRIM_THRESHOLD_=131072; python3 /measure/agent.py "pi + plan, small heap" 1 pi $M -e $X/plan-mode -e $X/question.ts; python3 /measure/agent.py "pi + plan, small heap #2" 1 pi $M -e $X/plan-mode -e $X/question.ts;;
esac
