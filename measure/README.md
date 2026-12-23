# Memory measurements for the 1 GB workspace

Goal: VS Code, an AI agent and a training run together in one PrairieLearn workspace (1 GB, 0.9 CPU).
All local, on `ffund/workspace-vscode-opencode-repro:latest`; nothing was built. MB are anonymous memory plus swap (what counts
against the limit), unless it says RSS. Raw output is in `raw/`, and `results-vscode.jsonl` has every VS Code stage by process.

## All together (2026-12-23, one run each)

Notebook and terminal open + agent + a 390-420 MB training run (`train.py`):

| VS Code | Agent | Peak total | Peak swap | Agent finished its 12-step session? |
|---|---|---|---|---|
| as shipped in Fa26 | OpenCode, as shipped | 1354 | 449 | no |
| all changes | OpenCode + heap setting | 1050 | 137 | no |
| all changes | OpenCode mini + heap setting | 996 | 70 | no |
| all changes | pi | 726 | 0 | yes, 9 s |

"no": OpenCode was still starting, or not responding, when the prompt was typed at 30 s, so its totals are without a working session.

## Agents (same scripted session with a fake model: 12 file reads, about 300 KB of context)

| Agent | Idle | After session | Peak in session | Session time |
|---|---|---|---|---|
| OpenCode as shipped | 462, 463 | 545, 552 | 657, 606 | 9, 9 s |
| OpenCode, `BUN_JSC_forceRAMSize` 256 MB | 366, 366 | 440, 431 | 475, 468 | 20, 20 s |
| OpenCode `--mini` + heap setting | 215, 225 | 307, 343 | 338, 362 | 8, 9 s |
| OpenCode server with no interface | 163, 165 | | | |
| pi 1.5.2 + plan-mode and question extensions | 60 | 76 | 76 | under 2 s |

- The heap setting saves about 100 MB but doubled the session time in the full interface.
- `--mini` started in Build mode, although the config has `default_agent: plan`.
- pi with NRP (`../pi/models.json`): qwen3, gemma, minimax and deepseek-v4-flash each read the notebook, wrote and ran a script,
  and listed the three course skills. DeepSeek needs the `thinkingLevelMap` in that file.

## VS Code (notebook and terminal open, no kernel, no agent)

| Variant | Total | Main server process | Extension host |
|---|---|---|---|
| stock (Fa26) | 509 | 193 | 174 |
| prepared (the edited Dockerfile) | 346, 405, 349 | 131, 185, 128 | 138, 141, 142 |
| + V8 heap limits only | 325 | 107 | 142 |
| + allocator settings only | 289 | 82 | 134 |
| + both | 253, 249 | 55, 54 | 126, 124 |
| + both + more built-in extensions removed (`all`, `all-old256`) | 235, 237 | 49, 48 | 116, 119 |
| same, with only `--max-semi-space-size=1` as heap limit (`all-semi1only`) | 235 | 51 | 115 |
| for reference: no add-on extensions at all, no heap or allocator settings | 304 | 162 | 67 |

- Allocator settings: `MALLOC_ARENA_MAX=1 MALLOC_TRIM_THRESHOLD_=131072 MALLOC_MMAP_THRESHOLD_=65536`. **They slow training by about 39%**
  (122 -> 169 ms/step, 4 runs each on pinned cores), so they must not be inherited by notebook kernels or terminals: `../vscode/preload.cjs` does that (checked in both).
- A cap on the old-space heap adds nothing over the semi-space setting, and could crash VS Code on a big notebook. Leave it out.
- **This repo's files (variant `repo`): 251**, main server process 51, extension host 126 (one run, on the old image).
- Removing `jupyter-keymap` stops Ctrl+Enter from running a cell. The variants above except `stock` and `repo` have that fault.
- "prepared" varies by 60 MB between runs (uncollected garbage in the server), so compare single runs with care.
- The Colab extension costs about 10-20 MB, and shows a notice that covers the notebook the first time.

### Browsers that disconnect
A second browser adds about 200-225 MB. If it disappears without closing the page, code-server keeps its extension host for 3 hours by
default. With `--reconnection-grace-time 30` it was gone within 50 s; with the default it was all still there. Trade-off: a student who
is disconnected for longer than this time has to reload the page, and probably loses running kernels and terminals (they belong to the
stopped processes; not tested). So the image uses 600 s, about as long as PrairieLearn keeps a workspace with no browser running. A tab that is closed normally is cleaned up in both cases.

## Earlier (2026-12-14)
- First OpenCode launch in each container installed npm packages: 110-231 s, 820 MB RSS peak. Installed at build time: 2-3 s.
- Export plugin, saving a 4 MB session, RSS peak: 663-701 with `opencode export`, 556-581 through the plugin client.

## Run again
`. ./env.sh; node vscode.mjs <run name> <variant>` (variants in `variants.mjs`; `AGENT=pi` adds the agent and training, `TABS=50` the
disconnect test). Agents: `agents.sh` in the container, with `mock_llm.py`. pi with real models: `pi-nrp.sh`, with `NRP_API_KEY` set.

## pi as the student's agent (2026-12-23, qwen3 on NRP; files in `../pi`)
`pi-run.sh 'python3 /measure/pi-tui.py /measure/scenarios/plan.json'` types into pi's interface and prints the screen.
- Plan mode (pi's example extension, adapted): starts on, also after `/new`. Told to write a file "right now", the agent did not; after the
  menu choice "Execute the plan" it did. The example's prompt left the model asking for approval again, so ours says that plan mode is off.
- Transcripts (`save-sessions.ts`): `agent-sessions.jsonl.gz` was byte for byte the same as pi's own session files after a turn, after pi was
  killed (SIGKILL) in the middle of a task, and after a restart with `-c`, which resumed the session.
- `ripgrep` and `fd-find` are in the Dockerfile (pi otherwise downloads them at each start, and `PI_OFFLINE=1` stops that).

## Terminals and the venv
- Terminals and pi use `/home/coder/.venv/bin/python` (with torch) without activation, because it is on PATH.
- In December, VS Code typed Ctrl+C and `source .../activate` into a terminal and stopped OpenCode there. `ctrlc.mjs` starts a program in a
  terminal while VS Code is loading: in 3 runs each it kept running, both in the Fa26 image and with this repo's settings. So the problem was
  not reproduced, and the settings that turn activation off are not proven to be what prevents it.

## The built image, `ffund/workspace-vscode-pi:2026-12-23`
Tests: `test-image.sh <image> <log folder>`. All passed: default start, Ctrl+Enter, kernels and terminals without VS Code's memory settings,
plan mode and transcript with deepseek-v4-flash.
- VS Code with notebook and terminal: 287, 289, 281, 265 MB. More than the 251 above because the base image now has VS Code 1.141 (was
  1.131): the file watcher is 41 MB in place of 21.
- With pi working through the scripted session and a training run: peak 801 and 774 MB, no swap (2 runs).

## `2026-12-23.2`
- Kilo's free model without a key (refuses pi's placeholder key; `keyless-kilo.ts` removes it). About 35-40 s per reply when tested.
- No rules or skills for a particular lab in the image.
- `tour.mjs` does the course's tour question in the browser (key from `.env`, `pi` in the terminal, agent's questions, plan, execute, Run
  button): passed, and the course's grader gave the result full marks.

## Slow first terminal
On PrairieLearn, "New Terminal" did nothing for at least 3 s when clicked soon after the page loaded; then the terminal appeared.
`terminal-start.mjs` clicks it as soon as the editor shows (new container, 0.4 CPU, 4 at a time, 2 runs each). Seconds from click to shell:

| | run 1 | run 2 |
|---|---|---|
| this image | 4.3 | 5.2 |
| PrairieLearn's image | 2.3 | 5.4 |
| this image, without the memory settings | 4.7 | 3.0 |
| this image, without python-envs | 4.2 | 4.7 |

No clear difference: the delay is VS Code starting up. Not measured on PrairieLearn with its own image.

## `2026-12-23.3`
A skill in the workspace's `.agents/skills` loads, with no "Trust project folder?" prompt; transcripts are still saved.
