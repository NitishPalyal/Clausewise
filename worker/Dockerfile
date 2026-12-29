FROM node:24-alpine AS builder
WORKDIR /app

COPY prisma ./prisma
COPY src ./src
COPY worker/ ./worker

RUN apk add --no-cache graphicsmagick ghostscript
WORKDIR /app/worker
RUN npm ci
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app/worker

RUN apk add --no-cache graphicsmagick ghostscript

COPY --from=builder /app/worker/node_modules ./node_modules
COPY --from=builder /app/worker/dist ./dist
COPY --from=builder /app/worker/prisma ./prisma

CMD ["node", "dist/worker/src/index.js"]