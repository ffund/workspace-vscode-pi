"""Drive pi's terminal interface like a student. Usage: pi-tui.py <script.json>: a list of ["type", text] / ["key", bytes] / ["wait", seconds, text to wait for] / ["show", title]"""
import fcntl, json, os, pty, select, signal, struct, sys, termios, time
sys.path.insert(0, "/py"); import pyte
pid, fd = pty.fork()
if pid == 0: os.environ["TERM"] = "xterm-256color"; os.execvp("pi", ["pi"] + json.loads(os.environ.get("PI_ARGS", "[]")))
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 45, 130, 0, 0)); scr = pyte.Screen(130, 45); st = pyte.ByteStream(scr)
def pump(s, until=None):
    t = time.time(); quiet = time.time()
    while time.time() - t < s:
        if select.select([fd], [], [], 0.2)[0]:
            try: st.feed(os.read(fd, 65536))
            except OSError: return False
            except Exception: pass
        if until and any(until in l for l in scr.display): return True
    return until is None
for step in json.load(open(sys.argv[1])):
    if step[0] == "type": os.write(fd, step[1].encode()); pump(1); os.write(fd, b"\r"); pump(1)
    elif step[0] == "key": os.write(fd, step[1].encode()); pump(1.5)
    elif step[0] == "wait": t = time.time(); ok = pump(step[1], step[2] if len(step) > 2 else None); print(f"--- waited {time.time()-t:.0f}s for {step[2:]}: {ok}")
    elif step[0] == "sh": print("$", step[1]); sys.stdout.flush(); os.system(step[1])
    elif step[0] == "kill": os.kill(pid, signal.SIGKILL); time.sleep(0.5)
    elif step[0] == "show": print(f"=== {step[1]}"); print("\n".join(l.rstrip()[:128] for l in scr.display if l.strip()))
