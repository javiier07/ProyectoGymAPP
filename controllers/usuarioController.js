const usuarioService = require('../services/usuarioService');

const iniciarSesion = async (req, res) => {
    try {
        const usuario = await usuarioService.iniciarSesion(req.body);
        res.status(200).json({
            success: true,
            data: usuario,
            message: 'Inicio de sesion exitoso'
        });
    } catch (error) {
        res.status(401).json({
            success: false,
            message: error.message,
            error: error.message
        });
    }
};

const obtenerUsuarios = async (req, res) => {
    try {
        const usuarios = await usuarioService.obtenerUsuarios();

        res.status(200).json({
            success: true,
            total: usuarios.length,
            data: usuarios
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener los usuarios',
            error: error.message
        });
    }
};

const obtenerUsuario = async (req, res) => {
    try {
        const { perfilCodigo } = req.params;
        const usuario = await usuarioService.obtenerUsuario({ perfilCodigo });

        if (!usuario) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            data: usuario
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener el usuario',
            error: error.message
        });
    }
};

const crearUsuario = async (req, res) => {
    try {
        const nuevoUsuario = await usuarioService.crearUsuario(req.body);

        res.status(201).json({
            success: true,
            message: 'Usuario creado correctamente',
            data: nuevoUsuario
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al crear el usuario',
            error: error.message
        });
    }
};

const actualizarUsuario = async (req, res) => {
    try {
        const { perfilCodigo } = req.params;
        const usuarioActualizado = await usuarioService.actualizarUsuario(
            { perfilCodigo },
            req.body
        );

        if (!usuarioActualizado) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Usuario actualizado correctamente',
            data: usuarioActualizado
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el usuario',
            error: error.message
        });
    }
};

const eliminarUsuario = async (req, res) => {
    try {
        const { perfilCodigo } = req.params;
        const usuarioEliminado = await usuarioService.eliminarUsuario({ perfilCodigo });

        if (!usuarioEliminado) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Usuario eliminado correctamente',
            data: usuarioEliminado
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el usuario',
            error: error.message
        });
    }
};

module.exports = {
    iniciarSesion,
    obtenerUsuarios,
    obtenerUsuario,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario
};