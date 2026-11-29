# policies-parser

Policies Parser — NestJS hexagonal service (upload, search, aggregate, scheduled messages).

## Runtime (production)

1. Set `MONGODB_URL` in `.env`.
2. `npm run build`
3. Install PM2 (`npm i -g pm2` or use the version in `stack.md`) and run `pm2 start ecosystem.config.cjs` — autorestarts after CPU-driven `process.exit` (FR-9: main-process sample every 60s, exit when strictly &gt; 70%).

`npm run start:dev` also runs the monitor; without PM2 a CPU trip ends the process until you start it again. In-flight HTTP may be cut off on exit (by design; SM-C2).

Stored Policies and Events not yet `saved` remain in Mongo across restart. Upload worker threads are not included in the CPU sample (AD-7).

## API documentation

With the app running: **Swagger UI** at `http://localhost:PORT/api` and OpenAPI JSON at `http://localhost:PORT/api/openapi.json` (default `PORT=3000`).
