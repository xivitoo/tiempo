import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

const memoryCache = new Map<string, CacheEntry>();

function getCached(key: string): unknown | null {
  const entry = memoryCache.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCached(key: string, payload: unknown, ttlMs: number): void {
  if (memoryCache.size > 250) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) {
      memoryCache.delete(oldestKey);
    }
  }
  memoryCache.set(key, {
    expiresAt: Date.now() + ttlMs,
    payload,
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, service: 'tiempo-by-xiviot'});
  });

  app.get('/api/weather/geocode', async (req: Request, res: Response) => {
    const rawName = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (rawName.length < 2 || rawName.length > 80) {
      res.status(400).json({error: 'El parámetro name debe tener entre 2 y 80 caracteres.'});
      return;
    }

    const countParam = Number(req.query.count ?? 10);
    const count = Number.isFinite(countParam) ? Math.min(Math.max(Math.trunc(countParam), 1), 20) : 10;
    const language = typeof req.query.language === 'string' && /^[a-z]{2}$/i.test(req.query.language)
      ? req.query.language.toLowerCase()
      : 'es';

    const cacheKey = `geo:${language}:${count}:${rawName.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(cached);
      return;
    }

    try {
      const upstreamUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      upstreamUrl.searchParams.set('name', rawName);
      upstreamUrl.searchParams.set('count', String(count));
      upstreamUrl.searchParams.set('language', language);
      upstreamUrl.searchParams.set('format', 'json');

      const response = await fetch(upstreamUrl.toString(), {
        headers: {Accept: 'application/json'},
      });

      if (!response.ok) {
        res.status(response.status).json({error: 'Error al consultar la búsqueda de ciudades.'});
        return;
      }

      const data = await response.json();
      setCached(cacheKey, data, 30 * 60 * 1000);
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(data);
    } catch {
      res.status(502).json({error: 'No se pudo conectar con el servicio meteorológico.'});
    }
  });

  app.get('/api/weather/forecast', async (req: Request, res: Response) => {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      res.status(400).json({error: 'Coordenadas inválidas.'});
      return;
    }

    const latFixed = latitude.toFixed(4);
    const lonFixed = longitude.toFixed(4);
    const cacheKey = `forecast:${latFixed}:${lonFixed}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(cached);
      return;
    }

    try {
      const upstreamUrl = new URL('https://api.open-meteo.com/v1/forecast');
      upstreamUrl.searchParams.set('latitude', latFixed);
      upstreamUrl.searchParams.set('longitude', lonFixed);
      upstreamUrl.searchParams.set('timezone', 'auto');
      upstreamUrl.searchParams.set('forecast_days', '7');
      upstreamUrl.searchParams.set(
        'current',
        'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,uv_index,relative_humidity_2m,is_day',
      );
      upstreamUrl.searchParams.set(
        'hourly',
        'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index',
      );
      upstreamUrl.searchParams.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset',
      );

      const response = await fetch(upstreamUrl.toString(), {
        headers: {Accept: 'application/json'},
      });

      if (!response.ok) {
        res.status(response.status).json({error: 'Error al obtener la previsión meteorológica.'});
        return;
      }

      const data = await response.json();
      setCached(cacheKey, data, 5 * 60 * 1000);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(data);
    } catch {
      res.status(502).json({error: 'No se pudo obtener la previsión en este momento.'});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {index: false}));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tiempo by XivIoT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
