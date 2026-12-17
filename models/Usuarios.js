const mongoose = require('mongoose');

const perfilSchema = new mongoose.Schema(
  {
    perfilCodigo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    apodo: {
      type: String,
      trim: true,
      default: ''
    },
    pinHash: {
      type: String,
      default: null
    },
    pesoKg: {
      type: Number,
      min: 20,
      max: 350,
      default: 70
    },
    objetivoKcal: {
      type: Number,
      min: 800,
      max: 10000,
      default: 2000
    },
    metaProteinaG: {
      type: Number,
      min: 0,
      max: 1000,
      default: 150
    },
    metaCarbosG: {
      type: Number,
      min: 0,
      max: 2000,
      default: 200
    },
    metaGrasasG: {
      type: Number,
      min: 0,
      max: 500,
      default: 60
    },
    metaDiasSemana: {
      type: Number,
      min: 1,
      max: 7,
      default: 5
    },
    estado: {
      type: String,
      enum: ['activo', 'inactivo'],
      default: 'activo'
    }
  },
  { timestamps: true }
);

const Perfil = mongoose.model('Perfil', perfilSchema);
module.exports = Perfil;