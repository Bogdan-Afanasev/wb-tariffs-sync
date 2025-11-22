FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine AS prod
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY ./src/postgres/migrations ./src/postgres/migrations
COPY package*.json ./
COPY --from=build /app/node_modules ./node_modules
RUN npm install tsconfig-paths

CMD ["node", "-r", "tsconfig-paths/register", "dist/app.js"]
