/**
 * Saves the student's sessions with the agent to agent-sessions.jsonl.gz in the workspace home, so that they are submitted with the
 * work. pi keeps each session in its own .jsonl file (in .pi-sessions, hidden, not submitted). The submitted file is those files,
 * compressed and joined: read it with, for example, Python's gzip.open. A line with "type": "session" starts each session.
 *
 * It is updated after every step of the agent, not only when the agent is finished, so that little is lost if the agent is killed;
 * and when pi starts or exits. Only a session that changed is compressed again (gzip files can be joined end to end).
 */
import { mkdir, readFile, readdir, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const gz = promisify(gzip);
const HOME = process.env.AGENT_SESSIONS_HOME || "/home/coder/workspace";

async function writeAtomic(path: string, data: Buffer) {
	const tmp = `${path}.${process.pid}.tmp`; // a half-written file is never submitted
	await writeFile(tmp, data);
	await rename(tmp, path);
}

async function save(sessions: string) {
	const cache = join(sessions, "compressed");
	await mkdir(cache, { recursive: true });
	const pieces: Buffer[] = [];
	for (const f of (await readdir(sessions)).filter((f) => f.endsWith(".jsonl")).sort()) {
		const from = join(sessions, f), to = join(cache, `${f}.gz`);
		const saved = await stat(to).then((s) => s.mtimeMs, () => 0);
		if (saved <= (await stat(from)).mtimeMs) await writeAtomic(to, await gz(await readFile(from), { level: 6 }));
		pieces.push(await readFile(to));
	}
	if (pieces.length) await writeAtomic(join(HOME, `agent-sessions.jsonl.gz`), Buffer.concat(pieces));
}

export default function (pi: ExtensionAPI) {
	let running: Promise<void> | undefined, again = false;
	const update = (sessions: string): Promise<void> => {
		if (!sessions) return Promise.resolve();
		if (running) { again = true; return running; }
		running = (async () => {
			do { again = false; await save(sessions).catch(() => {}); } while (again);
			running = undefined;
		})();
		return running;
	};
	// Not awaited, so that the agent doesn't wait for it; except at exit, when pi has to wait for the last save.
	pi.on("session_start", async (_e, ctx) => { void update(ctx.sessionManager.getSessionDir()); });
	pi.on("turn_end", async (_e, ctx) => { void update(ctx.sessionManager.getSessionDir()); });
	pi.on("agent_settled", async (_e, ctx) => { void update(ctx.sessionManager.getSessionDir()); });
	pi.on("session_shutdown", async (_e, ctx) => { await update(ctx.sessionManager.getSessionDir()); });
}
