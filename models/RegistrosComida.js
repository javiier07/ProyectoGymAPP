const mongoose = require('mongoose');

const itemComidaSchema = new mongoose.Schema(
  {
    alimentoCodigo: {
      type: String,
      trim: true,
      uppercase: true,
      default: ''
    },
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    gramos: {
      type: Number,
      required: true,
      min: 1
    },
    kcal: {
      type: Number,
      required: true,
      min: 0
    },
    proteina: {
      type: Number,
      required: true,
      min: 0
    },
    carbos: {
      type: Number,
      required: true,
      min: 0
    },
    grasas: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const registroComidaSchema = new mongoose.Schema(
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
    tiempoComida: {
      type: String,
      enum: ['desayuno', 'almuerzo', 'cena', 'snack'],
      required: true
    },
    items: {
      type: [itemComidaSchema],
      default: []
    },
    totales: {
      kcal: { type: Number, default: 0 },
      proteina: { type: Number, default: 0 },
      carbos: { type: Number, default: 0 },
      grasas: { type: Number, default: 0 }
    },
    notas: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

const RegistroComida = mongoose.model('RegistroComida', registroComidaSchema);
module.exports = RegistroComida;