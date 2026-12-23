"""A small CNN trained on the CPU, with a process size like the notebooks' training kernels (about 450 MB). Prints ms per step and its own size."""
import re, sys, time, torch
torch.manual_seed(0); X = torch.randn(6000, 30, 25, 9); y = torch.randint(0, 16, (6000,))   # about 155 MB of data
net = torch.nn.Sequential(torch.nn.Conv2d(30, 64, 3), torch.nn.ReLU(), torch.nn.Conv2d(64, 64, 3), torch.nn.ReLU(), torch.nn.Flatten(), torch.nn.LazyLinear(256), torch.nn.ReLU(), torch.nn.Linear(256, 16))
net(X[:2]); opt = torch.optim.Adam(net.parameters()); lf = torch.nn.CrossEntropyLoss(); t = time.time(); n = 0
while time.time() - t < float(sys.argv[1]):
    i = torch.randint(0, 6000, (100,)); opt.zero_grad(); lf(net(X[i]), y[i]).backward(); opt.step(); n += 1
s = open("/proc/self/smaps_rollup").read(); g = lambda f: int(re.search(rf"^{f}:\s+(\d+)", s, re.M)[1]) // 1024
print(f"training: {1000*(time.time()-t)/n:.0f} ms/step, anon+swap={g('Anonymous')+g('Swap')}MB (swap {g('Swap')}MB)", flush=True)
