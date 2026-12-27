FROM node:22-bookworm-slim
WORKDIR /app
COPY metrics/server.mjs metrics/manage.mjs metrics/dashboard.html ./metrics/
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8787 8788
CMD ["node", "metrics/server.mjs"]
