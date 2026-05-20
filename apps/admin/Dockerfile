# Build stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy root package.json and lock file
COPY package.json package-lock.json ./
COPY apps/admin/package.json ./apps/admin/package.json

RUN npm install --legacy-peer-deps

# Copy admin app source
COPY apps/admin/ ./apps/admin/

WORKDIR /app/apps/admin
RUN npm run build

# Production stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy necessary files from builder
COPY --from=builder /app/apps/admin/out ./out
COPY --from=builder /app/node_modules ./apps/admin/node_modules
COPY --from=builder /app/apps/admin/package.json ./apps/admin/package.json

EXPOSE 3002
ENV PORT=3002
ENV HOSTNAME="0.0.0.0"

# Serve static files with a simple HTTP server
CMD ["npx", "http-server", "out", "-p", "3002"]