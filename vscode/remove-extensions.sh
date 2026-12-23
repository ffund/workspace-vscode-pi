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
