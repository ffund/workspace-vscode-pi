"""Memory of the container's processes, as JSON. Run inside the container as root."""
import json, os, re
def kind(c):
    for pat, name in [("type=extensionHost","extensionHost"),("type=fileWatcher","fileWatcher"),("type=ptyHost","ptyHost"),("out/node/entry","server"),
                      ("jsonServerMain","jsonServer"),("run-jedi","jedi"),("ipykernel","kernel"),("/usr/lib/code-server --","launcher"),("/bin/opencode","opencode"),
                      ("/usr/lib/code-server /","launcher"),("mem.py","-"),("python-env-tools","pet"),("/usr/lib/code-server/","otherNode")]:
        if pat in c: return name
    return "other:" + os.path.basename(c.split(" ")[0])
out = {}
for p in os.listdir("/proc"):
    if not p.isdigit(): continue
    try:
        c = open(f"/proc/{p}/cmdline","rb").read().replace(b"\0",b" ").decode(errors="replace").strip()
        t = open(f"/proc/{p}/smaps_rollup").read()
    except Exception: continue
    if not c: continue
    k = kind(c)
    if k == "-": continue
    g = lambda f: int(re.search(rf"^{f}:\s+(\d+)", t, re.M)[1]) / 1024
    e = out.setdefault(k, {"n":0,"anon":0}); e["n"] += 1; e["anon"] += g("Anonymous") + g("Swap")
s = open("/sys/fs/cgroup/memory.stat").read()
stat = lambda k: int(re.search(rf"^{k} (\d+)", s, re.M)[1]) / 2**20
swap = int(open("/sys/fs/cgroup/memory.swap.current").read()) / 2**20
print(json.dumps({"total": round(stat("anon")+swap), "kernel_slab": round(stat("kernel")), "procs": {k: [v["n"], round(v["anon"])] for k, v in sorted(out.items(), key=lambda x: -x[1]["anon"]) if v["anon"] >= 3}}))
