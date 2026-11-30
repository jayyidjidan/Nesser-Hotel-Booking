import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { pool } from './src/db/index.ts';
import { ensureSeedData } from './src/db/seed.ts';
import authRoutes from './src/server/routes/auth.ts';
import bookingRoutes from './src/server/routes/bookings.ts';
import dashboardRoutes from './src/server/routes/dashboard.ts';
import hotelRoutes from './src/server/routes/hotels.ts';
import paymentRoutes from './src/server/routes/payments.ts';
import roomTypeRoutes from './src/server/routes/roomTypes.ts';
import roomRoutes from './src/server/routes/rooms.ts';
import userRoutes from './src/server/routes/users.ts';
import { sendError, sendSuccess } from './src/server/utils/response.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Trust Cloud Run / reverse-proxy headers for accurate client IP & protocol
app.set('trust proxy', 1);

// CORS configuration: allow configured origins or same-host origin without wildcard on auth routes
const allowedOrigins = new Set(
  [
    process.env.APP_URL,
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'http://localhost:5173',
  ]
    .filter((o): o is string => Boolean(o && o.trim()))
    .map((o) => o.trim().replace(/\/$/, ''))
);

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin) {
      return callback(null, { origin: true, credentials: true });
    }
    const clean = origin.replace(/\/$/, '');
    const host = req.headers.host;
    const isSameHost = Boolean(
      host && (clean === `https://${host}` || clean === `http://${host}`)
    );
    if (allowedOrigins.has(clean) || isSameHost) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(null, { origin: false });
  })
);

app.use(express.json({ limit: '1mb' }));

// Health check endpoint (PRD 6.10)
app.get('/api/v1/health', (_req, res) => {
  return sendSuccess(res, 200, 'Service is healthy', {
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Lazy idempotent database seed on first API data request (no eager startup probes)
app.use('/api/v1', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureSeedData();
    return next();
  } catch (err) {
    console.error('Database initialization error:', err);
    return sendError(res, 503, 'Database service temporarily unavailable');
  }
});

// Register REST API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/hotels', hotelRoutes);
app.use('/api/v1/room-types', roomTypeRoutes);
app.use('/api/v1/rooms', roomRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// JSON 404 for unknown API routes
app.use('/api', (_req, res) => {
  return sendError(res, 404, 'API endpoint not found');
});

// Centralized error handler (no stack trace exposure in production)
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled server error:', err);
    return sendError(
      res,
      500,
      isProd ? 'Internal server error' : err.message || 'Internal server error'
    );
  }
);

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        await pool.end();
      } catch (err) {
        console.error('Error closing database pool:', err);
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
