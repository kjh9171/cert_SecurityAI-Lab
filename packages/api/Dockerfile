FROM node:20-alpine
WORKDIR /app
COPY packages/api/package*.json ./
RUN npm install --production
COPY packages/api/src ./src
ENV PORT=3001
EXPOSE 3001
CMD ["node", "src/index.js"]
