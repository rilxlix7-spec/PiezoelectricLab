FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
 && npm ci --omit=dev || npm install --omit=dev \
 && apt-get purge -y python3 make g++ && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*
COPY public ./public
COPY server ./server
ENV PORT=3000 DB_FILE=/app/data/piezolab.db NODE_ENV=production
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node", "server/server.js"]
