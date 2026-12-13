import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createExpressApp } from './server/app';

dotenv.config({ path: ['.env.local', '.env'], override: false });

const portArgIdx = process.argv.indexOf('--port');
const cliPort = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : NaN;
const envPort = Number(process.env.PORT);
const nginxPort = Number(process.env.NGINX_PORT);
const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
const resolvedEnvPort =
  Number.isFinite(nginxPort) && nginxPort > 0 && envPort === nginxPort
    ? Number.isFinite(defaultAppPort) && defaultAppPort > 0
      ? defaultAppPort
      : 3000
    : envPort;
const PORT = (Number.isFinite(cliPort) && cliPort > 0 ? cliPort : resolvedEnvPort) || 3000;
const HOST = '0.0.0.0';
const disableViteHmr =
  process.env.DISABLE_HMR === 'true' ||
  Boolean(process.env.NGINX_PORT || process.env.CONTROL_PLANE_PORT);

async function startServer() {
  const app = createExpressApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableViteHmr ? { hmr: false } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
    void import('./server/services/knowledgeImporter')
      .then((m) => m.recoverOrphanedImportJobsOnStartup())
      .catch(() => {});
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
