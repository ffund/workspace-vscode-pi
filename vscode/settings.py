"""Merge the course's settings into the VS Code user settings. Run when the image is built."""
import json
from pathlib import Path

p = Path("/home/coder/.local/share/code-server/User/settings.json")
settings = json.loads(p.read_text())
settings.update({
    "workbench.browser.dataStorage": "workspace",
    "workbench.browser.enableRemoteProxy": True,
    "workbench.browser.openLocalhostLinks": True,
    "workbench.browser.showInTitleBar": True,
    "python.defaultInterpreterPath": "/home/coder/.venv/bin/python",
    # Less memory: no Python language server, no kernel until the student runs a cell, no git, fewer folders to watch.
    "python.languageServer": "None",
    "jupyter.disableJupyterAutoStart": True,
    "git.enabled": False,
    "files.watcherExclude": {f"**/{d}/**": True for d in ["data", "runs", "checkpoints", ".pi-sessions"]},
    # The Python extensions activate the venv by typing Ctrl+C and a command into each new terminal, which can kill a program that is
    # starting there. The venv is already first on PATH.
    "python.terminal.activateEnvironment": False,
    "python-envs.terminal.autoActivationType": "off",
})
p.write_text(json.dumps(settings, indent=2) + "\n")
