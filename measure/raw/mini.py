# Usage: mini.py <label> <0|1 send a prompt> <args for opencode...>; env is inherited
import pty, os, sys, time, subprocess, select, re, fcntl, termios, struct
label, send, args = sys.argv[1], sys.argv[2]=="1", sys.argv[3:]
pid, fd = pty.fork()
if pid == 0:
    os.environ.update(TERM="xterm-256color"); os.execvp("opencode", ["opencode"]+args)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH",40,120,0,0))
buf=b""; peak=0
def mem():
    rss=anon=n=0
    for p in os.listdir("/proc"):
        if not p.isdigit(): continue
        try:
            if b"/bin/opencode" not in open(f"/proc/{p}/cmdline","rb").read().split(b"\0")[0]: continue
            t=open(f"/proc/{p}/smaps_rollup").read()
            rss+=int(re.search(r"^Rss:\s+(\d+)",t,re.M)[1])//1024; anon+=int(re.search(r"^Anonymous:\s+(\d+)",t,re.M)[1])//1024; n+=1
        except Exception: pass
    return rss,anon,n
def pump(s):
    global buf,peak
    t=time.time()
    while time.time()-t<s:
        r,_,_=select.select([fd],[],[],0.5)
        if r:
            try: buf+=os.read(fd,65536)
            except OSError: return
        peak=max(peak,mem()[0])
pump(45); r,a,n=mem(); print(f"{label:34s} idle rss={r}MB anon={a}MB procs={n} peak={peak}MB", end="")
if send:
    peak=0; buf=b""; os.write(fd,b"Use the read tool to read note.txt, then reply with its contents."); pump(2); os.write(fd,b"\r"); pump(45)
    r,a,n=mem(); print(f" | after a turn rss={r}MB peak={peak}MB answered={b'zebra42' in buf}", end="")
print(flush=True)
try: os.kill(pid,15)
except Exception: pass
time.sleep(3)
if os.environ.get("SHOW"): print(re.sub(rb"\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07",b"",buf).decode(errors="replace")[-900:])
