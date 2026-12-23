# workspace-vscode-pi

A PrairieLearn workspace image: VS Code in the browser with Python notebooks, and the [pi](https://pi.dev) coding agent in the terminal.
It is set up so that VS Code, the agent and a small training run fit together in a workspace with 1 GB of memory and 0.9 CPU.

- `pi/`: configuration of the agent
  - `models.json`: the NRP models, with the key from the environment variable `NRP_API_KEY`; and a free model from Kilo that needs no key,
    which is used when there is no NRP key
  - `extensions/plan-mode`: the agent starts in plan mode, where it can't edit files. `/plan` or Ctrl+Alt+P switches.
  - `extensions/question.ts`: the agent can ask the student to choose between options
  - `extensions/keyless-kilo.ts`: lets pi use Kilo without a key
  - `extensions/save-sessions.ts`: saves the student's sessions to `agent-sessions.jsonl.gz`, to submit with the work
- `vscode/`: settings, start script and removed extensions, to use less memory
- `measure/`: how the memory use was measured, and the results

Students start the agent with `pi` in the terminal; `pi -c` continues the last session, and `/resume` lists earlier ones.

Build: `docker build -t <name> .`, then test it with `measure/test-image.sh`. Published as [`ffund/workspace-vscode-pi`](https://hub.docker.com/r/ffund/workspace-vscode-pi).

## Skills and rules for one question
pi loads `AGENTS.md` and `.agents/skills/<name>/SKILL.md` from the workspace, so a PrairieLearn question can provide them in its `workspace/`
folder, or from `serverFilesCourse` with `_workspace_files` in `server.py`; nothing has to be added to the image. `defaultProjectTrust` in
`pi/settings.json` keeps pi from asking the student whether to trust the folder.
