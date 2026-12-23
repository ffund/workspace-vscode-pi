// Is a program that is started in a terminal while VS Code is still loading killed by the Python extension's Ctrl+C + "source activate"?
// Usage: node ctrlc.mjs <run> <variant>
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
const { chromium } = createRequire(process.env.PW_DIR + "/x.js")("playwright-core"); import variants from "./variants.mjs";
const here = new URL(".", import.meta.url).pathname, d = (...a) => execFileSync("docker", a, { encoding: "utf8" }).trim(), sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const [rep, name] = process.argv.slice(2), V = variants[name], c = `ctrlc-${name}-${rep}`;
d("run", "-d", "--rm", "--name", c, "-u", "root", "--memory=1g", "--memory-swap=3g", "--cpus=0.9", "-p", "127.0.0.1::8080", "-v", `${here}:/measure:ro`, "-v", `${here}..:/repo:ro`, "--entrypoint", "bash", "ffund/workspace-vscode-opencode-repro:latest", "-c",
  [...V.setup, "cp /measure/nb-small/Workbook.ipynb /home/coder/workspace/; echo 'print(1)' > /home/coder/workspace/a.py; chown -R coder:coder /home/coder/workspace", "exec /usr/bin/pl-gosu-helper.sh /usr/local/bin/workspace-entrypoint --enable-proposed-api ms-toolsai.jupyter"].join("\n"));
const b = await chromium.launch({ channel: "chrome" });
try {
  await sleep(6); const p = await b.newPage({ viewport: { width: 1400, height: 850 } }); await p.goto("http://" + d("port", c, "8080").split("\n")[0]);
  await p.waitForSelector(".monaco-workbench .explorer-folders-view, .monaco-workbench .part.sidebar", { timeout: 60000 }); await sleep(1);
  await p.keyboard.press("Control+Backquote"); await p.waitForSelector(".terminal-wrapper", { timeout: 40000 }); await sleep(1.5); await p.locator(".terminal-wrapper").first().click(); await p.keyboard.type("sleep 987\n");
  const alive = () => d("exec", c, "bash", "-c", "pgrep -fc '^sleep 98[7]' || true"); await sleep(2); console.log(name, rep, "program started:", alive());
  await p.getByText("a.py").first().dblclick(); await sleep(35); console.log(name, rep, "still running after 35 s, with a Python file opened:", alive());
  await p.screenshot({ path: `${process.env.SHOTS}/${c}.png` });
  if (name === "repo") { await p.keyboard.press("Control+Shift+X"); await sleep(6); await p.screenshot({ path: `${process.env.SHOTS}/${c}-ext.png` }); }
} catch (e) { console.log(name, rep, "ERROR", e.message.split("\n")[0]); } finally { await b.close(); try { d("stop", "-t", "2", c); } catch {} }
