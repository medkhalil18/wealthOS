# Multi-stage build for WealthOS
FROM node:18-alpine AS backend

WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --only=production

COPY backend/ ./

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy backend
COPY --from=backend /app/backend ./backend
COPY --from=backend /app/backend/node_modules ./backend/node_modules

# Copy frontend
COPY frontend ./frontend

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

WORKDIR /app/backend
CMD ["node", "server.js"]
