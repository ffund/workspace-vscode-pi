#!/bin/bash
# Removes extensions that the labs don't use, to save memory. Run as root when the image is built.
# Keep markdown-language-features and notebook-renderers (text cells and outputs of notebooks) media-preview (image files), and
# jupyter-keymap (without it, Ctrl+Enter and Shift+Enter do not run a cell).
set -e
cd /usr/lib/code-server/lib/vscode/extensions
rm -rf json-language-features typescript-language-features html-language-features css-language-features php-language-features \
    git git-base github github-authentication microsoft-authentication merge-conflict emmet npm grunt gulp jake references-view \
    debug-auto-launch debug-server-ready ms-vscode.js-debug ms-vscode.js-debug-companion ms-vscode.vscode-js-profile-table \
    copilot terminal-suggest tunnel-forwarding simple-browser extension-editing configuration-editing mermaid-markdown-features
cd /home/coder/.local/share/code-server/extensions
rm -rf mechatroner.rainbow-csv-* fcrespo82.markdown-table-formatter-* kevinrose.vsc-python-indent-* ms-python.debugpy-* \
    ms-toolsai.vscode-jupyter-slideshow-* ms-toolsai.vscode-jupyter-cell-tags-*
# Take them out of the list of installed extensions too: otherwise VS Code warns about "invalid extensions".
python3 - <<'PY'
import json, os
entries = json.load(open("extensions.json"))
kept = [e for e in entries if os.path.isdir(e["relativeLocation"])]
with open("extensions.json", "w") as f: json.dump(kept, f)   # written in place, so that it still belongs to the same user
print("installed extensions:", ", ".join(sorted(e["identifier"]["id"] for e in kept)))
PY
