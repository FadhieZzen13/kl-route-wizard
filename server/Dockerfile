FROM node:18-alpine

# Create app directory
WORKDIR /app

# Copy package files and install dependencies for the server only
COPY server/package.json ./server/package.json
WORKDIR /app/server
RUN npm install --production

# Back to repo root and copy the rest of the repository (including src/data)
WORKDIR /app
COPY . /app

# Expose port (default 5000, can be overridden via PORT env)
EXPOSE 5000

ENV NODE_ENV=production

CMD ["node", "server/index.js"]
