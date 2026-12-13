import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createConfig } from './config/esp32Config.js';
import { createEsp32Service } from './services/esp32Service.js';
import { createTelemetryController } from './controllers/telemetryController.js';
import { createApiRoutes } from './routes/apiRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST_DIR = path.resolve(__dirname, '..', 'frontend', 'dist');

export function createApp(configOverrides = {}) {
  const config = createConfig(configOverrides);
  const esp32Service = createEsp32Service(config);
  const controller = createTelemetryController(esp32Service);

  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim())
    })
  );
  app.use(express.json());

  app.get('/api', (req, res) => {
    res.json({
      name: 'On-Device Rubber Assistant Backend API',
      endpoints: [
        'GET /api/health',
        'GET /api/status',
        'GET /api/action?action=confirm',
        'GET /api/action?action=tare',
        'GET /api/trees',
        'GET /api/config',
        'POST /api/config'
      ]
    });
  });

  app.use('/api', createApiRoutes(controller));

  const indexHtmlPath = path.join(FRONTEND_DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        name: 'On-Device Rubber Assistant Backend API',
        note: 'Build the React frontend (npm --prefix frontend run build) or run Vite dev server (npm --prefix frontend run dev).'
      });
    });
  }

  return { app, config, esp32Service };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const { app, config } = createApp();
  app.listen(config.port, () => {
    console.log(`Rubber Assistant backend running on http://localhost:${config.port}`);
    console.log(
      `Configured ESP32 target: ${config.esp32BaseUrl || '(not configured — set ESP32_BASE_URL)'}`
    );
  });
}
