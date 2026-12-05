import mongoose from 'mongoose';
import User, { MIN_PASSWORD_LENGTH } from '../models/User.js';
import { AppError } from '../middlewares/errorHandler.js';

// API de usuarios (CP-54 · specs/003 · plan 001 §4). Solo administrador.
// Cubre RF-13 a RF-21 y RF-42. Ninguna respuesta incluye passwordHash (RF-17):
// el modelo lo quita en toJSON y no se selecciona en las consultas.

const VALIDATION_MESSAGE = 'Hay datos inválidos. Corrige los campos indicados.';

function notFoundError() {
  return new AppError(404, 'NOT_FOUND', 'No se encontró el usuario.');
}

function selfActionError(message) {
  return new AppError(403, 'SELF_ACTION_FORBIDDEN', message);
}

// RF-15: la contraseña en claro se valida aquí, antes de generar el hash (plan 001 §3).
function passwordError(password, required) {
  if (password === undefined || password === null) {
    return required ? 'La contraseña es obligatoria.' : null;
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return null;
}

// Junta los errores de la contraseña y los del modelo en un solo 400 (RF-41).
function validationError(user, pwdMessage) {
  const fields = {};
  const err = user.validateSync();
  if (err?.errors) {
    for (const [path, detail] of Object.entries(err.errors)) {
      if (path !== 'passwordHash') fields[path] = detail.message;
    }
  }
  if (pwdMessage) fields.password = pwdMessage;
  return Object.keys(fields).length > 0
    ? new AppError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, fields)
    : null;
}

const isSelf = (req, id) => String(req.user._id) === String(id);

// GET /api/users  (RF-18): lista con nombre, correo y rol, sin contraseñas.
export async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort({ name: 1 });
    res.json({ data: users });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:id  (RF-18, RF-42)
export async function getUser(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const user = await User.findById(id);
    if (!user) throw notFoundError();

    res.json({ data: user });
  } catch (err) {
    next(err);
  }
}

// POST /api/users  (RF-13 a RF-17)
// Correo repetido sin distinguir mayúsculas ni espacios → 409 DUPLICATE_EMAIL (RF-14):
// el modelo guarda el correo con trim y en minúsculas, y el índice único lo rechaza.
export async function createUser(req, res, next) {
  try {
    const { name, email, role, password } = req.body || {};
    const user = new User({ name, email, role, passwordHash: 'pendiente' });

    const invalid = validationError(user, passwordError(password, true));
    if (invalid) throw invalid;

    user.passwordHash = await User.hashPassword(password); // RF-17
    await user.save();

    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/:id  (RF-19, RF-21, RF-42): edita nombre, rol o contraseña.
// La contraseña solo cambia si se envía; si se envía, debe cumplir RF-15.
export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const { name, role, password } = req.body || {};

    // RF-21: el administrador no puede quitarse a sí mismo el rol de administrador.
    if (isSelf(req, id) && role !== undefined && role !== 'admin') {
      throw selfActionError('No puedes quitarte el rol de administrador.');
    }

    const user = await User.findById(id).select('+passwordHash');
    if (!user) throw notFoundError();

    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;

    const invalid = validationError(user, passwordError(password, false));
    if (invalid) throw invalid;

    if (password !== undefined && password !== null) {
      user.passwordHash = await User.hashPassword(password);
    }
    await user.save();

    res.json({ data: user });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/:id  (RF-20, RF-21, RF-42)
// Al eliminarlo, su token deja de servir porque verifyToken busca al usuario en la base (RF-45).
export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    // RF-21: el administrador no puede eliminar su propia cuenta.
    if (isSelf(req, id)) {
      throw selfActionError('No puedes eliminar tu propia cuenta.');
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) throw notFoundError();

    res.json({ data: { id: String(user._id) } });
  } catch (err) {
    next(err);
  }
}
