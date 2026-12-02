# Elkülönített Claude Code-futtató image. Nem root felhasználóval fut; a worker indítja job-onként.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip python3-venv git make ca-certificates \
    && rm -rf /var/lib/apt/lists/*
# A Claude Code verzióját rögzítsd (CLAUDE_CODE_VERSION build-arg), hogy a futások reprodukálhatók legyenek.
ARG CLAUDE_CODE_VERSION=latest
RUN npm install -g @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION} && npm cache clean --force
RUN usermod -l agent -d /home/agent node && mkdir -p /home/agent && chown 1000:1000 /home/agent
USER 1000:1000
WORKDIR /work
ENV HOME=/home/agent DISABLE_AUTOUPDATER=1 DISABLE_TELEMETRY=1
