const bcrypt = require('bcryptjs');
const Usuario = require('../models/Usuarios');

const normalizarCodigo = (codigo) => String(codigo || '').trim().toLowerCase();

const validarPinNumerico = (pin) => {
    const pinTexto = String(pin ?? '').trim();
    if (!/^\d{4,6}$/.test(pinTexto)) {
        throw new Error('El PIN debe ser numérico de 4 a 6 dígitos');
    }
    return pinTexto;
};

const validarDatosUsuario = (datosUsuario, esActualizacion = false) => {
    if (!esActualizacion) {
        if (!datosUsuario.perfilCodigo || !datosUsuario.nombre) {
            throw new Error('todos los campos son obligatorios');
        }
    }

    if (datosUsuario.pin !== undefined && datosUsuario.pin !== null && String(datosUsuario.pin).trim() !== '') {
        validarPinNumerico(datosUsuario.pin);
    }

    if (datosUsuario.pesoKg !== undefined) {
        const peso = Number(datosUsuario.pesoKg);
        if (Number.isNaN(peso) || peso < 20 || peso > 350) {
            throw new Error('El peso debe estar entre 20 y 350 kg');
        }
    }

    if (datosUsuario.objetivoKcal !== undefined) {
        const kcal = Number(datosUsuario.objetivoKcal);
        if (Number.isNaN(kcal) || kcal < 800 || kcal > 10000) {
            throw new Error('El objetivo de calorías debe estar entre 800 y 10000 kcal');
        }
    }

    const metas = [
        { campo: 'metaProteinaG', max: 1000, etiqueta: 'proteína' },
        { campo: 'metaCarbosG', max: 2000, etiqueta: 'carbohidratos' },
        { campo: 'metaGrasasG', max: 500, etiqueta: 'grasas' }
    ];

    for (const meta of metas) {
        if (datosUsuario[meta.campo] !== undefined) {
            const valor = Number(datosUsuario[meta.campo]);
            if (Number.isNaN(valor) || valor < 0 || valor > meta.max) {
                throw new Error(`La meta de ${meta.etiqueta} debe estar entre 0 y ${meta.max} g`);
            }
        }
    }

    if (datosUsuario.metaDiasSemana !== undefined) {
        const dias = Number(datosUsuario.metaDiasSemana);
        if (Number.isNaN(dias) || dias < 1 || dias > 7) {
            throw new Error('La meta de días por semana debe estar entre 1 y 7');
        }
    }
};

const iniciarSesion = async ({ perfilCodigo, pin, pinHash }) => {
    const pinIngresado = pin ?? pinHash;
    if (!perfilCodigo || pinIngresado === undefined || pinIngresado === null || String(pinIngresado).trim() === '') {
        throw new Error('todos los campos son obligatorios');
    }

    const pinLimpio = validarPinNumerico(pinIngresado);
    const codigoNormalizado = normalizarCodigo(perfilCodigo);

    const usuario = await Usuario.findOne({ perfilCodigo: codigoNormalizado });
    if (!usuario || !usuario.pinHash) {
        throw new Error('Credenciales invalidas');
    }

    const pinValido = await bcrypt.compare(pinLimpio, usuario.pinHash);
    if (!pinValido) {
        throw new Error('Credenciales invalidas');
    }

    return usuario;
};

const obtenerUsuarios = async () => {
    const usuarios = await Usuario.find();
    return usuarios;
};

const obtenerUsuario = async ({ perfilCodigo }) => {
    if (!perfilCodigo) {
        throw new Error('El código de perfil es obligatorio');
    }
    const usuario = await Usuario.findOne({ perfilCodigo: normalizarCodigo(perfilCodigo) });
    return usuario;
};

const crearUsuario = async (datosUsuario) => {
    validarDatosUsuario(datosUsuario, false);

    const codigoNormalizado = normalizarCodigo(datosUsuario.perfilCodigo);
    const existeUsuario = await Usuario.findOne({ perfilCodigo: codigoNormalizado });
    if (existeUsuario) {
        throw new Error(`Ya existe un perfil con el código ${codigoNormalizado}`);
    }

    const datosPreparados = {
        ...datosUsuario,
        perfilCodigo: codigoNormalizado
    };

    if (datosUsuario.pin !== undefined && datosUsuario.pin !== null && String(datosUsuario.pin).trim() !== '') {
        const pinLimpio = validarPinNumerico(datosUsuario.pin);
        datosPreparados.pinHash = await bcrypt.hash(pinLimpio, 12);
    } else if (datosUsuario.pinHash) {
        const pinLimpio = validarPinNumerico(datosUsuario.pinHash);
        datosPreparados.pinHash = await bcrypt.hash(pinLimpio, 12);
    } else {
        datosPreparados.pinHash = null;
    }

    delete datosPreparados.pin;

    const nuevoUsuario = await Usuario.create(datosPreparados);
    return nuevoUsuario;
};

const actualizarUsuario = async ({ perfilCodigo }, datosUsuario) => {
    if (!perfilCodigo) {
        throw new Error('El código de perfil es obligatorio');
    }

    validarDatosUsuario(datosUsuario, true);

    const codigoNormalizado = normalizarCodigo(perfilCodigo);
    const datosActualizados = { ...datosUsuario };
    delete datosActualizados.perfilCodigo;

    const pinNuevo = datosActualizados.pin ?? datosActualizados.pinHash;
    if (pinNuevo !== undefined) {
        if (pinNuevo === null || String(pinNuevo).trim() === '') {
            datosActualizados.pinHash = null;
        } else {
            const pinLimpio = validarPinNumerico(pinNuevo);
            datosActualizados.pinHash = await bcrypt.hash(pinLimpio, 12);
        }
    }

    delete datosActualizados.pin;

    const usuarioActualizado = await Usuario.findOneAndUpdate(
        { perfilCodigo: codigoNormalizado },
        datosActualizados,
        { new: true, runValidators: true }
    );

    return usuarioActualizado;
};

const eliminarUsuario = async ({ perfilCodigo }) => {
    if (!perfilCodigo) {
        throw new Error('El código de perfil es obligatorio');
    }
    const usuarioEliminado = await Usuario.findOneAndDelete({
        perfilCodigo: normalizarCodigo(perfilCodigo)
    });
    return usuarioEliminado;
};

module.exports = {
    iniciarSesion,
    obtenerUsuarios,
    obtenerUsuario,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario
};