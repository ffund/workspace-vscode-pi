# Usage: pi-nrp.sh <model> <print|tui>   (in the container, with NRP_API_KEY set)
cd /home/coder/workspace; cp /nb/Workbook.ipynb .; cp /nb/README.md . 2>/dev/null
export PI_CODING_AGENT_DIR=/tmp/pi/agent; mkdir -p $PI_CODING_AGENT_DIR; cp /opt/pi-config/models.json $PI_CODING_AGENT_DIR/models.json
X=/opt/node/lib/node_modules/@earendil-works/pi-coding-agent/examples/extensions
PI="pi --provider NRP --model $1 --session-dir /home/coder/workspace/.pi-sessions -e $X/plan-mode -e $X/question.ts --skill /opt/opencode-config/skills --append-system-prompt /opt/opencode-config/AGENTS.md"
if [ $2 = print ]; then
  s=$(date +%s); timeout 80 $PI -p "Read Workbook.ipynb. Write hello.py that prints the title of the paper, run it, and then tell me: its output, the names of your skills, and the first sentence of your course rules." 2>&1 | tail -14 | cut -c1-300; echo "[$1: $(( $(date +%s)-s )) s; hello.py: $(python3 hello.py 2>&1 | cut -c1-90)]"
else python3 /measure/agent.py "pi NRP/$1" 1 $PI; fi
python3 - <<'P'
import glob, json
for f in glob.glob('.pi-sessions/*.jsonl'):
    r=[json.loads(l) for l in open(f)]; m=[x['message'] for x in r if x['type']=='message']
    print('session file:', len(open(f).read())//1024,'KB; roles', [x['role'] for x in m][:14]); print('tools:', [c.get('name') for x in m if x['role']=='assistant' for c in x['content'] if c['type']=='toolCall']); print('errors:', [x['errorMessage'][:200] for x in m if x.get('errorMessage')])
P
