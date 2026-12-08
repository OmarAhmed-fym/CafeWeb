FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
# creates/updates the tables, seeds only what is missing, then starts
CMD ["sh", "-c", "npm run db:setup && npm start"]
