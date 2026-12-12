# Production image: Angular build -> nginx (statik fayllar, SPA fallback)
#   docker build -t gulafshan-web .

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/gulafshan-web/browser /usr/share/nginx/html
EXPOSE 80
