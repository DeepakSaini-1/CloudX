FROM node:24

WORKDIR /app

COPY package*.json ./

RUN npm install --no-audit --no-fund --prefer-offline

COPY . .

EXPOSE 3000

CMD ["node", "src/server.js"]
