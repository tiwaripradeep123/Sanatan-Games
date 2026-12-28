FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV PORT=8080 DATA_DIR=/app/data NODE_ENV=production
EXPOSE 8080
VOLUME ["/app/data"]
CMD ["node","server.js"]
