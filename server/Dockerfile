# syntax=docker/dockerfile:1
FROM node:22-alpine

WORKDIR /app

# Install dependencies first so this layer is cached unless package files change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# .env is intentionally never copied into the image — production
# configuration is injected as real environment variables at container
# run time (see docs/DEPLOYMENT.md).

RUN addgroup -S vetlink && adduser -S vetlink -G vetlink
USER vetlink

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/v1/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
