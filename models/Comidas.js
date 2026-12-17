const mongoose = require('mongoose');

const alimentoSchema = new mongoose.Schema(
  {
    alimentoCodigo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    perfilCodigo: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'compartido'
    },
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    categoria: {
      type: String,
      enum: ['proteina', 'carbohidrato', 'grasa', 'lacteo', 'fruta_verdura', 'mixto'],
      default: 'mixto'
    },
    porcionBaseGramos: {
      type: Number,
      required: true,
      min: 1,
      default: 100
    },
    kcalPorBase: {
      type: Number,
      required: true,
      min: 0
    },
    proteinaPorBase: {
      type: Number,
      required: true,
      min: 0
    },
    carbosPorBase: {
      type: Number,
      required: true,
      min: 0
    },
    grasasPorBase: {
      type: Number,
      required: true,
      min: 0
    },
    esCrudo: {
      type: Boolean,
      default: false
    },
    estado: {
      type: String,
      enum: ['activo', 'archivado'],
      default: 'activo'
    }
  },
  { timestamps: true }
);

const Alimento = mongoose.model('Alimento', alimentoSchema);
module.exports = Alimento;