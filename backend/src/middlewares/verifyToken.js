import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { AppError } from './errorHandler.js';

// Exige una sesión válida (RF-04, RF-05, RF-06, RF-44, RF-45, RF-46; Plan 002 §5).
// El secreto llega por app.locals.jwtSecret (lo pone createApp), así que cualquier
// módulo puede usarlo con: router.use(verifyToken)
// Deja el usuario VIGENTE de la base en req.user (el rol sale de la base, no del token).
export async function verifyToken(req, res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Inicia sesión para continuar');
    }

    const secret = req.app.locals.jwtSecret;
    if (!secret) throw new Error('JWT_SECRET no está configurado en la aplicación.');

    let payload;
    try {
      // jwt.verify (nunca jwt.decode): valida firma y expiración.
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new AppError(401, 'TOKEN_EXPIRED', 'Tu sesión expiró');
      }
      throw new AppError(401, 'TOKEN_INVALID', 'Tu sesión no es válida. Inicia sesión de nuevo');
    }

    // Un sub con formato inválido se trata como token inválido, no como 404.
    const user = mongoose.isValidObjectId(payload.sub) ? await User.findById(payload.sub) : null;
    if (!user) {
      throw new AppError(401, 'TOKEN_INVALID', 'Tu sesión no es válida. Inicia sesión de nuevo');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
