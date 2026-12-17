const express = require('express');
const router = express.Router();
const registroComidaController = require('../controllers/registroComidaController');

router.get('/', registroComidaController.obtenerRegistrosComida);
router.get('/:perfilCodigo/:fecha', registroComidaController.obtenerRegistroComida);
router.get('/:perfilCodigo/:fecha/:tiempoComida', registroComidaController.obtenerRegistroComida);
router.post('/', registroComidaController.crearRegistroComida);
router.put('/:perfilCodigo/:fecha/:tiempoComida', registroComidaController.actualizarRegistroComida);
router.delete('/:perfilCodigo/:fecha/:tiempoComida', registroComidaController.eliminarRegistroComida);

module.exports = router;