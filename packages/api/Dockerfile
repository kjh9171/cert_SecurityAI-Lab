FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/api/package.json ./packages/api/package.json

RUN npm ci --ignore-scripts

COPY packages/api/ ./packages/api/

WORKDIR /app/packages/api

EXPOSE 3001

CMD ["node", "src/index.js"]
