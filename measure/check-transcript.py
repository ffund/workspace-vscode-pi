"""Compare agent-sessions.jsonl.gz with pi's own session files, and list what is in it."""
import glob, gzip, json, os
os.chdir("/home/coder/workspace"); own = b"".join(open(f, "rb").read() for f in sorted(glob.glob(".pi-sessions/*.jsonl")))
g = gzip.open("agent-sessions.jsonl.gz").read(); print("transcript: identical to pi's files:", g == own, f"({len(g)} vs {len(own)} bytes; {os.path.getsize('agent-sessions.jsonl.gz')} compressed)")
for l in map(json.loads, g.decode().splitlines()):
    if l["type"] == "session": print(" session", l["id"][-8:])
    elif l["type"] == "message":
        m = l["message"]; c = m["content"]; c = c if isinstance(c, list) else [{"type": "text", "text": c}]
        if m["role"] != "system": print("  ", m["role"], [x.get("text", "")[:50] if x["type"] == "text" else (x["name"], str(x["arguments"])[:50]) if x["type"] == "toolCall" else x["type"] for x in c])
    else: print("  ", l["type"], l.get("customType", ""))
