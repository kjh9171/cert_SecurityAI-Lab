# syntax=docker/dockerfile:1

# ── Build: Vite SPA + dependencies ─────────────────────────────
FROM node:26-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY server/package.json server/package-lock.json ./server/
COPY web/package.json web/package-lock.json ./web/
RUN npm ci && npm --prefix server ci && npm --prefix web ci

COPY . .
RUN npm --prefix web run build

# ── Runtime: Hono API + static SPA ─────────────────────────────
FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    SERVE_STATIC_DIR=/app/web-dist

RUN apk add --no-cache openssl \
  && addgroup -S nodejs \
  && adduser -S appuser -G nodejs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server ./server
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/web/dist ./web-dist

RUN mkdir -p /app/uploads/evidence && chown -R appuser:nodejs /app

COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER appuser
EXPOSE 3001
ENTRYPOINT ["/entrypoint.sh"]
CMD ["npm", "--prefix", "server", "run", "start"]
