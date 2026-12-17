const asistenciaService = require('../services/asistenciaService');

const obtenerAsistencias = async (req, res) => {
    try {
        const asistencias = await asistenciaService.obtenerAsistencias(req.query);

        res.status(200).json({
            success: true,
            total: asistencias.length,
            data: asistencias
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener las asistencias',
            error: error.message
        });
    }
};

const obtenerAsistencia = async (req, res) => {
    try {
        const { perfilCodigo, fecha } = req.params;
        const asistencia = await asistenciaService.obtenerAsistencia({ perfilCodigo, fecha });

        if (!asistencia) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            data: asistencia
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener la asistencia',
            error: error.message
        });
    }
};

const crearAsistencia = async (req, res) => {
    try {
        const nuevaAsistencia = await asistenciaService.crearAsistencia(req.body);

        res.status(201).json({
            success: true,
            message: 'Asistencia registrada correctamente',
            data: nuevaAsistencia
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al registrar la asistencia',
            error: error.message
        });
    }
};

const actualizarAsistencia = async (req, res) => {
    try {
        const { perfilCodigo, fecha } = req.params;
        const asistenciaActualizada = await asistenciaService.actualizarAsistencia(
            { perfilCodigo, fecha },
            req.body
        );

        if (!asistenciaActualizada) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Asistencia actualizada correctamente',
            data: asistenciaActualizada
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar la asistencia',
            error: error.message
        });
    }
};

const eliminarAsistencia = async (req, res) => {
    try {
        const { perfilCodigo, fecha } = req.params;
        const asistenciaEliminada = await asistenciaService.eliminarAsistencia({ perfilCodigo, fecha });

        if (!asistenciaEliminada) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Asistencia eliminada correctamente',
            data: asistenciaEliminada
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar la asistencia',
            error: error.message
        });
    }
};

module.exports = {
    obtenerAsistencias,
    obtenerAsistencia,
    crearAsistencia,
    actualizarAsistencia,
    eliminarAsistencia
};