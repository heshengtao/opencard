import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Dev-only middleware for the local Card & Keyword Authoring Studio (`/?studio=1`).
 * Reads and writes `design/content-spec.json` directly in the workspace so the designer
 * can iterate on card/keyword descriptions visually and trigger batch logic syncs.
 * Never bundled into production builds.
 */
function opencardStudioPlugin(): Plugin {
  const specPath = path.resolve(process.cwd(), 'design/content-spec.json');

  return {
    name: 'opencard-content-studio',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__studio/spec', (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        if (req.method === 'GET') {
          if (fs.existsSync(specPath)) {
            const raw = fs.readFileSync(specPath, 'utf-8');
            res.statusCode = 200;
            res.end(JSON.stringify({ exists: true, filePath: 'design/content-spec.json', spec: JSON.parse(raw) }));
          } else {
            res.statusCode = 200;
            res.end(JSON.stringify({ exists: false, filePath: 'design/content-spec.json', spec: null }));
          }
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += String(chunk);
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              fs.mkdirSync(path.dirname(specPath), { recursive: true });
              const payload = {
                ...parsed,
                updatedAt: new Date().toISOString(),
              };
              fs.writeFileSync(specPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  ok: true,
                  filePath: 'design/content-spec.json',
                  savedAt: payload.updatedAt,
                })
              );
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), opencardStudioPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
