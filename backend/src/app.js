import express from 'express';
import cors from 'cors';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import warehouseRoutes from './routes/warehouses.routes.js';
import productRoutes from './routes/products.routes.js';
import userRoutes from './routes/users.routes.js';

// Crea la app Express sin levantar el puerto, para poder probarla con Supertest.
// jwtSecret y jwtExpiresIn los usan el login y verifyToken (CP-25, CP-26).
export function createApp({ corsOrigin = 'http://localhost:5173', jwtSecret, jwtExpiresIn = '8h' } = {}) {
  const app = express();

  app.locals.jwtSecret = jwtSecret;
  app.locals.jwtExpiresIn = jwtExpiresIn;

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  // Comprobación de que el servidor responde.
  app.get('/api/health', (req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/warehouses', warehouseRoutes);
  app.use('/api/products', productRoutes);

  app.use('/api/users', userRoutes); // CP-54

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
