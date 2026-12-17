const Asistencia = require('../models/Asistencias');
const Usuario = require('../models/Usuarios');

const INTENSIDADES_VALIDAS = ['descanso', 'baja', 'media', 'alta', 'pr'];

const normalizarPerfilCodigo = (codigo) => String(codigo || '').trim().toLowerCase();

const normalizarFecha = (fecha) => {
    const fechaTexto = String(fecha || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaTexto)) {
        throw new Error('La fecha debe tener el formato YYYY-MM-DD');
    }
    return fechaTexto;
};

const validarUsuarioExiste = async (perfilCodigo) => {
    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const usuario = await Usuario.findOne({ perfilCodigo: codigoNormalizado });
    if (!usuario) {
        throw new Error(`No existe un perfil con el código ${codigoNormalizado}`);
    }
    return codigoNormalizado;
};

const validarDatosAsistencia = (datosAsistencia, esActualizacion = false) => {
    if (!esActualizacion) {
        if (!datosAsistencia.perfilCodigo || !datosAsistencia.fecha) {
            throw new Error('todos los campos son obligatorios');
        }
    }

    if (datosAsistencia.fecha !== undefined) {
        normalizarFecha(datosAsistencia.fecha);
    }

    if (datosAsistencia.asistio !== undefined && typeof datosAsistencia.asistio !== 'boolean') {
        throw new Error('El campo asistio debe ser booleano (true o false)');
    }

    if (datosAsistencia.intensidad !== undefined) {
        const intensidadTexto = String(datosAsistencia.intensidad).trim().toLowerCase();
        if (!INTENSIDADES_VALIDAS.includes(intensidadTexto)) {
            throw new Error(`La intensidad debe ser una de: ${INTENSIDADES_VALIDAS.join(', ')}`);
        }
    }

    if (datosAsistencia.duracionMin !== undefined) {
        const duracion = Number(datosAsistencia.duracionMin);
        if (Number.isNaN(duracion) || duracion < 0 || duracion > 600) {
            throw new Error('La duración debe estar entre 0 y 600 minutos');
        }
    }
};

const obtenerAsistencias = async (filtros = {}) => {
    const consulta = {};

    if (filtros.perfilCodigo) {
        consulta.perfilCodigo = normalizarPerfilCodigo(filtros.perfilCodigo);
    }

    if (filtros.fecha) {
        consulta.fecha = normalizarFecha(filtros.fecha);
    }

    if (filtros.desde || filtros.hasta) {
        consulta.fecha = {};
        if (filtros.desde) {
            consulta.fecha.$gte = normalizarFecha(filtros.desde);
        }
        if (filtros.hasta) {
            consulta.fecha.$lte = normalizarFecha(filtros.hasta);
        }
    }

    const asistencias = await Asistencia.find(consulta).sort({ fecha: -1 });
    return asistencias;
};

const obtenerAsistencia = async ({ perfilCodigo, fecha }) => {
    if (!perfilCodigo || !fecha) {
        throw new Error('El código de perfil y la fecha son obligatorios');
    }

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);

    const asistencia = await Asistencia.findOne({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada
    });

    return asistencia;
};

const crearAsistencia = async (datosAsistencia) => {
    validarDatosAsistencia(datosAsistencia, false);

    const codigoNormalizado = await validarUsuarioExiste(datosAsistencia.perfilCodigo);
    const fechaNormalizada = normalizarFecha(datosAsistencia.fecha);

    const existeAsistencia = await Asistencia.findOne({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada
    });

    if (existeAsistencia) {
        throw new Error(`Ya existe un registro de asistencia para ${codigoNormalizado} en la fecha ${fechaNormalizada}`);
    }

    const datosPreparados = {
        ...datosAsistencia,
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada,
        asistio: datosAsistencia.asistio !== undefined ? datosAsistencia.asistio : true,
        intensidad: datosAsistencia.intensidad
            ? String(datosAsistencia.intensidad).trim().toLowerCase()
            : 'media',
        enfoque: datosAsistencia.enfoque
            ? String(datosAsistencia.enfoque).trim().toUpperCase()
            : 'GENERAL'
    };

    const nuevaAsistencia = await Asistencia.create(datosPreparados);
    return nuevaAsistencia;
};

const actualizarAsistencia = async ({ perfilCodigo, fecha }, datosAsistencia) => {
    if (!perfilCodigo || !fecha) {
        throw new Error('El código de perfil y la fecha son obligatorios');
    }

    validarDatosAsistencia(datosAsistencia, true);

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);

    const datosActualizados = { ...datosAsistencia };
    delete datosActualizados.perfilCodigo;
    delete datosActualizados.fecha;

    if (datosActualizados.intensidad !== undefined) {
        datosActualizados.intensidad = String(datosActualizados.intensidad).trim().toLowerCase();
    }

    if (datosActualizados.enfoque !== undefined) {
        datosActualizados.enfoque = String(datosActualizados.enfoque).trim().toUpperCase();
    }

    const asistenciaActualizada = await Asistencia.findOneAndUpdate(
        { perfilCodigo: codigoNormalizado, fecha: fechaNormalizada },
        datosActualizados,
        { new: true, runValidators: true }
    );

    return asistenciaActualizada;
};

const eliminarAsistencia = async ({ perfilCodigo, fecha }) => {
    if (!perfilCodigo || !fecha) {
        throw new Error('El código de perfil y la fecha son obligatorios');
    }

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);

    const asistenciaEliminada = await Asistencia.findOneAndDelete({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada
    });

    return asistenciaEliminada;
};

module.exports = {
    obtenerAsistencias,
    obtenerAsistencia,
    crearAsistencia,
    actualizarAsistencia,
    eliminarAsistencia
};