FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY --chown=node:node plant-milk-store-backend-full/backend/package.json plant-milk-store-backend-full/backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node plant-milk-store-backend-full/backend/ ./
RUN mkdir -p /app/public/temp && chown -R node:node /app/public

USER node
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=5s --retries=5 --start-period=30s CMD node -e "require('node:http').get('http://127.0.0.1:8000/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node", "index.js"]
