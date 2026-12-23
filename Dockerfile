# PrairieLearn workspace: VS Code with notebooks, and the pi coding agent, set up to fit in 1 GB together with a training run.
FROM prairielearn/workspace-vscode-python:latest

# /usr/local/bin first: pi there is our wrapper
ENV PATH="/usr/local/bin:/opt/node/bin:${PATH}"

# Tell PrairieLearn to strip its container URL prefix before proxying to code-server.
EXPOSE 8080
LABEL com.prairielearn.workspace.port="8080" \
      com.prairielearn.workspace.rewrite-url="true" \
      com.prairielearn.workspace.home="/home/coder/workspace"

USER root

# poppler-utils: pdftotext, to read papers. libgomp1: for LightGBM. ripgrep and fd-find: pi's search tools (pi looks for "fd").
RUN apt-get update && apt-get install -y --no-install-recommends xz-utils poppler-utils libgomp1 ripgrep fd-find \
    && rm -rf /var/lib/apt/lists/* && ln -s "$(command -v fdfind)" /usr/local/bin/fd

ARG CLOUDFLARED_VERSION=2026.9.1
RUN curl -fsSL "https://github.com/cloudflare/cloudflared/releases/download/${CLOUDFLARED_VERSION}/cloudflared-linux-amd64" -o /usr/local/bin/cloudflared \
    && echo "03f1f25d1cc93b9ad6c60569d44060bc4f17ed97075760ed8cfca4b12dcd68cc  /usr/local/bin/cloudflared" | sha256sum -c - \
    && chmod 0755 /usr/local/bin/cloudflared

# The version of pi is fixed: pi/extensions/plan-mode is adapted from the example that comes with this version.
RUN mkdir -p /opt && curl -fsSL https://nodejs.org/dist/v22.19.0/node-v22.19.0-linux-x64.tar.xz | tar -xJ -C /opt \
    && mv /opt/node-v22.19.0-linux-x64 /opt/node \
    && npm install -g --ignore-scripts @earendil-works/pi-coding-agent@1.5.2

USER coder

RUN uv pip install --python /home/coder/.venv/bin/python jupyter ipykernel xgboost-cpu==3.4.1 lightgbm==4.7.0
RUN uv pip install --python /home/coder/.venv/bin/python torch==2.9.1 torchvision==0.24.1 \
    --index-url https://download.pytorch.org/whl/cpu

RUN code-server --disable-telemetry --force \
    --install-extension ms-python.python \
    --install-extension ms-python.vscode-python-envs \
    --install-extension ms-toolsai.jupyter \
    --install-extension google.colab \
    && rm -rf /home/coder/.local/share/code-server/CachedExtensionVSIXs

COPY vscode /opt/vscode-config
RUN python /opt/vscode-config/settings.py

USER root
RUN bash /opt/vscode-config/remove-extensions.sh \
    && install -m 0755 /opt/vscode-config/workspace-entrypoint /usr/local/bin/workspace-entrypoint
COPY pi /opt/pi-config
RUN install -m 0755 /opt/pi-config/pi-wrapper /usr/local/bin/pi && chmod -R a+rX /opt/pi-config /opt/vscode-config
USER coder

ENTRYPOINT ["/usr/bin/pl-gosu-helper.sh", "/usr/local/bin/workspace-entrypoint"]
WORKDIR "/home/coder/workspace"
