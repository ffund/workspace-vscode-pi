cd /home/coder/workspace; echo "zebra42" > note.txt
opencode session list --format json >/dev/null 2>&1
export BUN_JSC_forceRAMSize=268435456
for i in 1 2 3; do python3 /mini.py "full + heap setting #$i" 1; python3 /mini.py "mini + heap setting #$i" 1 --mini; done
SHOW=1 python3 /mini.py "mini, screen text" 1 --mini
python3 /mini.py "headless server (serve)" 0 serve
unset BUN_JSC_forceRAMSize
python3 /mini.py "mini, no heap setting" 1 --mini
python3 /mini.py "full, no heap setting" 1
