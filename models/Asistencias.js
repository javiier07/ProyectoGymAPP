const mongoose = require('mongoose');

const asistenciaSchema = new mongoose.Schema(
  {
    perfilCodigo: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    fecha: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },
    asistio: {
      type: Boolean,
      required: true,
      default: true
    },
    intensidad: {
      type: String,
      enum: ['descanso', 'baja', 'media', 'alta', 'pr'],
      default: 'media'
    },
    enfoque: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'GENERAL'
    },
    duracionMin: {
      type: Number,
      min: 0,
      max: 600,
      default: 60
    },
    notas: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

asistenciaSchema.index({ perfilCodigo: 1, fecha: 1 }, { unique: true });

const Asistencia = mongoose.model('Asistencia', asistenciaSchema);
module.exports = Asistencia;