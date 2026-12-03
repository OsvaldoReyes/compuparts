import mongoose from 'mongoose';

// Categorías permitidas (RF-35).
export const CATEGORIES = [
  'Procesador',
  'Tarjeta de video',
  'Memoria RAM',
  'Almacenamiento',
  'Tarjeta madre',
  'Fuente de poder',
  'Gabinete',
  'Periférico',
  'Otro',
];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
      maxlength: [120, 'El nombre no puede tener más de 120 caracteres.'],
    },
    // SKU único y normalizado: sin espacios exteriores y en mayúsculas (RF-31).
    sku: {
      type: String,
      required: [true, 'El SKU es obligatorio.'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    category: {
      type: String,
      required: [true, 'La categoría es obligatoria.'],
      enum: { values: CATEGORIES, message: 'La categoría no está permitida.' },
    },
    brand: {
      type: String,
      required: [true, 'La marca es obligatoria.'],
      trim: true,
      minlength: [1, 'La marca es obligatoria.'],
      maxlength: [60, 'La marca no puede tener más de 60 caracteres.'],
    },
    // Mayor que 0 (RF-32).
    price: {
      type: Number,
      required: [true, 'El precio es obligatorio.'],
      validate: {
        validator: (value) => value > 0,
        message: 'El precio debe ser mayor que 0.',
      },
    },
    // Entero mayor o igual a 0 (RF-33).
    stock: {
      type: Number,
      required: [true, 'Las existencias son obligatorias.'],
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: 'Las existencias deben ser un número entero mayor o igual a 0.',
      },
    },
    // Cada producto pertenece a un solo almacén. Que exista se valida en el controlador (RF-34).
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: [true, 'El almacén es obligatorio.'],
      index: true,
    },
  },
  { timestamps: true }
);

export const Product = mongoose.model('Product', productSchema);
