import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import apiHandler from './api/[...route].js';

function localApi() {
  return {
    name: 'nexus-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        res.status = function status(code) {
          this.statusCode = code;
          return this;
        };
        const url = new URL(req.url, 'http://localhost');
        req.query = Object.fromEntries(url.searchParams.entries());
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const rawBody = Buffer.concat(chunks).toString('utf8');
          if (rawBody) {
            try {
              req.body = JSON.parse(rawBody);
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Request body must be valid JSON.' }));
              return;
            }
          }
        }
        await apiHandler(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
    plugins: [react(), localApi()],
  };
});
