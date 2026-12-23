"""A fake OpenAI-compatible model on port 9999, so that each agent gets the same session with no outside service.
It asks for the read tool READS times (part1.txt, part2.txt, ...), then answers "DONE77"."""
import json, os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
READS = int(os.environ.get("READS", 12))
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"
    def log_message(self, *a): pass
    def do_POST(self):
        raw = self.rfile.read(int(self.headers["Content-Length"])); q = json.loads(raw)
        n = sum(m["role"] == "tool" for m in q["messages"])
        read = next((t["function"] for t in q.get("tools") or [] if t["function"]["name"] == "read"), None)
        with open("/tmp/mock.log", "a") as f: f.write(f"request {len(raw)//1024}KB tools={len(q.get('tools') or [])} toolresults={n}\n")
        if read and n < READS:
            arg = "filePath" if "filePath" in read["parameters"]["properties"] else "path"
            deltas = [{"role": "assistant", "content": "Reading the next part."}, {"tool_calls": [{"index": 0, "id": f"call_{n}", "type": "function", "function": {"name": "read", "arguments": json.dumps({arg: f"/home/coder/workspace/part{n+1}.txt"})}}]}]; fin = "tool_calls"
        else: deltas = [{"role": "assistant", "content": "DONE77" if read else "A title"}]; fin = "stop"
        self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.end_headers()
        ev = lambda d, f=None, **k: self.wfile.write(("data: " + json.dumps({"id": "x", "object": "chat.completion.chunk", "created": 1, "model": "mock", "choices": [{"index": 0, "delta": d, "finish_reason": f}], **k}) + "\n\n").encode())
        for d in deltas: ev(d)
        ev({}, fin, usage={"prompt_tokens": len(raw)//4, "completion_tokens": 20, "total_tokens": len(raw)//4 + 20}); self.wfile.write(b"data: [DONE]\n\n")
ThreadingHTTPServer(("127.0.0.1", 9999), H).serve_forever()
