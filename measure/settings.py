"""Merge the JSON object in argv[1] into the VS Code user settings."""
import json, sys
p = "/home/coder/.local/share/code-server/User/settings.json"
s = json.load(open(p)); s.update(json.loads(sys.argv[1])); json.dump(s, open(p, "w"), indent=2)
