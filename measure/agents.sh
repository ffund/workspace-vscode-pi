# Usage: agents.sh <case>   (in the container)
cd /home/coder/workspace; python3 -c "
import random; random.seed(1)
for i in range(1,41): open(f'part{i}.txt','w').write('\n'.join(' '.join(str(random.random()) for _ in range(4)) for _ in range(320)))"
python3 /measure/mock_llm.py & sleep 1
export NRP_API_KEY=unused OPENCODE_CONFIG_CONTENT='{"model":"mock/mock","small_model":"mock/mock","provider":{"mock":{"npm":"@ai-sdk/openai-compatible","options":{"baseURL":"http://127.0.0.1:9999/v1","apiKey":"x"},"models":{"mock":{"tool_call":true,"limit":{"context":1000000,"output":8000}}}}}}'
export PI_CODING_AGENT_DIR=/tmp/pi/agent; mkdir -p $PI_CODING_AGENT_DIR
echo '{"providers":{"mock":{"baseUrl":"http://127.0.0.1:9999/v1","api":"openai-completions","apiKey":"x","models":[{"id":"mock","name":"mock","input":["text"],"contextWindow":1000000,"maxTokens":8000,"cost":{"input":0,"output":0,"cacheRead":0,"cacheWrite":0}}]}}}' > $PI_CODING_AGENT_DIR/models.json
X=/opt/node/lib/node_modules/@earendil-works/pi-coding-agent/examples/extensions
PI="pi --provider mock --model mock --session-dir /home/coder/workspace/.pi-sessions -e $X/plan-mode -e $X/question.ts --skill /opt/opencode-config/skills --append-system-prompt /opt/opencode-config/AGENTS.md"
R="python3 /measure/agent.py"
if [ -d /opt/pi-config ]; then # the pi image: its own settings, with the fake model
  cp /opt/pi-config/settings.json /opt/pi-config/labs/repro/AGENTS.md $PI_CODING_AGENT_DIR/; export PI_OFFLINE=1 PI_CODING_AGENT_SESSION_DIR=/home/coder/workspace/.pi-sessions; PI="/opt/node/bin/pi --provider mock --model mock --plan --skill /opt/pi-config/labs/repro/skills"
fi
case $1 in
 oc-today) export BUN_JSC_forceRAMSize=8589934592; $R "$1" 1 opencode;;
 oc-heap) $R "$1" 1 opencode;;
 oc-mini) $R "$1" 1 opencode --mini;;
 oc-serve) $R "$1" 0 opencode serve;;
 pi) $R "$1" 1 $PI;;
 pi-small) export NODE_OPTIONS=--max-semi-space-size=1 MALLOC_ARENA_MAX=1 MALLOC_TRIM_THRESHOLD_=131072 MALLOC_MMAP_THRESHOLD_=65536; $R "$1" 1 $PI;;
esac
echo "   requests: $(wc -l < /tmp/mock.log 2>/dev/null), last: $(tail -1 /tmp/mock.log 2>/dev/null)"
