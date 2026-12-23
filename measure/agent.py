"""Memory of a terminal agent. Usage: agent.py <label> <0|1: send a prompt> <command...>  (run in the container, in the workspace)
Counts the command and all of its child processes. "anon" is what counts against the container limit."""
import pty, os, sys, time, select, re, fcntl, termios, struct
label, send, cmd = sys.argv[1], sys.argv[2] == "1", sys.argv[3:]
t00 = time.time(); pid, fd = pty.fork()
if pid == 0:
    os.environ["TERM"] = "xterm-256color"; os.execvp(cmd[0], cmd)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 40, 120, 0, 0))
buf = b""; peak = 0
def tree():
    kids = {}
    for p in os.listdir("/proc"):
        if p.isdigit():
            try: kids.setdefault(int(open(f"/proc/{p}/stat").read().rsplit(")", 1)[1].split()[1]), []).append(int(p))
            except Exception: pass
    todo, out = [pid], []
    while todo: p = todo.pop(); out.append(p); todo += kids.get(p, [])
    return out
def mem():
    a = r = 0
    for p in tree():
        try: t = open(f"/proc/{p}/smaps_rollup").read()
        except Exception: continue
        g = lambda f: (lambda m: int(m[1]) // 1024 if m else 0)(re.search(rf"^{f}:\s+(\d+)", t, re.M))
        a += g("Anonymous") + g("Swap"); r += g("Rss")
    return a, r
def pump(secs, until=None):
    global buf, peak
    t = time.time()
    while time.time() - t < secs:
        if select.select([fd], [], [], 0.4)[0]:
            try: buf += os.read(fd, 65536)
            except OSError: return
        peak = max(peak, mem()[0])
        if until and until in buf: return
pump(float(os.environ.get("IDLE", 25))); a, r = mem(); line = f"{label:30s} idle anon={a}MB rss={r}MB peak={peak}MB"
if send:
    peak = 0; buf = b""; os.write(fd, b"Read all of the parts, then say that you are finished."); pump(1.5); os.write(fd, b"\r"); t1=time.time(); pump(75, b"DONE77"); took=time.time()-t1; pump(4)
    a, r = mem(); line += f" | turn: anon={a}MB peak={peak}MB took={took:.0f}s answered={b'DONE77' in buf}"
print(line, flush=True); os.kill(pid, 15); time.sleep(1)
if os.environ.get("SHOW"): print(re.sub(rb"\x1b\[[0-9;?<>=]*[A-Za-z]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)", b"", buf).decode(errors="replace")[-1500:])
