import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../middlewares/errorHandler.js';

// POST /api/auth/login  (RF-01, RF-02, RF-03; Plan 002 §5)
export async function login(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const fields = {};
    if (!email) fields.email = 'El correo es obligatorio.';
    if (!password) fields.password = 'La contraseña es obligatoria.';
    if (Object.keys(fields).length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Hay datos inválidos. Corrige los campos indicados.', fields);
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    const passwordOk = user ? await User.comparePassword(password, user.passwordHash) : false;
    // Mismo código y mismo mensaje si el correo no existe o la contraseña es incorrecta (RF-02).
    if (!passwordOk) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos');
    }

    const { jwtSecret, jwtExpiresIn } = req.app.locals;
    if (!jwtSecret) throw new Error('JWT_SECRET no está configurado en la aplicación.');

    // Payload: { sub, name, email, role }, nunca la contraseña (RF-03).
    const token = jwt.sign({ name: user.name, email: user.email, role: user.role }, jwtSecret, {
      algorithm: 'HS256',
      subject: String(user._id),
      expiresIn: jwtExpiresIn || '8h',
    });

    // user.toJSON() ya quita passwordHash y __v (RF-17).
    res.json({ data: { token, user } });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me  (RF-45, RF-46): el usuario vigente, tomado de la base por verifyToken.
export function me(req, res) {
  res.json({ data: { user: req.user } });
}
