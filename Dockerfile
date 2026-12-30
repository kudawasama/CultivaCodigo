FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY index.html manifest.webmanifest sw.js LICENSE CONTRIBUTING.md README.md ROADMAP.md ./
COPY css ./css
COPY js ./js
COPY icons ./icons
COPY server ./server

ENV NODE_ENV=production
ENV PORT=3000
ENV CULTIVA_DATOS=/data/db.json

RUN mkdir -p /data && chown -R node:node /data /app
USER node

EXPOSE 3000
VOLUME ["/data"]

CMD ["node", "server/index.js"]
