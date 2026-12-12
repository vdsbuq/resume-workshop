FROM node:24-bookworm-slim AS dependencies
WORKDIR /home/user/app
ENV CI=true NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g "$(node -p 'require("./package.json").packageManager')" --registry=https://registry.npmmirror.com \
    && pnpm install --prod --frozen-lockfile --registry=https://registry.npmmirror.com

FROM dependencies AS builder
RUN pnpm install --frozen-lockfile --registry=https://registry.npmmirror.com
COPY next.config.ts tsconfig.json ./
COPY app ./app
COPY lib ./lib
COPY data ./data
RUN pnpm build

FROM node:24-bookworm-slim AS app
RUN apt-get update && apt-get install -y --no-install-recommends python3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /home/user/app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 JOBS_SOURCE=local \
    PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY package.json next.config.ts ./
COPY --from=dependencies /home/user/app/node_modules ./node_modules
COPY --from=builder --chown=node:node /home/user/app/.next ./.next
COPY --chown=node:node data ./data
COPY scripts ./scripts
USER node
EXPOSE 7860
ENTRYPOINT ["python3", "scripts/start_modelscope.py"]
