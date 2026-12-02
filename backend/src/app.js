import express from 'express';
import cors from 'cors';
import { errorHandler, notFound } from './middlewares/errorHandler.js';

// Crea la app Express sin levantar el puerto, para poder probarla con Supertest.
export function createApp({ corsOrigin = 'http://localhost:5173' } = {}) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  // Comprobación de que el servidor responde.
  app.get('/api/health', (req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  // Aquí se montarán las rutas de cada módulo (auth, users, warehouses, products).

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
