// Usage: node vscode.mjs <rep> <variant>...   One line of JSON per stage, appended to results-vscode.jsonl.
// For each variant: start a 1 GB / 0.9 CPU container, connect a headless browser, open a notebook, open a terminal; measure after each.
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { appendFileSync } from "node:fs";
const { chromium } = createRequire(process.env.PW_DIR + "/x.js")("playwright-core");
import variants from "./variants.mjs";
const IMAGE = process.env.IMAGE || "ffund/workspace-vscode-opencode-repro:latest", OUT = process.env.OUT || "results-vscode.jsonl";
const here = new URL(".", import.meta.url).pathname, d = (...a) => execFileSync("docker", a, { encoding: "utf8" }).trim();
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const [rep, ...names] = process.argv.slice(2);
for (const name of names) {
  const V = variants[name], c = `measure-${name.replace(/[^a-z0-9]/gi, "-")}-${rep}`;
  const start = [...V.setup, "cp /nb/Workbook.ipynb /home/coder/workspace/; chown -R coder:coder /home/coder/workspace", `exec /usr/bin/pl-gosu-helper.sh /usr/local/bin/workspace-entrypoint --enable-proposed-api ms-toolsai.jupyter ${V.args.join(" ")}`].join("\n");
  d("run", "-d", "--rm", "--name", c, "-u", "root", "--memory=1g", "--memory-swap=3g", "--cpus=0.9", "-p", "127.0.0.1::8080", ...Object.entries(V.env).flatMap(([k, x]) => ["-e", `${k}=${x}`]),
    "-v", `${here}:/measure:ro`, "-v", `${here}..:/repo:ro`, "-v", `${process.env.NB}:/nb:ro`, ...(process.env.MOUNTS || "").split(" ").filter(Boolean).flatMap((m) => ["-v", m]), "--entrypoint", "bash", IMAGE, "-c", start);
  // as coder: root in the container has no permission to read the memory maps of another user's processes
  const mem = () => JSON.parse(d("exec", "-u", "coder", c, "python3", "/measure/mem.py"));
  // wait until the total has changed by less than 4 MB over 9 s (at most max seconds), then record it
  const log = async (stage, max = 60) => { const h = []; const t0 = Date.now(); let m;
    while (true) { m = mem(); h.push(m.total); const l = h.slice(-4); if (h.length >= 4 && Math.max(...l) - Math.min(...l) < 4) break; if (Date.now() - t0 > max * 1000) break; await sleep(3); } const r = { variant: name, rep, stage, ...m }; appendFileSync(OUT, JSON.stringify(r) + "\n"); console.log(name, rep, stage, m.total, JSON.stringify(m.procs)); };
  let browser;
  try {
    const url = "http://" + d("port", c, "8080").split("\n")[0]; await sleep(6); await log("no browser");
    browser = await chromium.launch({ channel: "chrome" }); const page = await browser.newPage({ viewport: { width: 1400, height: 850 } });
    await page.goto(url); await page.waitForSelector(".monaco-workbench", { timeout: 60000 }); await sleep(12); await log("connected");
    await page.getByText("Workbook.ipynb").first().dblclick(); await sleep(15); await log("notebook open");
    for (const b of await page.locator(".monaco-dialog-box .codicon-dialog-close").all()) await b.click().catch(() => {});  // the Colab extension's notice
    const ok = await page.locator(".notebookOverlay .cell-list-container, .notebook-editor").count(); 
    await page.keyboard.press("Control+Backquote"); await sleep(6); await log("terminal open", 30);
    await page.screenshot({ path: `${process.env.SHOTS}/${c}.png` }); console.log(name, "notebook elements:", ok);
    console.log(name, "terminals:", await page.locator(".terminal-wrapper").count());
    if (process.env.VENVCHECK) { // does VS Code type into a new terminal, and which Python does a terminal use without activation?
      await sleep(3); await page.screenshot({ path: `${process.env.SHOTS}/${c}-newterm.png` });
      await page.locator(".terminal-wrapper").first().click(); await page.keyboard.type("(which python pi; python -c 'import torch,sys;print(sys.prefix)'; echo VENV=$VIRTUAL_ENV) > /tmp/venv.txt 2>&1\n"); await sleep(12);
      console.log(d("exec", c, "cat", "/tmp/venv.txt"));
    }
    if (process.env.ENVCHECK) { // do a notebook kernel and a terminal inherit VS Code's memory settings?
      await page.locator(".terminal-wrapper").first().click(); await page.keyboard.type("sleep 987\n"); await sleep(2);
      await page.locator(".notebook-editor .cell-list-container .monaco-editor").first().click(); await page.keyboard.press("Control+Enter"); await sleep(12);
      const kernels = () => d("exec", c, "bash", "-c", "pgrep -fc '[i]pykernel_launcher' || true"); console.log("kernels after Ctrl+Enter:", kernels());
      if (kernels() === "0") { await page.getByRole("button", { name: /Execute Cell/ }).first().click({ timeout: 5000 }).catch((e) => console.log("run button:", e.message.split("\n")[0])); await sleep(20); console.log("kernels after the Run button:", kernels()); }
      console.log("output shown:", (await Promise.all(page.frames().map((f) => f.locator("body").innerText().catch(() => "")))).some((t) => /^\s*kernel ok/m.test(t)));
      console.log(d("exec", "-u", "coder", c, "bash", "-c", "for p in $(pgrep -f '[i]pykernel_launcher|^sleep 987|extensionHost|out/node/entry'); do echo \"$(tr '\\0' ' ' < /proc/$p/cmdline | cut -c1-90) => $(tr '\\0' '\\n' < /proc/$p/environ | grep -E '^(MALLOC|NODE_OPT)' | tr '\\n' ' ')\"; done"));
      await page.screenshot({ path: `${process.env.SHOTS}/${c}-env.png` });
    }
    if (process.env.AGENT) { // the agent works through the scripted session while a model trains
      const { exec } = await import("node:child_process"); const run = (cmd) => new Promise((r) => exec(`docker exec -u coder -w /home/coder/workspace ${c} ${cmd}`, (e, o, x) => r((e ? `exit ${e.code} ` : "") + o.trim() + " " + x.trim().slice(-200))));
      const jobs = [run(`env IDLE=30 bash /measure/agents.sh ${process.env.AGENT}`), run("python /measure/train.py 45")]; let peak = 0, sw = 0, done = false; Promise.all(jobs).then(() => { done = true; });
      while (!done) { const [a, b] = d("exec", c, "bash", "-c", "grep '^anon ' /sys/fs/cgroup/memory.stat | cut -d' ' -f2; cat /sys/fs/cgroup/memory.swap.current").split("\n").map((x) => Math.round(x / 2 ** 20)); peak = Math.max(peak, a + b); sw = Math.max(sw, b); await sleep(1); }
      console.log((await Promise.all(jobs)).join("\n")); console.log(name, "+", process.env.AGENT, `+ training: peak total ${peak}MB, peak swap ${sw}MB;`, d("exec", c, "grep", "-E", "oom_kill |^max", "/sys/fs/cgroup/memory.events").replace("\n", ", "));
      appendFileSync(OUT, JSON.stringify({ variant: name, rep, stage: `with ${process.env.AGENT} and training`, peak, swap: sw }) + "\n");
    }
    if (process.env.TABS) { // a second browser that disappears without closing the page (closed laptop lid, lost network)
      const srv = await chromium.launchServer({ channel: "chrome" }); const b2 = await chromium.connect(srv.wsEndpoint());
      const p2 = await b2.newPage(); await p2.goto(url); await sleep(15); await log("second browser", 30);
      srv.process().kill("SIGKILL"); await sleep(+process.env.TABS); await log(`second browser killed ${process.env.TABS} s ago`, 12);
      const p3 = await browser.newPage(); await p3.goto(url); await sleep(15); await log("another tab", 20);
      await p3.close({ runBeforeUnload: false }); await sleep(10); await log("that tab closed", 20);
    }
  } catch (e) { console.log(name, "ERROR", e.message.split("\n")[0]); } finally { await browser?.close(); try { d("stop", "-t", "2", c); } catch {} }
}
