const registroComidaService = require('../services/registroComidaService');

const obtenerRegistrosComida = async (req, res) => {
    try {
        const registros = await registroComidaService.obtenerRegistrosComida(req.query);

        res.status(200).json({
            success: true,
            total: registros.length,
            data: registros
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener los registros de comida',
            error: error.message
        });
    }
};

const obtenerRegistroComida = async (req, res) => {
    try {
        const { perfilCodigo, fecha, tiempoComida } = req.params;
        const registro = await registroComidaService.obtenerRegistroComida({
            perfilCodigo,
            fecha,
            tiempoComida
        });

        const noEncontrado = Array.isArray(registro) ? registro.length === 0 : !registro;

        if (noEncontrado) {
            return res.status(404).json({
                success: false,
                message: 'Registro de comida no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            ...(Array.isArray(registro) && { total: registro.length }),
            data: registro
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener el registro de comida',
            error: error.message
        });
    }
};

const crearRegistroComida = async (req, res) => {
    try {
        const nuevoRegistro = await registroComidaService.crearRegistroComida(req.body);

        res.status(201).json({
            success: true,
            message: 'Registro de comida creado correctamente',
            data: nuevoRegistro
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al crear el registro de comida',
            error: error.message
        });
    }
};

const actualizarRegistroComida = async (req, res) => {
    try {
        const { perfilCodigo, fecha, tiempoComida } = req.params;
        const registroActualizado = await registroComidaService.actualizarRegistroComida(
            { perfilCodigo, fecha, tiempoComida },
            req.body
        );

        if (!registroActualizado) {
            return res.status(404).json({
                success: false,
                message: 'Registro de comida no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Registro de comida actualizado correctamente',
            data: registroActualizado
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el registro de comida',
            error: error.message
        });
    }
};

const eliminarRegistroComida = async (req, res) => {
    try {
        const { perfilCodigo, fecha, tiempoComida } = req.params;
        const registroEliminado = await registroComidaService.eliminarRegistroComida({
            perfilCodigo,
            fecha,
            tiempoComida
        });

        if (!registroEliminado) {
            return res.status(404).json({
                success: false,
                message: 'Registro de comida no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Registro de comida eliminado correctamente',
            data: registroEliminado
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el registro de comida',
            error: error.message
        });
    }
};

module.exports = {
    obtenerRegistrosComida,
    obtenerRegistroComida,
    crearRegistroComida,
    actualizarRegistroComida,
    eliminarRegistroComida
};