FROM node:22-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate

COPY FRONTEND/package.json FRONTEND/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY FRONTEND/ ./

EXPOSE 5173

CMD ["pnpm", "dev", "--host", "0.0.0.0"]
