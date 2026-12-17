FROM node:26-alpine AS build

WORKDIR /app
RUN npm install -g pnpm@12.28.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/api-spec/package.json packages/api-spec/
COPY packages/api-client/package.json packages/api-client/

RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm generate && pnpm build

FROM node:26-alpine AS runtime

WORKDIR /app
RUN npm install -g pnpm@12.28.0

ENV NODE_ENV=production
COPY --from=build /app ./

EXPOSE 3000

CMD ["pnpm", "--filter", "@booking/server", "start"]
