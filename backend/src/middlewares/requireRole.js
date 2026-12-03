import { AppError } from './errorHandler.js';

// Solo deja pasar a los roles indicados (RF-09). Va DESPUÉS de verifyToken:
//   router.post('/', verifyToken, requireRole('admin'), handler)
// Usa el rol vigente de la base (req.user lo llena verifyToken).
export function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'No tienes permiso para realizar esta acción'));
    }
    next();
  };
}
