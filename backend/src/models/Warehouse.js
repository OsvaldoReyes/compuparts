import mongoose from 'mongoose';

// Almacén de CompuParts (Spec 004 · RF-22, RF-23).
// El número de productos NO se guarda aquí: se calcula al listar (RF-24).
const warehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del almacén es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [80, 'El nombre debe tener como máximo 80 caracteres'],
    },
    location: {
      type: String,
      required: [true, 'La ubicación del almacén es obligatoria'],
      trim: true,
      minlength: [2, 'La ubicación debe tener al menos 2 caracteres'],
      maxlength: [120, 'La ubicación debe tener como máximo 120 caracteres'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'La descripción debe tener como máximo 300 caracteres'],
    },
  },
  { timestamps: true }
);

// RF-23: nombre único sin distinguir mayúsculas.
// `trim` quita los espacios exteriores y la collation (strength 2) ignora
// mayúsculas/minúsculas, pero respeta acentos («Almacén» ≠ «Almacen»).
warehouseSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'es', strength: 2 } }
);

warehouseSchema.set('toJSON', {
  versionKey: false,
});

const Warehouse = mongoose.model('Warehouse', warehouseSchema);

export default Warehouse;
