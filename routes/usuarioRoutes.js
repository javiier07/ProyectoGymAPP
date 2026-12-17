const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');

router.post('/login', usuarioController.iniciarSesion);
router.get('/', usuarioController.obtenerUsuarios);
router.get('/:perfilCodigo', usuarioController.obtenerUsuario);
router.post('/', usuarioController.crearUsuario);
router.put('/:perfilCodigo', usuarioController.actualizarUsuario);
router.delete('/:perfilCodigo', usuarioController.eliminarUsuario);

module.exports = router;