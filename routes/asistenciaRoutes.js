const express = require('express');
const router = express.Router();
const asistenciaController = require('../controllers/asistenciaController');

router.get('/', asistenciaController.obtenerAsistencias);
router.get('/:perfilCodigo/:fecha', asistenciaController.obtenerAsistencia);
router.post('/', asistenciaController.crearAsistencia);
router.put('/:perfilCodigo/:fecha', asistenciaController.actualizarAsistencia);
router.delete('/:perfilCodigo/:fecha', asistenciaController.eliminarAsistencia);

module.exports = router;