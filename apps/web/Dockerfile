# Build stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy root package.json and lock file
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json

RUN npm install --legacy-peer-deps

# Copy web app source
COPY apps/web/ ./apps/web/

WORKDIR /app/apps/web
RUN npm run build

# Production stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy necessary files from builder - use out directory for static export
COPY --from=builder /app/apps/web/out ./out
COPY --from=builder /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=builder /app/apps/web/package.json ./apps/web/package.json

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Serve static files with a simple HTTP server
CMD ["npx", "http-server", "out", "-p", "3000"]
