FROM nginx:1.27-alpine

LABEL org.opencontainers.image.title="M.GH.AL | VLaaS v6.0 Frontend" \
      org.opencontainers.image.description="Zero-cost 3D WebGL Virtual Labs frontend via Nginx Alpine" \
      org.opencontainers.image.version="6.0.0"

RUN rm -f /etc/nginx/conf.d/default.conf
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY frontend/ /usr/share/nginx/html/
RUN chmod -R a+rX /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz > /dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
