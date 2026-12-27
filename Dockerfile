FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod=false
COPY . .
RUN pnpm build -- --webpack
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "start"]