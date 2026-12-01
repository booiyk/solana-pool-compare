FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3100
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY server.mjs provider.mjs analytics.mjs ./
COPY public ./public
USER node
EXPOSE 3100
CMD ["node", "server.mjs"]
