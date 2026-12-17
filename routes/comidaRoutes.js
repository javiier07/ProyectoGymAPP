const express = require('express');
const router = express.Router();
const comidaController = require('../controllers/comidaController');

router.get('/', comidaController.obtenerComidas);
router.get('/:alimentoCodigo', comidaController.obtenerComidaPorCodigo);
router.post('/', comidaController.crearComida);
router.put('/:alimentoCodigo', comidaController.actualizarComidaPorCodigo);
router.delete('/:alimentoCodigo', comidaController.eliminarComidaPorCodigo);

module.exports = router;