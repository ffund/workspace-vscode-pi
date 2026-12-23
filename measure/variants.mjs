// Each variant: setup (shell, run as root before code-server starts), args (for code-server), env.
const B = "/usr/lib/code-server/lib/vscode/extensions", U = "/home/coder/.local/share/code-server/extensions";
const aside = (dir, names) => `mkdir -p /opt/aside; for e in ${names}; do for d in ${dir}/$e; do [ -e "$d" ] && mv "$d" /opt/aside/; done; done; true`;
const set = (o) => `python3 /measure/settings.py '${JSON.stringify(o)}'`;
// "prepared": what the edited, not yet built, Dockerfile does
const prepared = [
  aside(B, "json-language-features typescript-language-features git git-base github github-authentication emmet npm merge-conflict references-view debug-auto-launch debug-server-ready html-language-features css-language-features php-language-features"),
  aside(U, "mechatroner.rainbow-csv-* fcrespo82.markdown-table-formatter-* kevinrose.vsc-python-indent-* ms-python.debugpy-* ms-toolsai.vscode-jupyter-slideshow-* ms-toolsai.vscode-jupyter-cell-tags-* ms-toolsai.jupyter-keymap-*"),
  set({ "python.languageServer": "None", "jupyter.disableJupyterAutoStart": true, "git.enabled": false,
    "files.watcherExclude": { "**/data/**": true, "**/runs/**": true, "**/checkpoints/**": true, "**/.opencode-data/**": true },
    "python.terminal.activateEnvironment": false, "python-envs.terminal.autoActivationType": "off" }),
];
const v = (extra = [], env = {}, args = []) => ({ setup: [...prepared, ...extra], env, args });
const moreBuiltins = aside(B, "copilot microsoft-authentication ms-vscode.js-debug ms-vscode.js-debug-companion ms-vscode.vscode-js-profile-table tunnel-forwarding simple-browser terminal-suggest grunt gulp jake extension-editing configuration-editing media-preview mermaid-markdown-features");
const trim = { MALLOC_ARENA_MAX: "1", MALLOC_TRIM_THRESHOLD_: "131072", MALLOC_MMAP_THRESHOLD_: "65536" };
const grace = ["--reconnection-grace-time", "60"];
export default {
  image: { setup: [], env: {}, args: [] }, // the image as it is: use with IMAGE=ffund/workspace-vscode-pi:<tag>
  // the files of this repo, on the old image: what its Dockerfile does to VS Code
  repo: { setup: ["bash /repo/vscode/remove-extensions.sh", "python3 /repo/vscode/settings.py", "chown coder /home/coder/.local/share/code-server/User/settings.json", "mkdir -p /opt/vscode-config && cp /repo/vscode/preload.cjs /opt/vscode-config/",
    "cp /repo/vscode/workspace-entrypoint /usr/local/bin/workspace-entrypoint"], env: {}, args: [] },
  "all": v([moreBuiltins], { ...trim, NODE_OPTIONS: "--max-old-space-size=128 --max-semi-space-size=1" }, grace),
  "all-semi1only": v([moreBuiltins], { ...trim, NODE_OPTIONS: "--max-semi-space-size=1" }, grace),
  "all-old256": v([moreBuiltins], { ...trim, NODE_OPTIONS: "--max-old-space-size=256 --max-semi-space-size=1" }, grace),
  stock: { setup: [], env: {}, args: [] },
  prepared: v(),
  "prep+semi1": v([], { NODE_OPTIONS: "--max-semi-space-size=1" }),
  "prep+old128": v([], { NODE_OPTIONS: "--max-old-space-size=128 --max-semi-space-size=1" }),
  "prep+trim": v([], { MALLOC_ARENA_MAX: "1", MALLOC_TRIM_THRESHOLD_: "131072", MALLOC_MMAP_THRESHOLD_: "65536" }),
  "prep+trim+old128": v([], { NODE_OPTIONS: "--max-old-space-size=128 --max-semi-space-size=1", MALLOC_ARENA_MAX: "1", MALLOC_TRIM_THRESHOLD_: "131072", MALLOC_MMAP_THRESHOLD_: "65536" }),
  "prep+grace30": v([], {}, ["--reconnection-grace-time", "30"]),
  "prep+arena": v([], { MALLOC_ARENA_MAX: "2" }),
  "prep+builtins": v([moreBuiltins]),
  "prep-colab": v([aside(U, "google.colab-*")]),
  "prep-pyenvs": v([aside(U, "ms-python.vscode-python-envs-*")]),
  "prep-python": v([aside(U, "ms-python.vscode-python-envs-* ms-python.python-*")]),
  "prep-jupyter": v([aside(U, "ms-toolsai.jupyter-* google.colab-*")]),
  "prep-opencodeExt": v([aside(U, "sst-dev.opencode-*")]),
  "prep-allUserExt": v([aside(U, "*.*-*")]),
};
