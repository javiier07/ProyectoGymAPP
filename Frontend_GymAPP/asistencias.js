let editandoAsistencia = false;
let claveAsistenciaEdit = null; // { perfilCodigo, fecha }

let asistenciasVistaCache = [];
let fechaCalendarioAsistencias = new Date();
let diaSeleccionadoAsistencia = normalizarFechaISO(new Date());

function obtenerEnfoquesSeleccionados() {
    return Array.from(
        document.querySelectorAll('#contenedorEnfoqueCheckboxes input[name="enfoque"]:checked')
    ).map(chk => chk.value.trim().toUpperCase());
}

function establecerEnfoquesSeleccionados(valorEnfoque) {
    const checkboxes = document.querySelectorAll('#contenedorEnfoqueCheckboxes input[name="enfoque"]');
    const lista = Array.isArray(valorEnfoque)
        ? valorEnfoque.map(v => String(v).trim().toUpperCase())
        : String(valorEnfoque || '')
            .split(',')
            .map(v => v.trim().toUpperCase())
            .filter(Boolean);

    checkboxes.forEach(chk => {
        chk.checked = lista.includes(chk.value.toUpperCase());
    });
}

function obtenerEstadoVisualAsistencia(reg) {
    const intensidad = String(reg.intensidad || '').toLowerCase();
    const enfoque = String(reg.enfoque || '').toUpperCase();
    const notas = String(reg.notas || '').toLowerCase();

    if (reg.asistio === true) {
        return {
            tipo: 'asistio',
            claseCss: 'dia-verde',
            textoTabla: 'Asistió',
            badge: `Asistió (${enfoque && enfoque !== 'GENERAL' ? enfoque : reg.intensidad || 'Entreno'})`
        };
    }

    if (intensidad === 'descanso' || notas.includes('descanso') || notas.includes('excus')) {
        return {
            tipo: 'descanso',
            claseCss: 'dia-azul',
            textoTabla: 'Descanso',
            badge: 'Día de descanso'
        };
    }

    return {
        tipo: 'no_asistio',
        claseCss: 'dia-rojo',
        textoTabla: 'No entrenó',
        badge: 'No entrenó'
    };
}

async function iniciarVistaAsistencias() {
    const sesion = validarSesion();
    if (!sesion) return;

    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl) {
        nombreEl.textContent = sesion.nombre || sesion.apodo || sesion.perfilCodigo;
    }

    const hoy = normalizarFechaISO(new Date());
    diaSeleccionadoAsistencia = hoy;
    fechaCalendarioAsistencias = new Date();

    renderizarCalendarioVistaAsistencias(asistenciasVistaCache);
    seleccionarDiaAsistencia(hoy);
    await obtenerAsistencias();
    seleccionarDiaAsistencia(hoy);
}

async function obtenerAsistencias() {
    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const contenedor = document.getElementById('tablaAsistenciasBody');

    try {
        const res = await fetch(`${API_BASE}/asistencias?perfilCodigo=${encodeURIComponent(perfilCodigo)}`);
        const data = await res.json();
        const asistencias = data.data || [];

        asistenciasVistaCache = asistencias;
        renderizarCalendarioVistaAsistencias(asistencias);

        if (!contenedor) return;
        contenedor.innerHTML = '';

        if (asistencias.length === 0) {
            contenedor.innerHTML = '<tr><td colspan="7" class="estado-texto">No hay asistencias registradas.</td></tr>';
            return;
        }

        for (const item of asistencias) {
            const fecha = normalizarFechaISO(item.fecha);
            const estadoInfo = obtenerEstadoVisualAsistencia(item);

            const fila = `
                <tr>
                    <td>${fecha}</td>
                    <td>${estadoInfo.textoTabla}</td>
                    <td>${item.intensidad || '-'}</td>
                    <td>${item.enfoque || 'GENERAL'}</td>
                    <td>${item.duracionMin ?? 0} min</td>
                    <td>${item.notas || ''}</td>
                    <td>
                        <button type="button" onclick="editarAsistencia('${item.perfilCodigo}', '${fecha}')">Editar</button>
                        <button type="button" class="btn-borrar" onclick="eliminarAsistencia('${item.perfilCodigo}', '${fecha}')">Eliminar</button>
                    </td>
                </tr>
            `;
            contenedor.innerHTML += fila;
        }
    } catch (error) {
        console.error(error);
    }
}

function alCambiarTipoEstado() {
    const tipo = document.getElementById('asistTipoEstado')?.value;
    const selIntensidad = document.getElementById('asistIntensidad');
    const inpDuracion = document.getElementById('asistDuracion');

    if (tipo === 'asistio') {
        if (selIntensidad && selIntensidad.value === 'descanso') selIntensidad.value = 'media';
        if (inpDuracion && Number(inpDuracion.value) === 0) inpDuracion.value = 60;
        if (obtenerEnfoquesSeleccionados().length === 0) {
            establecerEnfoquesSeleccionados(['PECHO']);
        }
    } else if (tipo === 'no_asistio') {
        if (selIntensidad && selIntensidad.value === 'descanso') selIntensidad.value = 'baja';
        if (inpDuracion) inpDuracion.value = 0;
        establecerEnfoquesSeleccionados([]);
    } else if (tipo === 'descanso') {
        if (selIntensidad) selIntensidad.value = 'descanso';
        if (inpDuracion) inpDuracion.value = 0;
        establecerEnfoquesSeleccionados([]);
    }
}

function construirPayloadDesdeFormulario(perfilCodigo, fecha) {
    const tipoEstado = document.getElementById('asistTipoEstado')?.value || 'asistio';
    let intensidad = document.getElementById('asistIntensidad')?.value.trim().toLowerCase() || 'media';
    const seleccionados = obtenerEnfoquesSeleccionados();
    let enfoque = seleccionados.length > 0 ? seleccionados.join(', ') : 'GENERAL';
    let duracionMin = Number(document.getElementById('asistDuracion')?.value || 0);
    let notas = document.getElementById('asistNotas')?.value.trim() || '';

    let asistio = true;

    if (tipoEstado === 'no_asistio') {
        asistio = false;
        if (intensidad === 'descanso') intensidad = 'baja';
        if (seleccionados.length === 0) enfoque = 'GENERAL';
        duracionMin = 0;
        if (!notas) notas = 'No asistió al entrenamiento';
    } else if (tipoEstado === 'descanso') {
        asistio = false;
        intensidad = 'descanso';
        if (seleccionados.length === 0) enfoque = 'DESCANSO';
        duracionMin = 0;
        if (!notas) notas = 'Día de descanso';
    } else {
        asistio = true;
        if (intensidad === 'descanso') intensidad = 'media';
        if (seleccionados.length === 0) enfoque = 'GENERAL';
    }

    return {
        perfilCodigo,
        fecha,
        asistio,
        intensidad,
        enfoque,
        duracionMin,
        notas
    };
}

async function guardarAsistencia(event) {
    if (event) event.preventDefault();

    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const fecha = normalizarFechaISO(document.getElementById('asistFecha')?.value || diaSeleccionadoAsistencia);

    if (!fecha) {
        alert('La fecha es obligatoria');
        return;
    }

    const body = construirPayloadDesdeFormulario(perfilCodigo, fecha);
    const existeEnCache = asistenciasVistaCache.some(a => normalizarFechaISO(a.fecha) === fecha);
    const usarPut = (editandoAsistencia && claveAsistenciaEdit) || existeEnCache;

    const clavePerfil = editandoAsistencia && claveAsistenciaEdit ? claveAsistenciaEdit.perfilCodigo : perfilCodigo;
    const claveFecha = editandoAsistencia && claveAsistenciaEdit ? claveAsistenciaEdit.fecha : fecha;

    const url = usarPut
        ? `${API_BASE}/asistencias/${encodeURIComponent(clavePerfil)}/${encodeURIComponent(claveFecha)}`
        : `${API_BASE}/asistencias`;

    try {
        const res = await fetch(url, {
            method: usarPut ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await res.json();

        if (data.success === true) {
            diaSeleccionadoAsistencia = fecha;
            await obtenerAsistencias();
            seleccionarDiaAsistencia(fecha);
        } else {
            alert(data.error || data.message || 'No se pudo guardar la asistencia');
        }
    } catch (error) {
        console.error(error);
    }
}

async function editarAsistencia(perfilCodigo, fecha) {
    const fechaNorm = normalizarFechaISO(fecha);
    fechaCalendarioAsistencias = new Date(`${fechaNorm}T12:00:00`);
    seleccionarDiaAsistencia(fechaNorm);
    document.getElementById('panelEditorAsistencia')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function eliminarAsistencia(perfilCodigo, fecha) {
    try {
        const res = await fetch(`${API_BASE}/asistencias/${encodeURIComponent(perfilCodigo)}/${encodeURIComponent(fecha)}`, {
            method: 'DELETE'
        });
        const data = await res.json();

        if (data.success === true) {
            await obtenerAsistencias();
            seleccionarDiaAsistencia(fecha);
        } else {
            alert(data.message || 'No se pudo eliminar la asistencia');
        }
    } catch (error) {
        console.error(error);
    }
}

async function eliminarDiaActual() {
    const perfilCodigo = obtenerPerfilActivoCodigo();
    const fecha = normalizarFechaISO(document.getElementById('asistFecha')?.value || diaSeleccionadoAsistencia);
    if (!perfilCodigo || !fecha) return;
    await eliminarAsistencia(perfilCodigo, fecha);
}

function resetFormAsistencia() {
    editandoAsistencia = false;
    claveAsistenciaEdit = null;
    seleccionarDiaAsistencia(diaSeleccionadoAsistencia || normalizarFechaISO(new Date()));
}

// ==================== CALENDARIO INTERACTIVO ====================

function cambiarMesAsistencias(delta) {
    fechaCalendarioAsistencias = new Date(
        fechaCalendarioAsistencias.getFullYear(),
        fechaCalendarioAsistencias.getMonth() + delta,
        1
    );
    renderizarCalendarioVistaAsistencias(asistenciasVistaCache);
}

function renderizarCalendarioVistaAsistencias(asistencias = []) {
    const grid = document.getElementById('gridCalendarioVistaAsistencias');
    const tituloMes = document.getElementById('tituloMesAsistencias');
    if (!grid) return;

    const anio = fechaCalendarioAsistencias.getFullYear();
    const mes = fechaCalendarioAsistencias.getMonth();

    const nombresMeses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    if (tituloMes) tituloMes.textContent = `${nombresMeses[mes]} ${anio}`;

    const mapa = {};
    for (const a of asistencias) {
        mapa[normalizarFechaISO(a.fecha)] = a;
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
        const reg = mapa[fechaKey];

        let claseEstado = '';
        let tituloHover = `${fechaKey}: Clic para registrar`;

        if (reg) {
            const info = obtenerEstadoVisualAsistencia(reg);
            claseEstado = info.claseCss;
            tituloHover = `${fechaKey}: ${info.badge}`;
        }

        const seleccionada = fechaKey === diaSeleccionadoAsistencia ? 'dia-seleccionado' : '';

        grid.innerHTML += `
            <div
                class="dia-celda dia-clickable ${claseEstado} ${seleccionada}"
                title="${tituloHover}"
                onclick="seleccionarDiaAsistencia('${fechaKey}')"
            >
                ${dia}
            </div>
        `;
    }
}

function seleccionarDiaAsistencia(fechaKey) {
    diaSeleccionadoAsistencia = normalizarFechaISO(fechaKey);

    const labelDia = document.getElementById('diaSeleccionadoTexto');
    const inputFecha = document.getElementById('asistFecha');
    const tituloEditor = document.getElementById('tituloEditorAsistencia');
    const badge = document.getElementById('badgeEstadoDia');
    const btnGuardar = document.getElementById('btnGuardarAsistencia');
    const btnEliminar = document.getElementById('btnEliminarDiaForm');

    const selEstado = document.getElementById('asistTipoEstado');
    const selIntensidad = document.getElementById('asistIntensidad');
    const inpDuracion = document.getElementById('asistDuracion');
    const inpNotas = document.getElementById('asistNotas');

    if (labelDia) labelDia.textContent = diaSeleccionadoAsistencia;
    if (inputFecha) inputFecha.value = diaSeleccionadoAsistencia;

    const existente = asistenciasVistaCache.find(
        a => normalizarFechaISO(a.fecha) === diaSeleccionadoAsistencia
    );

    if (existente) {
        const info = obtenerEstadoVisualAsistencia(existente);
        editandoAsistencia = true;
        claveAsistenciaEdit = {
            perfilCodigo: existente.perfilCodigo,
            fecha: diaSeleccionadoAsistencia
        };

        if (tituloEditor) tituloEditor.textContent = 'Editar asistencia';
        if (badge) badge.textContent = info.badge;
        if (btnGuardar) btnGuardar.textContent = 'Actualizar asistencia';
        if (btnEliminar) btnEliminar.classList.remove('oculto');

        if (selEstado) selEstado.value = info.tipo;
        if (selIntensidad) selIntensidad.value = existente.intensidad || 'media';
        establecerEnfoquesSeleccionados(existente.enfoque);
        if (inpDuracion) inpDuracion.value = existente.duracionMin ?? 60;
        if (inpNotas) inpNotas.value = existente.notas || '';
    } else {
        editandoAsistencia = false;
        claveAsistenciaEdit = null;

        if (tituloEditor) tituloEditor.textContent = 'Registrar asistencia';
        if (badge) badge.textContent = 'Sin registro';
        if (btnGuardar) btnGuardar.textContent = 'Guardar asistencia';
        if (btnEliminar) btnEliminar.classList.add('oculto');

        if (selEstado) selEstado.value = 'asistio';
        if (selIntensidad) selIntensidad.value = 'media';
        establecerEnfoquesSeleccionados(['']);
        if (inpDuracion) inpDuracion.value = 60;
        if (inpNotas) inpNotas.value = '';
    }

    renderizarCalendarioVistaAsistencias(asistenciasVistaCache);
    document.getElementById('panelEditorAsistencia')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function alCambiarFechaFormulario() {
    const inputFecha = document.getElementById('asistFecha');
    if (!inputFecha?.value) return;
    const fechaNorm = normalizarFechaISO(inputFecha.value);
    fechaCalendarioAsistencias = new Date(`${fechaNorm}T12:00:00`);
    seleccionarDiaAsistencia(fechaNorm);
}

async function marcarRapidoDia(tipoEstado) {
    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const fecha = normalizarFechaISO(
        document.getElementById('asistFecha')?.value || diaSeleccionadoAsistencia || new Date()
    );

    const selEstado = document.getElementById('asistTipoEstado');
    if (selEstado) selEstado.value = tipoEstado;
    alCambiarTipoEstado();

    const payload = construirPayloadDesdeFormulario(perfilCodigo, fecha);
    const existeRegistro = asistenciasVistaCache.some(
        a => normalizarFechaISO(a.fecha) === fecha
    );

    const url = existeRegistro
        ? `${API_BASE}/asistencias/${encodeURIComponent(perfilCodigo)}/${encodeURIComponent(fecha)}`
        : `${API_BASE}/asistencias`;

    try {
        const res = await fetch(url, {
            method: existeRegistro ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.success === true) {
            diaSeleccionadoAsistencia = fecha;
            await obtenerAsistencias();
            seleccionarDiaAsistencia(fecha);
        } else {
            alert(data.error || data.message || 'No se pudo actualizar el día');
        }
    } catch (error) {
        console.error(error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const sesion = typeof obtenerSesion === 'function' ? obtenerSesion() : null;
    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl && sesion) {
        nombreEl.textContent = sesion.nombre || sesion.apodo || sesion.perfilCodigo || '-';
    }

    if (typeof iniciarVistaAsistencias === 'function') {
        iniciarVistaAsistencias();
    }
});