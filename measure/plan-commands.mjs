// Which commands does plan mode allow? Run with node 22.18+ : node plan-commands.mjs
import { isSafeCommand } from "../pi/extensions/plan-mode/utils.ts";
const yes = ["cat TASK.md 2>/dev/null; ls -la", "ls data 2>&1 | head", "pdftotext paper/a.pdf - | head -50", "pdftotext -f 1 -l 3 paper/a.pdf - 2>/dev/null", "cat /sys/fs/cgroup/memory.max", "nproc"];
const no = ["echo x > notes.txt", "echo x 2>/dev/null > notes.txt", "ls 2>errors.txt", "pdftotext a.pdf out.txt", "rm a 2>/dev/null", "python train.py", "cat a >> b 2>&1"];
let bad = 0; for (const [l, want] of [[yes, true], [no, false]]) for (const c of l) if (isSafeCommand(c) !== want) { bad++; console.log("WRONG", want ? "blocked:" : "allowed:", c); }
console.log(bad ? `${bad} wrong` : `all ${yes.length + no.length} as expected`);
