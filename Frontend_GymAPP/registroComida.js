let catalogoComidasCache = [];
let registrosDiaCache = [];
let editandoRegistroComida = false;
let claveRegistroComidaEdit = null; // { perfilCodigo, fecha, tiempoComida }

let fechaCalendarioComidas = new Date();
let fechaSeleccionadaComida = normalizarFechaISO(new Date());
let fechasConComidaMes = new Set();

async function iniciarVistaRegistroComida() {
    const sesion = validarSesion();
    if (!sesion) return;

    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl) {
        nombreEl.textContent = sesion.nombre || sesion.apodo || sesion.perfilCodigo;
    }

    const hoy = normalizarFechaISO(new Date());
    fechaSeleccionadaComida = hoy;
    fechaCalendarioComidas = new Date(`${hoy}T12:00:00`);

    const inputFecha = document.getElementById('regComidaFecha');
    if (inputFecha && !inputFecha.value) {
        inputFecha.value = hoy;
    }

    renderizarCalendarioComidas();
    await cargarCatalogoEnSelect();
    await seleccionarFechaComida(hoy);
}

async function cargarCatalogoEnSelect() {
    const select = document.getElementById('regAlimentoSelect');
    if (!select) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();

    try {
        const res = await fetch(`${API_BASE}/comidas?perfilCodigo=${encodeURIComponent(perfilCodigo)}`);
        const data = await res.json();
        catalogoComidasCache = data.data || [];

        if (catalogoComidasCache.length === 0) {
            select.innerHTML = '<option value="">No hay alimentos creados aún</option>';
            actualizarPreviewMacros();
            return;
        }

        select.innerHTML = '<option value="">-- Selecciona un alimento --</option>';
        for (const alimento of catalogoComidasCache) {
            const base = alimento.porcionBaseGramos || 100;
            const kcal = alimento.kcalPorBase ?? 0;
            const prot = alimento.proteinaPorBase ?? 0;
            select.innerHTML += `
                <option value="${alimento.alimentoCodigo}">
                    ${alimento.nombre} (${alimento.alimentoCodigo}) — ${kcal} kcal / ${prot}g prot por ${base}g
                </option>
            `;
        }

        actualizarPreviewMacros();
    } catch (error) {
        console.error(error);
        select.innerHTML = '<option value="">Error al cargar alimentos</option>';
    }
}

function actualizarPreviewMacros() {
    const preview = document.getElementById('previewMacrosAlimento');
    const codigo = document.getElementById('regAlimentoSelect')?.value;
    const gramos = Number(document.getElementById('regGramos')?.value || 0);

    if (!preview) return;

    const alimento = catalogoComidasCache.find(c => c.alimentoCodigo === codigo);
    if (!alimento || gramos <= 0) {
        preview.textContent = 'Selecciona un alimento y gramos';
        return;
    }

    const base = Number(alimento.porcionBaseGramos) || 100;
    const factor = gramos / base;

    const kcal = ((Number(alimento.kcalPorBase) || 0) * factor).toFixed(0);
    const prot = ((Number(alimento.proteinaPorBase) || 0) * factor).toFixed(1);
    const carb = ((Number(alimento.carbosPorBase) || 0) * factor).toFixed(1);
    const gras = ((Number(alimento.grasasPorBase) || 0) * factor).toFixed(1);

    preview.textContent = `${kcal} kcal · ${prot}g P · ${carb}g C · ${gras}g G`;
}

function cambiarMesComidas(delta) {
    fechaCalendarioComidas = new Date(
        fechaCalendarioComidas.getFullYear(),
        fechaCalendarioComidas.getMonth() + delta,
        1
    );
    renderizarCalendarioComidas();
}

function renderizarCalendarioComidas() {
    const grid = document.getElementById('gridCalendarioComidas');
    const tituloMes = document.getElementById('tituloMesComidas');
    if (!grid) return;

    const anio = fechaCalendarioComidas.getFullYear();
    const mes = fechaCalendarioComidas.getMonth();

    const nombresMeses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    if (tituloMes) tituloMes.textContent = `${nombresMeses[mes]} ${anio}`;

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

        const tieneRegistro = fechasConComidaMes.has(fechaKey) ? 'dia-verde' : '';
        const seleccionada = fechaKey === fechaSeleccionadaComida ? 'dia-seleccionado' : '';

        grid.innerHTML += `
            <div
                class="dia-celda dia-clickable ${tieneRegistro} ${seleccionada}"
                onclick="seleccionarFechaComida('${fechaKey}')"
            >
                ${dia}
            </div>
        `;
    }
}

async function seleccionarFechaComida(fechaKey) {
    fechaSeleccionadaComida = normalizarFechaISO(fechaKey);
    fechaCalendarioComidas = new Date(`${fechaSeleccionadaComida}T12:00:00`);

    const hiddenFecha = document.getElementById('regComidaFecha');
    const lblElegida = document.getElementById('fechaElegidaTexto');
    const lblTabla = document.getElementById('fechaTablaComidas');

    if (hiddenFecha) hiddenFecha.value = fechaSeleccionadaComida;
    if (lblElegida) lblElegida.textContent = fechaSeleccionadaComida;
    if (lblTabla) lblTabla.textContent = fechaSeleccionadaComida;

    renderizarCalendarioComidas();
    await obtenerRegistrosComida();
}

async function obtenerRegistrosComida() {
    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const fecha = normalizarFechaISO(
        document.getElementById('regComidaFecha')?.value || fechaSeleccionadaComida || new Date()
    );
    const tbody = document.getElementById('tablaRegistroComidaBody');

    try {
        const res = await fetch(
            `${API_BASE}/registros-comida?perfilCodigo=${encodeURIComponent(perfilCodigo)}&fecha=${encodeURIComponent(fecha)}`
        );
        const data = await res.json();
        registrosDiaCache = data.data || [];

        if (registrosDiaCache.length > 0) {
            fechasConComidaMes.add(fecha);
        } else {
            fechasConComidaMes.delete(fecha);
        }
        renderizarCalendarioComidas();

        let totalKcal = 0;
        let totalProt = 0;
        let totalCarb = 0;
        let totalGras = 0;

        if (tbody) tbody.innerHTML = '';

        if (registrosDiaCache.length === 0) {
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="9" class="estado-texto">No hay comidas registradas en esta fecha.</td></tr>';
            }
        } else {
            for (const reg of registrosDiaCache) {
                const regPerfil = reg.perfilCodigo || perfilCodigo;
                const regFecha = normalizarFechaISO(reg.fecha || fecha);
                const regTiempo = reg.tiempoComida || 'desayuno';
                const items = Array.isArray(reg.items) && reg.items.length > 0 ? reg.items : [];

                if (reg.totales) {
                    totalKcal += Number(reg.totales.kcal) || 0;
                    totalProt += Number(reg.totales.proteina) || 0;
                    totalCarb += Number(reg.totales.carbos) || 0;
                    totalGras += Number(reg.totales.grasas) || 0;
                } else {
                    for (const it of items) {
                        totalKcal += Number(it.kcal) || 0;
                        totalProt += Number(it.proteina) || 0;
                        totalCarb += Number(it.carbos) || 0;
                        totalGras += Number(it.grasas) || 0;
                    }
                }

                if (tbody) {
                    if (items.length > 0) {
                        for (const item of items) {
                            const kcal = Number(item.kcal) || 0;
                            const prot = Number(item.proteina) || 0;
                            const carb = Number(item.carbos) || 0;
                            const gras = Number(item.grasas) || 0;
                            const nombreMostrar = item.nombre
                                ? `${item.nombre} (${item.alimentoCodigo})`
                                : item.alimentoCodigo;

                            tbody.innerHTML += `
                                <tr>
                                    <td>${regTiempo}</td>
                                    <td>${nombreMostrar}</td>
                                    <td>${item.gramos ?? 0}g</td>
                                    <td>${Math.round(kcal)}</td>
                                    <td>${prot.toFixed(1)}g</td>
                                    <td>${carb.toFixed(1)}g</td>
                                    <td>${gras.toFixed(1)}g</td>
                                    <td>${reg.notas || ''}</td>
                                    <td>
                                        <button type="button" onclick="cargarEdicionRegistroComida('${regPerfil}', '${regFecha}', '${regTiempo}')">Editar</button>
                                        <button type="button" class="btn-borrar" onclick="eliminarRegistroComida('${regPerfil}', '${regFecha}', '${regTiempo}')">Borrar</button>
                                    </td>
                                </tr>
                            `;
                        }
                    } else {
                        const t = reg.totales || {};
                        tbody.innerHTML += `
                            <tr>
                                <td>${regTiempo}</td>
                                <td>${reg.alimentoCodigo || 'Registro'}</td>
                                <td>${reg.gramos ?? 0}g</td>
                                <td>${Math.round(Number(t.kcal) || 0)}</td>
                                <td>${(Number(t.proteina) || 0).toFixed(1)}g</td>
                                <td>${(Number(t.carbos) || 0).toFixed(1)}g</td>
                                <td>${(Number(t.grasas) || 0).toFixed(1)}g</td>
                                <td>${reg.notas || ''}</td>
                                <td>
                                    <button type="button" onclick="cargarEdicionRegistroComida('${regPerfil}', '${regFecha}', '${regTiempo}')">Editar</button>
                                    <button type="button" class="btn-borrar" onclick="eliminarRegistroComida('${regPerfil}', '${regFecha}', '${regTiempo}')">Borrar</button>
                                </td>
                            </tr>
                        `;
                    }
                }
            }
        }

        const elKcal = document.getElementById('totalKcalDia');
        const elProt = document.getElementById('totalProteinaDia');
        const elCarb = document.getElementById('totalCarbosDia');
        const elGras = document.getElementById('totalGrasasDia');

        if (elKcal) elKcal.textContent = `${Math.round(totalKcal)} kcal`;
        if (elProt) elProt.textContent = `${totalProt.toFixed(1)}g`;
        if (elCarb) elCarb.textContent = `${totalCarb.toFixed(1)}g`;
        if (elGras) elGras.textContent = `${totalGras.toFixed(1)}g`;
    } catch (error) {
        console.error(error);
    }
}

async function registrarComidaDiaria(event) {
    if (event) event.preventDefault();

    const sesion = validarSesion();
    if (!sesion) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const fecha = normalizarFechaISO(
        document.getElementById('regComidaFecha')?.value || fechaSeleccionadaComida || new Date()
    );
    const tiempoComida = document.getElementById('regTiempoComida')?.value;
    const alimentoCodigo = document.getElementById('regAlimentoSelect')?.value.trim().toUpperCase();
    const gramos = Number(document.getElementById('regGramos')?.value);
    const notas = document.getElementById('regNotas')?.value.trim() || '';

    if (!fecha || !tiempoComida || !alimentoCodigo || !gramos || gramos <= 0) {
        alert('Selecciona un alimento, tiempo de comida y gramos válidos.');
        return;
    }

    const alimento = catalogoComidasCache.find(c => c.alimentoCodigo === alimentoCodigo);
    const base = Number(alimento?.porcionBaseGramos) || 100;
    const factor = gramos / base;

    const itemCalculado = {
        alimentoCodigo,
        nombre: alimento?.nombre || alimentoCodigo,
        gramos,
        kcal: Number(((Number(alimento?.kcalPorBase) || 0) * factor).toFixed(2)),
        proteina: Number(((Number(alimento?.proteinaPorBase) || 0) * factor).toFixed(2)),
        carbos: Number(((Number(alimento?.carbosPorBase) || 0) * factor).toFixed(2)),
        grasas: Number(((Number(alimento?.grasasPorBase) || 0) * factor).toFixed(2))
    };

    const totalesCalculados = {
        kcal: itemCalculado.kcal,
        proteina: itemCalculado.proteina,
        carbos: itemCalculado.carbos,
        grasas: itemCalculado.grasas
    };

    const usandoPut = Boolean(editandoRegistroComida && claveRegistroComidaEdit);
    const url = usandoPut
        ? `${API_BASE}/registros-comida/${encodeURIComponent(claveRegistroComidaEdit.perfilCodigo)}/${encodeURIComponent(claveRegistroComidaEdit.fecha)}/${encodeURIComponent(claveRegistroComidaEdit.tiempoComida)}`
        : `${API_BASE}/registros-comida`;

    try {
        const res = await fetch(url, {
            method: usandoPut ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                perfilCodigo,
                fecha,
                tiempoComida,
                items: [itemCalculado],
                totales: totalesCalculados,
                notas
            })
        });

        const data = await res.json();

        if (res.ok && (data.success === true || data.ok === true || data.data)) {
            resetFormRegistroComida(true);
            await seleccionarFechaComida(fecha);

            if (typeof cargarPanelGeneral === 'function') {
                await cargarPanelGeneral(fecha);
            }
        } else {
            alert(data.error || data.message || 'No se pudo guardar el registro de comida.');
        }
    } catch (error) {
        console.error(error);
    }
}

function cargarEdicionRegistroComida(perfilCodigo, fecha, tiempoComida) {
    const fechaBuscada = normalizarFechaISO(fecha);
    const reg = registrosDiaCache.find(
        r => (r.perfilCodigo || obtenerPerfilActivoCodigo()) === perfilCodigo &&
             normalizarFechaISO(r.fecha) === fechaBuscada &&
             r.tiempoComida === tiempoComida
    );
    if (!reg) return;

    const primerItem = Array.isArray(reg.items) && reg.items.length > 0 ? reg.items[0] : null;
    const fechaNorm = normalizarFechaISO(reg.fecha);

    editandoRegistroComida = true;
    claveRegistroComidaEdit = {
        perfilCodigo: reg.perfilCodigo || perfilCodigo,
        fecha: fechaNorm,
        tiempoComida: reg.tiempoComida || tiempoComida
    };
    fechaSeleccionadaComida = fechaNorm;
    fechaCalendarioComidas = new Date(`${fechaNorm}T12:00:00`);

    if (document.getElementById('regComidaFecha')) {
        document.getElementById('regComidaFecha').value = fechaNorm;
    }
    if (document.getElementById('fechaElegidaTexto')) {
        document.getElementById('fechaElegidaTexto').textContent = fechaNorm;
    }
    if (document.getElementById('regTiempoComida')) {
        document.getElementById('regTiempoComida').value = reg.tiempoComida || 'desayuno';
    }
    if (document.getElementById('regAlimentoSelect')) {
        document.getElementById('regAlimentoSelect').value = primerItem?.alimentoCodigo || reg.alimentoCodigo || '';
    }
    if (document.getElementById('regGramos')) {
        document.getElementById('regGramos').value = primerItem?.gramos ?? reg.gramos ?? 100;
    }
    if (document.getElementById('regNotas')) {
        document.getElementById('regNotas').value = reg.notas || '';
    }

    const btn = document.getElementById('btnGuardarRegistroComida');
    if (btn) btn.textContent = 'Actualizar registro';

    renderizarCalendarioComidas();
    actualizarPreviewMacros();
}

async function eliminarRegistroComida(perfilCodigo, fecha, tiempoComida) {
    if (!perfilCodigo || !fecha || !tiempoComida) return;

    try {
        const url = `${API_BASE}/registros-comida/${encodeURIComponent(perfilCodigo)}/${encodeURIComponent(fecha)}/${encodeURIComponent(tiempoComida)}`;
        const res = await fetch(url, {
            method: 'DELETE'
        });

        let data = {};
        try {
            data = await res.json();
        } catch (_) {
            data = {};
        }

        const borradoOk = res.ok && (
            data.success === true ||
            data.ok === true ||
            data.deletedCount > 0 ||
            Object.keys(data).length === 0
        );

        if (borradoOk) {
            const fechaNormalizada = normalizarFechaISO(fecha);
            if (editandoRegistroComida && claveRegistroComidaEdit?.tiempoComida === tiempoComida) {
                resetFormRegistroComida(true);
            }
            await seleccionarFechaComida(fechaNormalizada);

            if (typeof cargarPanelGeneral === 'function') {
                await cargarPanelGeneral(fechaNormalizada);
            }
        } else {
            alert(data.error || data.message || 'No se pudo borrar el registro.');
        }
    } catch (error) {
        console.error('Error al borrar registro de comida:', error);
    }
}

function resetFormRegistroComida(mantenerFecha = true) {
    editandoRegistroComida = false;
    claveRegistroComidaEdit = null;

    const fechaActual = mantenerFecha
        ? (document.getElementById('regComidaFecha')?.value || fechaSeleccionadaComida || normalizarFechaISO(new Date()))
        : normalizarFechaISO(new Date());

    const form = document.getElementById('formRegistroComida');
    if (form) form.reset();

    if (document.getElementById('regComidaFecha')) {
        document.getElementById('regComidaFecha').value = fechaActual;
    }
    if (document.getElementById('fechaElegidaTexto')) {
        document.getElementById('fechaElegidaTexto').textContent = fechaActual;
    }
    if (document.getElementById('regGramos')) {
        document.getElementById('regGramos').value = 100;
    }

    const btn = document.getElementById('btnGuardarRegistroComida');
    if (btn) btn.textContent = 'Agregar al día';

    actualizarPreviewMacros();
}

document.addEventListener('DOMContentLoaded', () => {
    const sesion = typeof obtenerSesion === 'function' ? obtenerSesion() : null;
    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl && sesion) {
        nombreEl.textContent = sesion.nombre || sesion.apodo || sesion.perfilCodigo || '-';
    }

    if (document.getElementById('regAlimentoSelect') && typeof iniciarVistaRegistroComida === 'function') {
        iniciarVistaRegistroComida();
    }
});