import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Usuario de CompuParts (Spec 001 · RF-12, RF-14, RF-16, RF-17; Plan 001 §3).
// La contraseña en claro NUNCA se guarda: solo el hash (bcrypt, costo 10).

export const ROLES = ['admin', 'employee'];
export const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_COST = 10;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
      maxlength: [80, 'El nombre debe tener como máximo 80 caracteres.'],
    },
    email: {
      type: String,
      required: [true, 'El correo es obligatorio.'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.'],
    },
    // select:false → no sale en las consultas salvo que se pida con .select('+passwordHash').
    passwordHash: {
      type: String,
      required: [true, 'La contraseña es obligatoria.'],
      select: false,
    },
    role: {
      type: String,
      required: [true, 'El rol es obligatorio.'],
      enum: { values: ROLES, message: 'El rol debe ser admin o employee.' },
    },
  },
  { timestamps: true }
);

// RF-14: correo único (se guarda en minúsculas gracias a `lowercase`).
userSchema.index({ email: 1 }, { unique: true });

// RF-17: la respuesta JSON nunca incluye el hash ni __v.
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

// Genera el hash de una contraseña en claro. Valida el largo mínimo (8 caracteres).
userSchema.statics.hashPassword = async function hashPassword(plain) {
  if (typeof plain !== 'string' || plain.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  }
  return bcrypt.hash(plain, BCRYPT_COST);
};

// Compara una contraseña en claro contra un hash (lo usará el login, CP-25).
userSchema.statics.comparePassword = function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
};

const User = mongoose.model('User', userSchema);
export default User;
