FROM node:22-alpine AS build
WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# VITE_API_URL lets you point the build at an external backend.
# Default /api works when nginx proxies on the same host.
# For separate-domain deployments (e.g. Render) pass the full backend URL:
#   docker build --build-arg VITE_API_URL=https://classpulse-api.onrender.com/api .
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY --from=build /web/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
