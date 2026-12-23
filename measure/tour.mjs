// Does the "tour" question (pl-ece6143, tour/vscode_pi) like a student, in the browser. Usage: node tour.mjs <image> <output folder>   (needs NRP_API_KEY)
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
const { chromium } = createRequire(process.env.PW_DIR + "/x.js")("playwright-core");
const [image, out] = process.argv.slice(2), d = (...a) => execFileSync("docker", a, { encoding: "utf8" }).trim(), sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)), c = "tour-test";
// the key is in .env only, as PrairieLearn provides it
d("run", "-d", "--rm", "--name", c, "--memory=1g", "--memory-swap=3g", "--cpus=0.9", "-e", "NRP_API_KEY", "-p", "127.0.0.1::8080", "--entrypoint", "bash", image, "-c",
  'cd /home/coder/workspace; echo "NRP_API_KEY=$NRP_API_KEY" > .env; unset NRP_API_KEY; touch example.py; exec /usr/bin/pl-gosu-helper.sh /usr/local/bin/workspace-entrypoint --enable-proposed-api ms-toolsai.jupyter');
const sh = (x) => { try { return d("exec", c, "bash", "-c", "cd /home/coder/workspace; " + x); } catch { return ""; } }, t0 = Date.now(), log = (...a) => console.log(`${Math.round((Date.now() - t0) / 1000)}s`, ...a);
const until = async (x, max) => { const t = Date.now(); while (Date.now() - t < max * 1000) { if (sh(x)) return true; await sleep(1); } return false; };
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1400, height: 850 } }); let n = 0; const shot = () => p.screenshot({ path: `${out}/tour-${++n}.png` });
const S = "cat .pi-sessions/*.jsonl | grep -c";
try {
  await sleep(6); await p.goto("http://" + d("port", c, "8080").split("\n")[0]); await p.getByText("example.py").first().waitFor({ timeout: 60000 }); await p.getByText("example.py").first().dblclick(); await sleep(4);
  await p.keyboard.press("Control+Backquote"); await p.waitForSelector(".terminal-wrapper"); await sleep(3); await p.locator(".terminal-wrapper").first().click();
  await p.keyboard.type("pi\n"); await sleep(7); await shot();
  // the agent may ask the student something first: take the first answer
  const waiting = `python3 -c "
import glob, json
m = [json.loads(l).get('message', {}) for f in glob.glob('.pi-sessions/*.jsonl') for l in open(f)]
q = {c['id'] for x in m if x.get('role') == 'assistant' for c in x['content'] if c.get('type') == 'toolCall' and c['name'] == 'question'} - {x.get('toolCallId') for x in m}
if q: print('y')"`;
  const answering = async (x, max) => { const t = Date.now(); while (Date.now() - t < max * 1000) { if (sh(x)) return true; if (sh(waiting)) { await sleep(2); await shot(); log("the agent asks a question; answer 1"); await p.keyboard.press("Enter"); await sleep(3); } await sleep(1); } return false; };
  const ask = async (text, file) => {
    const plans = +sh(`${S} '"customType":"plan-mode"' || true`) || 0; await p.keyboard.type(text); await sleep(1); await p.keyboard.press("Enter");
    log("plan ready:", await answering(`[ $(${S} '"customType":"plan-mode"') -gt ${plans} ] && echo y`, 60)); await sleep(2); await shot(); log(file, "is still empty:", !sh(`cat ${file}`));
    await p.keyboard.press("Enter"); log(file, "written:", await until(`[ -s ${file} ] && echo y`, 60)); await sleep(12); };
  await ask("Implement a function called fizzbuzz(n) in example.py. It should return a list of text results for the numbers from 1 through n.", "example.py"); await shot();
  await p.keyboard.type("Write a main.py that calls fizzbuzz(100) and prints the results."); await sleep(1); await p.keyboard.press("Enter"); // plan mode is off after "Execute the plan"
  log("main.py written:", await answering("[ -s main.py ] && echo y", 50)); await sleep(12); await shot();
  await p.getByText("main.py").first().dblclick(); await sleep(4); await p.locator('[aria-label^="Run Python File"]').first().click({ timeout: 8000 }).catch((e) => log("run button:", e.message.split("\n")[0])); await sleep(9); await shot();
} catch (e) { log("ERROR", e.message.split("\n")[0]); await shot(); }
d("cp", `${c}:/home/coder/workspace/.`, out + "/ws"); console.log(sh("ls -la; cat example.py main.py")); await b.close(); d("stop", "-t", "2", c);
