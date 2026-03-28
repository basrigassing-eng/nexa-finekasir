# Stage 1: Build Frontend
FROM node:18-alpine AS frontend-builder
WORKDIR /app
COPY dashboard-frontend/package*.json ./
RUN npm install
COPY dashboard-frontend/ ./
RUN npm run build

# Stage 2: Build Backend
FROM node:18-alpine
WORKDIR /app
COPY dashboard-backend/package*.json ./
RUN npm install

# Copy backend source
COPY dashboard-backend/ ./

# Create directory for frontend build
RUN rm -rf public && mkdir -p public
# Copy built frontend to backend public folder
COPY --from=frontend-builder /app/dist/ ./public/

# Require volume mounted at /data
ENV DB_PATH=/data/finance.db
ENV PORT=8080

EXPOSE 8080
CMD ["node", "server.js"]
