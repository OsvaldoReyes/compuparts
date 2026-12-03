import mongoose from 'mongoose';

// Categorías permitidas (RF-35).
export const CATEGORIAS = [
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

const productoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio.'],
      trim: true,
    },
    // SKU único y normalizado: sin espacios exteriores y en mayúsculas (RF-31).
    sku: {
      type: String,
      required: [true, 'El SKU es obligatorio.'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    categoria: {
      type: String,
      required: [true, 'La categoría es obligatoria.'],
      enum: { values: CATEGORIAS, message: 'La categoría no está permitida.' },
    },
    marca: {
      type: String,
      required: [true, 'La marca es obligatoria.'],
      trim: true,
    },
    // Mayor que 0 (RF-32).
    precio: {
      type: Number,
      required: [true, 'El precio es obligatorio.'],
      validate: {
        validator: (valor) => valor > 0,
        message: 'El precio debe ser mayor que 0.',
      },
    },
    // Entero mayor o igual a 0 (RF-33).
    existencias: {
      type: Number,
      required: [true, 'Las existencias son obligatorias.'],
      validate: {
        validator: (valor) => Number.isInteger(valor) && valor >= 0,
        message: 'Las existencias deben ser un número entero mayor o igual a 0.',
      },
    },
    // Cada producto pertenece a un solo almacén (RF-34 se valida en el servicio).
    almacen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Almacen',
      required: [true, 'El almacén es obligatorio.'],
    },
  },
  { timestamps: true }
);

export const Producto = mongoose.model('Producto', productoSchema);
