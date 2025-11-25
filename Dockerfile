# ----------------------------------------------------
# STAGE 1: Build the Vue Application
# ----------------------------------------------------
FROM node:20-slim AS builder 

RUN npm install -g pnpm 

ARG VITE_WS_MOCK_INTERVAL_MS
ARG VITE_WS_MOCK_BURST_INTERVAL_MS
ARG VITE_WS_INITIAL_CONNECT_DELAY_MS

WORKDIR /app
COPY package*.json ./
RUN pnpm install 

ENV VITE_WS_MOCK_INTERVAL_MS=$VITE_WS_MOCK_INTERVAL_MS
ENV VITE_WS_MOCK_BURST_INTERVAL_MS=$VITE_WS_MOCK_BURST_INTERVAL_MS
ENV VITE_WS_INITIAL_CONNECT_DELAY_MS=$VITE_WS_INITIAL_CONNECT_DELAY_MS

COPY . .
RUN pnpm build 

# ----------------------------------------------------
# STAGE 2: Publish the application in a dedicated server...
# ----------------------------------------------------
FROM nginx:1.25.3-alpine AS final-stage 

COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]