FROM node:22-slim
WORKDIR /app

# 1. Dépendances du serveur (sans les outils de développement)
COPY package*.json ./
RUN npm ci --omit=dev

# 2. Dépendances du front
COPY client/package*.json client/
RUN cd client && npm ci

# 3. Code source, puis compilation du front dans /app/webpub
COPY . .
RUN cd client && npm run build && rm -rf node_modules

# 4. On ne lance pas l'application en root
USER node
EXPOSE 3000
CMD ["node", "app.js"]
