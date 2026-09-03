# FuelUp — single container: the Express API also serves the Mini App screens,
# so the frontend is same-origin and there is one service to deploy.
FROM node:20-slim

WORKDIR /app

# Install deps first so this layer caches across code changes.
COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci --omit=dev

# backend/src/index.js resolves the static screens as ../../frontend,
# so this layout must be preserved inside the image.
COPY backend ./backend
COPY frontend ./frontend

ENV NODE_ENV=production

# Cloud Run injects PORT (8080). src/index.js already honours it.
EXPOSE 8080

CMD ["node", "backend/src/index.js"]
