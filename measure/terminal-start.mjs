// Time from the first sight of the editor, and a click on Terminal > New Terminal, to a terminal. Fresh container each time.
// Usage: node terminal-start.mjs <label> <image> <cpus> [setup command, run as root before VS Code starts] [entrypoint]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
const { chromium } = createRequire(process.env.PW_DIR + "/x.js")("playwright-core");
const [label, image, cpus, setup = "true", entry = "/usr/local/bin/workspace-entrypoint"] = process.argv.slice(2);
const d = (...a) => execFileSync("docker", a, { encoding: "utf8" }).trim(), sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)), c = "term-" + label + "-" + process.pid;
d("run", "-d", "--rm", "--name", c, "--memory=1g", "--memory-swap=3g", "--cpus=" + cpus, "-p", "127.0.0.1::8080", "--entrypoint", "bash", image, "-c",
  `cd /home/coder/workspace; touch example.py; ${setup || "true"}; exec /usr/bin/pl-gosu-helper.sh ${entry} --enable-proposed-api ms-toolsai.jupyter`);
const url = "http://" + d("port", c, "8080").split("\n")[0], b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: 1400, height: 850 } });
const r = { label, cpus }; let t;
const s = () => +((Date.now() - t) / 1000).toFixed(1);
try {
  t = Date.now(); while (!(await fetch(url).then((x) => x.ok, () => false)) && s() < 60) await sleep(0.3); r.server = s();
  t = Date.now(); p.on("console", (m) => { if (/punycode|Extension Host/.test(m.text()) && !r.exthost) r.exthost = s(); });
  await p.goto(url); await p.getByText("example.py").first().waitFor({ timeout: 60000 }); r.editor = s();
  await p.locator('.menubar-menu-button[aria-label="Terminal"]').click(); await sleep(0.5); /* the menu ignores a faster click */ await p.getByText("New Terminal", { exact: true }).first().click(); r.clicked = s();
  await p.waitForSelector(".terminal-wrapper", { timeout: +(process.env.WAIT || 50) * 1000 }); r.panel = s();
  while (s() < 70) { try { if (d("exec", c, "bash", "-c", "ls -l /proc/[0-9]*/fd/0 2>/dev/null | grep -c /dev/pts/") > 0) break; } catch {} await sleep(0.2); } r.shell = s();
} catch (e) { r.error = e.message.split("\n")[0]; await p.screenshot({ path: `${process.env.SHOTS}/term-${label}.png` }); }
console.log(JSON.stringify(r)); await b.close(); d("stop", "-t", "2", c);
