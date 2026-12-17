const RegistroComida = require('../models/RegistrosComida');
const Usuario = require('../models/Usuarios');
const Alimento = require('../models/Comidas');

const TIEMPOS_COMIDA_VALIDOS = ['desayuno', 'almuerzo', 'cena', 'snack'];

const normalizarPerfilCodigo = (codigo) => String(codigo || '').trim().toLowerCase();

const normalizarAlimentoCodigo = (codigo) => String(codigo || '').trim().toUpperCase();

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

const validarNumeroNoNegativo = (valor, nombreCampo, minimo = 0) => {
    const numero = Number(valor);
    if (Number.isNaN(numero) || numero < minimo) {
        throw new Error(`El campo ${nombreCampo} debe ser un número mayor o igual a ${minimo}`);
    }
    return numero;
};

const redondearDosDecimales = (valor) => Math.round((Number(valor) + Number.EPSILON) * 100) / 100;

const prepararYValidarItems = async (items = []) => {
    if (!Array.isArray(items)) {
        throw new Error('El campo items debe ser un arreglo');
    }

    const itemsPreparados = [];

    for (const item of items) {
        if (!item || typeof item !== 'object') {
            throw new Error('Cada elemento de items debe ser un objeto válido');
        }

        const codigoAlimento = item.alimentoCodigo
            ? normalizarAlimentoCodigo(item.alimentoCodigo)
            : '';

        let nombreItem = item.nombre ? String(item.nombre).trim() : '';
        let gramosItem = item.gramos !== undefined ? validarNumeroNoNegativo(item.gramos, 'gramos', 1) : null;
        let kcalItem = item.kcal !== undefined ? validarNumeroNoNegativo(item.kcal, 'kcal', 0) : null;
        let proteinaItem = item.proteina !== undefined ? validarNumeroNoNegativo(item.proteina, 'proteina', 0) : null;
        let carbosItem = item.carbos !== undefined ? validarNumeroNoNegativo(item.carbos, 'carbos', 0) : null;
        let grasasItem = item.grasas !== undefined ? validarNumeroNoNegativo(item.grasas, 'grasas', 0) : null;

        // Si se envía alimentoCodigo y no se envían macros explícitos, se calculan desde Comidas
        if (codigoAlimento) {
            const alimentoCatalogo = await Alimento.findOne({ alimentoCodigo: codigoAlimento });
            if (alimentoCatalogo) {
                if (!nombreItem) {
                    nombreItem = alimentoCatalogo.nombre;
                }
                if (gramosItem === null) {
                    gramosItem = Number(alimentoCatalogo.porcionBaseGramos);
                }

                const factor = gramosItem / Number(alimentoCatalogo.porcionBaseGramos);

                if (kcalItem === null) {
                    kcalItem = redondearDosDecimales(Number(alimentoCatalogo.kcalPorBase) * factor);
                }
                if (proteinaItem === null) {
                    proteinaItem = redondearDosDecimales(Number(alimentoCatalogo.proteinaPorBase) * factor);
                }
                if (carbosItem === null) {
                    carbosItem = redondearDosDecimales(Number(alimentoCatalogo.carbosPorBase) * factor);
                }
                if (grasasItem === null) {
                    grasasItem = redondearDosDecimales(Number(alimentoCatalogo.grasasPorBase) * factor);
                }
            }
        }

        if (!nombreItem || gramosItem === null || kcalItem === null || proteinaItem === null || carbosItem === null || grasasItem === null) {
            throw new Error('Cada item requiere nombre, gramos, kcal, proteina, carbos y grasas (o un alimentoCodigo válido en catálogo)');
        }

        itemsPreparados.push({
            alimentoCodigo: codigoAlimento,
            nombre: nombreItem,
            gramos: gramosItem,
            kcal: kcalItem,
            proteina: proteinaItem,
            carbos: carbosItem,
            grasas: grasasItem
        });
    }

    return itemsPreparados;
};

const calcularTotales = (items = []) => {
    const acumulador = items.reduce(
        (acc, item) => {
            acc.kcal += Number(item.kcal) || 0;
            acc.proteina += Number(item.proteina) || 0;
            acc.carbos += Number(item.carbos) || 0;
            acc.grasas += Number(item.grasas) || 0;
            return acc;
        },
        { kcal: 0, proteina: 0, carbos: 0, grasas: 0 }
    );

    return {
        kcal: redondearDosDecimales(acumulador.kcal),
        proteina: redondearDosDecimales(acumulador.proteina),
        carbos: redondearDosDecimales(acumulador.carbos),
        grasas: redondearDosDecimales(acumulador.grasas)
    };
};

const validarDatosRegistro = (datosRegistro, esActualizacion = false) => {
    if (!esActualizacion) {
        if (!datosRegistro.perfilCodigo || !datosRegistro.fecha || !datosRegistro.tiempoComida) {
            throw new Error('todos los campos son obligatorios');
        }
    }

    if (datosRegistro.fecha !== undefined) {
        normalizarFecha(datosRegistro.fecha);
    }

    if (datosRegistro.tiempoComida !== undefined) {
        const tiempoTexto = String(datosRegistro.tiempoComida).trim().toLowerCase();
        if (!TIEMPOS_COMIDA_VALIDOS.includes(tiempoTexto)) {
            throw new Error(`El tiempo de comida debe ser uno de: ${TIEMPOS_COMIDA_VALIDOS.join(', ')}`);
        }
    }
};

const obtenerRegistrosComida = async (filtros = {}) => {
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

    if (filtros.tiempoComida) {
        consulta.tiempoComida = String(filtros.tiempoComida).trim().toLowerCase();
    }

    const registros = await RegistroComida.find(consulta).sort({ fecha: -1, createdAt: -1 });
    return registros;
};

const obtenerRegistroComida = async ({ perfilCodigo, fecha, tiempoComida }) => {
    if (!perfilCodigo || !fecha) {
        throw new Error('El código de perfil y la fecha son obligatorios');
    }

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);

    if (tiempoComida) {
        const tiempoNormalizado = String(tiempoComida).trim().toLowerCase();
        return RegistroComida.findOne({
            perfilCodigo: codigoNormalizado,
            fecha: fechaNormalizada,
            tiempoComida: tiempoNormalizado
        });
    }

    return RegistroComida.find({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada
    }).sort({ createdAt: 1 });
};

const crearRegistroComida = async (datosRegistro) => {
    validarDatosRegistro(datosRegistro, false);

    const codigoNormalizado = await validarUsuarioExiste(datosRegistro.perfilCodigo);
    const fechaNormalizada = normalizarFecha(datosRegistro.fecha);
    const tiempoNormalizado = String(datosRegistro.tiempoComida).trim().toLowerCase();

    const itemsPreparados = await prepararYValidarItems(datosRegistro.items || []);
    const totalesCalculados = calcularTotales(itemsPreparados);

    const datosPreparados = {
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada,
        tiempoComida: tiempoNormalizado,
        items: itemsPreparados,
        totales: totalesCalculados,
        notas: datosRegistro.notas ? String(datosRegistro.notas).trim() : ''
    };

    const nuevoRegistro = await RegistroComida.create(datosPreparados);
    return nuevoRegistro;
};

const actualizarRegistroComida = async ({ perfilCodigo, fecha, tiempoComida }, datosRegistro) => {
    if (!perfilCodigo || !fecha || !tiempoComida) {
        throw new Error('El código de perfil, la fecha y el tiempo de comida son obligatorios');
    }

    validarDatosRegistro(datosRegistro, true);

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);
    const tiempoNormalizado = String(tiempoComida).trim().toLowerCase();

    const registroActual = await RegistroComida.findOne({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada,
        tiempoComida: tiempoNormalizado
    });

    if (!registroActual) {
        return null;
    }

    const datosActualizados = {};

    if (datosRegistro.notas !== undefined) {
        datosActualizados.notas = String(datosRegistro.notas).trim();
    }

    if (datosRegistro.items !== undefined) {
        const itemsPreparados = await prepararYValidarItems(datosRegistro.items);
        datosActualizados.items = itemsPreparados;
        datosActualizados.totales = calcularTotales(itemsPreparados);
    }

    if (datosRegistro.nuevoTiempoComida !== undefined) {
        const nuevoTiempo = String(datosRegistro.nuevoTiempoComida).trim().toLowerCase();
        if (!TIEMPOS_COMIDA_VALIDOS.includes(nuevoTiempo)) {
            throw new Error(`El tiempo de comida debe ser uno de: ${TIEMPOS_COMIDA_VALIDOS.join(', ')}`);
        }
        datosActualizados.tiempoComida = nuevoTiempo;
    }

    const registroActualizado = await RegistroComida.findOneAndUpdate(
        {
            perfilCodigo: codigoNormalizado,
            fecha: fechaNormalizada,
            tiempoComida: tiempoNormalizado
        },
        datosActualizados,
        { new: true, runValidators: true }
    );

    return registroActualizado;
};

const eliminarRegistroComida = async ({ perfilCodigo, fecha, tiempoComida }) => {
    if (!perfilCodigo || !fecha || !tiempoComida) {
        throw new Error('El código de perfil, la fecha y el tiempo de comida son obligatorios');
    }

    const codigoNormalizado = normalizarPerfilCodigo(perfilCodigo);
    const fechaNormalizada = normalizarFecha(fecha);
    const tiempoNormalizado = String(tiempoComida).trim().toLowerCase();

    const registroEliminado = await RegistroComida.findOneAndDelete({
        perfilCodigo: codigoNormalizado,
        fecha: fechaNormalizada,
        tiempoComida: tiempoNormalizado
    });

    return registroEliminado;
};

module.exports = {
    obtenerRegistrosComida,
    obtenerRegistroComida,
    crearRegistroComida,
    actualizarRegistroComida,
    eliminarRegistroComida
};