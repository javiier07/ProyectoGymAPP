const Alimento = require('../models/Comidas');
const Usuario = require('../models/Usuarios');

const CATEGORIAS_VALIDAS = ['proteina', 'carbohidrato', 'grasa', 'lacteo', 'fruta_verdura', 'mixto'];
const ESTADOS_VALIDOS = ['activo', 'archivado'];

const normalizarAlimentoCodigo = (codigo) => String(codigo || '').trim().toUpperCase();

const normalizarPerfilCodigo = (codigo) => String(codigo || '').trim().toLowerCase();

const validarPerfilSiAplica = async (perfilCodigo) => {
    if (perfilCodigo === undefined || perfilCodigo === null || String(perfilCodigo).trim() === '') {
        return 'compartido';
    }

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    if (codigoNormalizado === 'compartido') {
        return 'compartido';
    }

    const usuario = await Usuario.findOne({ perfilCodigo: codigoNormalizado });
    if (!usuario) {
        throw new Error(`No existe un perfil con el código ${codigoNormalizado}`);
    }

    return codigoNormalizado;
};

const validarNumeroNoNegativo = (valor, nombreCampo, minimo = 0) => {
    const numero = Number(valor);
    if (Number.isNaN(numero) || numero < minimo) {
        throw new Error(`El campo ${nombreCampo} debe ser un número mayor o igual a ${minimo}`);
    }
    return numero;
};

const validarDatosComida = (datosComida, esActualizacion = false) => {
    if (!esActualizacion) {
        if (
            !datosComida.alimentoCodigo ||
            !datosComida.nombre ||
            datosComida.kcalPorBase === undefined ||
            datosComida.proteinaPorBase === undefined ||
            datosComida.carbosPorBase === undefined ||
            datosComida.grasasPorBase === undefined
        ) {
            throw new Error('todos los campos son obligatorios');
        }
    }

    if (datosComida.alimentoCodigo !== undefined && String(datosComida.alimentoCodigo).trim() === '') {
        throw new Error('El código del alimento no puede estar vacío');
    }

    if (datosComida.nombre !== undefined && String(datosComida.nombre).trim() === '') {
        throw new Error('El nombre del alimento no puede estar vacío');
    }

    if (datosComida.categoria !== undefined) {
        const categoriaTexto = String(datosComida.categoria).trim().toLowerCase();
        if (!CATEGORIAS_VALIDAS.includes(categoriaTexto)) {
            throw new Error(`La categoría debe ser una de: ${CATEGORIAS_VALIDAS.join(', ')}`);
        }
    }

    if (datosComida.estado !== undefined) {
        const estadoTexto = String(datosComida.estado).trim().toLowerCase();
        if (!ESTADOS_VALIDOS.includes(estadoTexto)) {
            throw new Error(`El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}`);
        }
    }

    if (datosComida.porcionBaseGramos !== undefined) {
        validarNumeroNoNegativo(datosComida.porcionBaseGramos, 'porcionBaseGramos', 1);
    }

    if (datosComida.kcalPorBase !== undefined) {
        validarNumeroNoNegativo(datosComida.kcalPorBase, 'kcalPorBase', 0);
    }

    if (datosComida.proteinaPorBase !== undefined) {
        validarNumeroNoNegativo(datosComida.proteinaPorBase, 'proteinaPorBase', 0);
    }

    if (datosComida.carbosPorBase !== undefined) {
        validarNumeroNoNegativo(datosComida.carbosPorBase, 'carbosPorBase', 0);
    }

    if (datosComida.grasasPorBase !== undefined) {
        validarNumeroNoNegativo(datosComida.grasasPorBase, 'grasasPorBase', 0);
    }

    if (datosComida.esCrudo !== undefined && typeof datosComida.esCrudo !== 'boolean') {
        throw new Error('El campo esCrudo debe ser booleano (true o false)');
    }
};

const obtenerComidas = async (filtros = {}) => {
    const consulta = {};

    if (filtros.perfilCodigo) {
        const perfil = normalizarPerfilCodigo(filtros.perfilCodigo);
        consulta.perfilCodigo = perfil === 'compartido'
            ? 'compartido'
            : { $in: [perfil, 'compartido'] };
    }

    if (filtros.categoria) {
        consulta.categoria = String(filtros.categoria).trim().toLowerCase();
    }

    if (filtros.estado) {
        consulta.estado = String(filtros.estado).trim().toLowerCase();
    }

    if (filtros.buscar) {
        consulta.nombre = { $regex: String(filtros.buscar).trim(), $options: 'i' };
    }

    const comidas = await Alimento.find(consulta).sort({ nombre: 1 });
    return comidas;
};

const obtenerComidaPorCodigo = async (alimentoCodigo) => {
    if (!alimentoCodigo) {
        throw new Error('El código del alimento es obligatorio');
    }

    const codigoNormalizado = normalizarAlimentoCodigo(alimentoCodigo);
    const comida = await Alimento.findOne({ alimentoCodigo: codigoNormalizado });
    return comida;
};

const crearComida = async (datosComida) => {
    validarDatosComida(datosComida, false);

    const codigoNormalizado = normalizarAlimentoCodigo(datosComida.alimentoCodigo);
    const existeComida = await Alimento.findOne({ alimentoCodigo: codigoNormalizado });

    if (existeComida) {
        throw new Error(`Ya existe un alimento con el código ${codigoNormalizado}`);
    }

    const perfilPreparado = await validarPerfilSiAplica(datosComida.perfilCodigo);

    const datosPreparados = {
        ...datosComida,
        alimentoCodigo: codigoNormalizado,
        perfilCodigo: perfilPreparado,
        nombre: String(datosComida.nombre).trim(),
        categoria: datosComida.categoria
            ? String(datosComida.categoria).trim().toLowerCase()
            : 'mixto',
        porcionBaseGramos: datosComida.porcionBaseGramos !== undefined
            ? Number(datosComida.porcionBaseGramos)
            : 100,
        kcalPorBase: Number(datosComida.kcalPorBase),
        proteinaPorBase: Number(datosComida.proteinaPorBase),
        carbosPorBase: Number(datosComida.carbosPorBase),
        grasasPorBase: Number(datosComida.grasasPorBase),
        esCrudo: datosComida.esCrudo !== undefined ? datosComida.esCrudo : false,
        estado: datosComida.estado
            ? String(datosComida.estado).trim().toLowerCase()
            : 'activo'
    };

    const nuevaComida = await Alimento.create(datosPreparados);
    return nuevaComida;
};

const actualizarComidaPorCodigo = async (alimentoCodigo, datosComida) => {
    if (!alimentoCodigo) {
        throw new Error('El código del alimento es obligatorio');
    }

    validarDatosComida(datosComida, true);

    const codigoNormalizado = normalizarAlimentoCodigo(alimentoCodigo);
    const datosActualizados = { ...datosComida };

    delete datosActualizados.alimentoCodigo;

    if (datosActualizados.nombre !== undefined) {
        datosActualizados.nombre = String(datosActualizados.nombre).trim();
    }

    if (datosActualizados.perfilCodigo !== undefined) {
        datosActualizados.perfilCodigo = await validarPerfilSiAplica(datosActualizados.perfilCodigo);
    }

    if (datosActualizados.categoria !== undefined) {
        datosActualizados.categoria = String(datosActualizados.categoria).trim().toLowerCase();
    }

    if (datosActualizados.estado !== undefined) {
        datosActualizados.estado = String(datosActualizados.estado).trim().toLowerCase();
    }

    const comidaActualizada = await Alimento.findOneAndUpdate(
        { alimentoCodigo: codigoNormalizado },
        datosActualizados,
        { new: true, runValidators: true }
    );

    return comidaActualizada;
};

const eliminarComidaPorCodigo = async (alimentoCodigo) => {
    if (!alimentoCodigo) {
        throw new Error('El código del alimento es obligatorio');
    }

    const codigoNormalizado = normalizarAlimentoCodigo(alimentoCodigo);
    const comidaEliminada = await Alimento.findOneAndDelete({ alimentoCodigo: codigoNormalizado });
    return comidaEliminada;
};

module.exports = {
    obtenerComidas,
    obtenerComidaPorCodigo,
    crearComida,
    actualizarComidaPorCodigo,
    eliminarComidaPorCodigo
};