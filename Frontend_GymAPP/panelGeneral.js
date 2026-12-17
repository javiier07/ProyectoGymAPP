let asistenciasCacheCalendario = [];
let fechaCalendarioActual = new Date();

function actualizarBarraProgreso(idTexto, idBarra, consumido, meta, unidad = '') {
    const elTexto = document.getElementById(idTexto);
    const elBarra = document.getElementById(idBarra);

    const valConsumido = Math.round(Number(consumido) || 0);
    const valMeta = Math.round(Number(meta) || 0);
    const porcentaje = valMeta > 0 ? Math.round((valConsumido / valMeta) * 100) : 0;

    if (elTexto) {
        elTexto.textContent = `${valConsumido} / ${valMeta}${unidad} (${porcentaje}%)`;
    }
    if (elBarra) {
        elBarra.style.width = `${Math.min(porcentaje, 100)}%`;
    }
}

function cambiarMesCalendario(delta) {
    fechaCalendarioActual = new Date(
        fechaCalendarioActual.getFullYear(),
        fechaCalendarioActual.getMonth() + delta,
        1
    );
    renderizarCalendarioAsistencias(asistenciasCacheCalendario);
}

function clasificarAsistencia(reg) {
    const intensidad = String(reg.intensidad || '').toLowerCase();
    const enfoque = String(reg.enfoque || '').toUpperCase();
    const notas = String(reg.notas || '').toLowerCase();

    if (reg.asistio === true) {
        return {
            estadoKey: 'asistio',
            claseCss: 'dia-verde',
            etiqueta: `Asistió (${enfoque || reg.intensidad || 'Entreno'})`
        };
    }

    const esFalta =
        intensidad === 'falta' ||
        intensidad === 'no_asistio' ||
        enfoque === 'FALTA' ||
        enfoque === 'NO_ASISTIO' ||
        notas.includes('no asist') ||
        notas.includes('falta');

    if (esFalta) {
        return {
            estadoKey: 'no_asistio',
            claseCss: 'dia-rojo',
            etiqueta: 'No asistió'
        };
    }

    if (intensidad === 'descanso' || enfoque === 'DESCANSO' || notas.includes('descanso') || notas.includes('excus')) {
        return {
            estadoKey: 'descanso',
            claseCss: 'dia-azul',
            etiqueta: 'Día de descanso'
        };
    }

    return {
        estadoKey: 'no_asistio',
        claseCss: 'dia-rojo',
        etiqueta: 'No asistió'
    };
}

function renderizarCalendarioAsistencias(asistencias = []) {
    const grid = document.getElementById('gridCalendarioAsistencias');
    const tituloMes = document.getElementById('tituloMesCalendario');
    if (!grid) return;

    const anio = fechaCalendarioActual.getFullYear();
    const mes = fechaCalendarioActual.getMonth();

    const nombresMeses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    if (tituloMes) {
        tituloMes.textContent = `${nombresMeses[mes]} ${anio}`;
    }

    const mapaAsistencias = {};
    for (const a of asistencias) {
        mapaAsistencias[normalizarFechaISO(a.fecha)] = a;
    }

    const primerDia = new Date(anio, mes, 1).getDay();
    const offsetLunes = primerDia === 0 ? 6 : primerDia - 1;
    const diasEnMes = new Date(anio, mes + 1, 0).getDate();

    grid.innerHTML = '';

    for (let i = 0; i < offsetLunes; i++) {
        grid.innerHTML += '<div class="dia-celda dia-vacio"></div>';
    }

    for (let dia = 1; dia <= diasEnMes; dia++) {
        const mesTxt = String(mes + 1).padStart(2, '0');
        const diaTxt = String(dia).padStart(2, '0');
        const fechaKey = `${anio}-${mesTxt}-${diaTxt}`;
        const reg = mapaAsistencias[fechaKey];

        let claseEstado = '';
        let tituloHover = `${fechaKey}: Sin registro`;

        if (reg) {
            const info = clasificarAsistencia(reg);
            claseEstado = info.claseCss;
            tituloHover = `${fechaKey}: ${info.etiqueta}`;
        }

        grid.innerHTML += `<div class="dia-celda ${claseEstado}" title="${tituloHover}">${dia}</div>`;
    }
}

async function cargarPanelGeneral(fechaObjetivo = null) {
    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const hoy = normalizarFechaISO(new Date());
    const fechaConsulta = normalizarFechaISO(fechaObjetivo || hoy);

    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl) nombreEl.textContent = sesion.nombre || perfilCodigo;

    const fechaLabel = document.getElementById('fechaHoyLabel');
    if (fechaLabel) fechaLabel.textContent = fechaConsulta;

    try {
        const [resAsist, resComidas] = await Promise.all([
            fetch(`${API_BASE}/asistencias?perfilCodigo=${encodeURIComponent(perfilCodigo)}`),
            fetch(`${API_BASE}/registros-comida?perfilCodigo=${encodeURIComponent(perfilCodigo)}&fecha=${encodeURIComponent(fechaConsulta)}`)
        ]);

        const dataAsist = await resAsist.json();
        const dataComidas = await resComidas.json();

        const asistencias = dataAsist.data || [];
        const registrosDia = dataComidas.data || [];

        asistenciasCacheCalendario = asistencias;
        renderizarCalendarioAsistencias(asistencias);

        const totalEntrenos = asistencias.filter(a => a.asistio === true).length;
        const elEntrenos = document.getElementById('kpiTotalEntrenos');
        if (elEntrenos) elEntrenos.textContent = totalEntrenos;

        const totalesDia = registrosDia.reduce(
            (acc, reg) => {
                acc.kcal += Number(reg.totales?.kcal) || 0;
                acc.proteina += Number(reg.totales?.proteina) || 0;
                acc.carbos += Number(reg.totales?.carbos) || 0;
                acc.grasas += Number(reg.totales?.grasas) || 0;
                return acc;
            },
            { kcal: 0, proteina: 0, carbos: 0, grasas: 0 }
        );

        actualizarBarraProgreso('kpiKcalHoy', 'barraKcal', totalesDia.kcal, sesion.objetivoKcal ?? 0, ' kcal');
        actualizarBarraProgreso('kpiProteinaHoy', 'barraProteina', totalesDia.proteina, sesion.metaProteinaG ?? 0, 'g');
        actualizarBarraProgreso('kpiCarbosHoy', 'barraCarbos', totalesDia.carbos, sesion.metaCarbosG ?? 0, 'g');
        actualizarBarraProgreso('kpiGrasasHoy', 'barraGrasas', totalesDia.grasas, sesion.metaGrasasG ?? 0, 'g');
    } catch (error) {
        console.error(error);
    }
}

function renderizarDatosPerfilPanel(sesion, asistencias = []) {
    const nombreEl = document.getElementById('perfil-nombre-dato');
    const pesoEl = document.getElementById('perfil-peso-dato');
    const diasEntrenoEl = document.getElementById('perfil-dias-entreno-dato');
    const diasDescansoEl = document.getElementById('perfil-dias-descanso-dato');

    const nombre = sesion?.nombre || sesion?.apodo || sesion?.perfilCodigo || '-';
    const peso = sesion?.pesoKg ? `${sesion.pesoKg} kg` : '-';

    const lista = Array.isArray(asistencias) ? asistencias : [];
    const entrenosRegistrados = lista.filter(a => a.asistio === true).length;
    const diasNoEntrenoRegistrados = lista.filter(
        a => a.asistio === false || a.descanso === true || a.estado === 'descanso' || a.estado === 'no_asistio'
    ).length;

    const diasEntreno = entrenosRegistrados > 0
        ? `${entrenosRegistrados} d`
        : (sesion?.metaDiasSemana ? `${sesion.metaDiasSemana} d/sem` : '-');

    const diasNoEntreno = `${diasNoEntrenoRegistrados} d`;

    const resumenNombreEl = document.getElementById('resumen-perfil-nombre');
    if (resumenNombreEl) resumenNombreEl.textContent = nombre;

    if (nombreEl) nombreEl.textContent = nombre;
    if (pesoEl) pesoEl.textContent = peso;
    if (diasEntrenoEl) diasEntrenoEl.textContent = diasEntreno;
    if (diasDescansoEl) diasDescansoEl.textContent = diasNoEntreno;
}

async function cargarPanelGeneral(fechaObjetivo = null) {
    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const hoy = normalizarFechaISO(new Date());
    const fechaConsulta = normalizarFechaISO(fechaObjetivo || hoy);

    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl) nombreEl.textContent = sesion.nombre || perfilCodigo;

    const fechaLabel = document.getElementById('fechaHoyLabel');
    if (fechaLabel) fechaLabel.textContent = fechaConsulta;

    try {
        const [resAsist, resComidas] = await Promise.all([
            fetch(`${API_BASE}/asistencias?perfilCodigo=${encodeURIComponent(perfilCodigo)}`),
            fetch(`${API_BASE}/registros-comida?perfilCodigo=${encodeURIComponent(perfilCodigo)}&fecha=${encodeURIComponent(fechaConsulta)}`)
        ]);

        const dataAsist = await resAsist.json();
        const dataComidas = await resComidas.json();

        const asistencias = dataAsist.data || [];
        const registrosDia = dataComidas.data || [];

        asistenciasCacheCalendario = asistencias;
        renderizarCalendarioAsistencias(asistencias);

        const totalEntrenos = asistencias.filter(a => a.asistio === true).length;
        const elEntrenos = document.getElementById('kpiTotalEntrenos');
        if (elEntrenos) elEntrenos.textContent = totalEntrenos;

        renderizarDatosPerfilPanel(sesion, asistencias);

        const totalesDia = registrosDia.reduce(
            (acc, reg) => {
                acc.kcal += Number(reg.totales?.kcal) || 0;
                acc.proteina += Number(reg.totales?.proteina) || 0;
                acc.carbos += Number(reg.totales?.carbos) || 0;
                acc.grasas += Number(reg.totales?.grasas) || 0;
                return acc;
            },
            { kcal: 0, proteina: 0, carbos: 0, grasas: 0 }
        );

        actualizarBarraProgreso('kpiKcalHoy', 'barraKcal', totalesDia.kcal, sesion.objetivoKcal ?? 0, ' kcal');
        actualizarBarraProgreso('kpiProteinaHoy', 'barraProteina', totalesDia.proteina, sesion.metaProteinaG ?? 0, 'g');
        actualizarBarraProgreso('kpiCarbosHoy', 'barraCarbos', totalesDia.carbos, sesion.metaCarbosG ?? 0, 'g');
        actualizarBarraProgreso('kpiGrasasHoy', 'barraGrasas', totalesDia.grasas, sesion.metaGrasasG ?? 0, 'g');
    } catch (error) {
        console.error(error);
    }
}