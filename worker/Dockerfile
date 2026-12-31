FROM node:24-bookworm-slim AS builder
WORKDIR /app

COPY prisma ./prisma
COPY src ./src
COPY worker/ ./worker

RUN apt-get update && apt-get install -y --no-install-recommends graphicsmagick ghostscript && rm -rf /var/lib/apt/lists/*
WORKDIR /app/worker
RUN npm install
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app/worker

RUN apt-get update && apt-get install -y --no-install-recommends graphicsmagick ghostscript && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/worker/node_modules ./node_modules
COPY --from=builder /app/worker/dist ./dist
COPY --from=builder /app/worker/prisma ./prisma

CMD ["node", "dist/worker/src/index.js"]