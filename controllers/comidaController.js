const comidaService = require('../services/comidaService');

const obtenerComidas = async (req, res) => {
    try {
        const comidas = await comidaService.obtenerComidas(req.query);

        res.status(200).json({
            success: true,
            total: comidas.length,
            data: comidas
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener las comidas',
            error: error.message
        });
    }
};

const obtenerComidaPorCodigo = async (req, res) => {
    try {
        const comida = await comidaService.obtenerComidaPorCodigo(req.params.alimentoCodigo);

        if (!comida) {
            return res.status(404).json({
                success: false,
                message: 'Alimento no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            data: comida
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener el alimento',
            error: error.message
        });
    }
};

const crearComida = async (req, res) => {
    try {
        const nuevaComida = await comidaService.crearComida(req.body);

        res.status(201).json({
            success: true,
            message: 'Alimento creado correctamente',
            data: nuevaComida
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al crear el alimento',
            error: error.message
        });
    }
};

const actualizarComidaPorCodigo = async (req, res) => {
    try {
        const comidaActualizada = await comidaService.actualizarComidaPorCodigo(
            req.params.alimentoCodigo,
            req.body
        );

        if (!comidaActualizada) {
            return res.status(404).json({
                success: false,
                message: 'Alimento no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Alimento actualizado correctamente',
            data: comidaActualizada
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el alimento',
            error: error.message
        });
    }
};

const eliminarComidaPorCodigo = async (req, res) => {
    try {
        const comidaEliminada = await comidaService.eliminarComidaPorCodigo(req.params.alimentoCodigo);

        if (!comidaEliminada) {
            return res.status(404).json({
                success: false,
                message: 'Alimento no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Alimento eliminado correctamente',
            data: comidaEliminada
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el alimento',
            error: error.message
        });
    }
};

module.exports = {
    obtenerComidas,
    obtenerComidaPorCodigo,
    crearComida,
    actualizarComidaPorCodigo,
    eliminarComidaPorCodigo
};