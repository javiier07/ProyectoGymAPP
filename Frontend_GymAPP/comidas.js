let editandoComida = false;
let codigoComidaEdit = null; // alimentoCodigo

function esPerfilAdministradorBorrar() {
    return obtenerPerfilActivoCodigo() === 'perfil1';
}

async function iniciarVistaComidas() {
    const sesion = validarSesion();
    if (!sesion) return;

    const nombreEl = document.getElementById('nombrePerfilActivo');
    if (nombreEl) nombreEl.textContent = sesion.nombre || sesion.perfilCodigo;

    const avisoBorrar = document.getElementById('avisoPermisoBorrar');
    if (avisoBorrar) {
        avisoBorrar.textContent = esPerfilAdministradorBorrar()
            ? 'Borrado habilitado para perfil1'
            : 'Solo perfil1 puede borrar alimentos';
    }

    await obtenerComidas();
}

async function obtenerComidas() {
    const sesion = validarSesion();
    if (!sesion) return;

    const contenedor = document.getElementById('tablaComidasBody');
    if (!contenedor) return;

    const perfilCodigo = obtenerPerfilActivoCodigo();
    const puedeBorrar = esPerfilAdministradorBorrar();
    contenedor.innerHTML = '';

    try {
        const res = await fetch(`${API_BASE}/comidas?perfilCodigo=${encodeURIComponent(perfilCodigo)}`);
        const data = await res.json();
        const comidas = data.data || [];

        if (comidas.length === 0) {
            contenedor.innerHTML = '<tr><td colspan="9" class="estado-texto">No hay alimentos en el catálogo.</td></tr>';
            return;
        }

        for (const comida of comidas) {
            const botonBorrar = puedeBorrar
                ? `<button type="button" class="btn-borrar" onclick="eliminarComida('${comida.alimentoCodigo}')">Borrar</button>`
                : '';

            const fila = `
                <tr>
                    <td><strong>${comida.alimentoCodigo}</strong></td>
                    <td>${comida.nombre}</td>
                    <td>${comida.categoria || 'mixto'}</td>
                    <td>${comida.porcionBaseGramos ?? 100}g</td>
                    <td>${comida.kcalPorBase ?? 0}</td>
                    <td>${comida.proteinaPorBase ?? 0}g</td>
                    <td>${comida.carbosPorBase ?? 0}g</td>
                    <td>${comida.grasasPorBase ?? 0}g</td>
                    <td>
                        <button type="button" onclick="editarComida('${comida.alimentoCodigo}')">Editar</button>
                        ${botonBorrar}
                    </td>
                </tr>
            `;
            contenedor.innerHTML += fila;
        }
    } catch (error) {
        console.error(error);
        contenedor.innerHTML = '<tr><td colspan="9" class="mensaje-error">Error al cargar el catálogo de comidas.</td></tr>';
    }
}

async function guardarComida(event) {
    if (event) event.preventDefault();

    const sesion = validarSesion();
    if (!sesion) return;

    const alimentoCodigo = document.getElementById('comidaCodigo')?.value.trim().toUpperCase();
    const nombre = document.getElementById('comidaNombre')?.value.trim();
    const categoria = document.getElementById('comidaCategoria')?.value.trim().toLowerCase() || 'mixto';
    const porcionBaseGramos = Number(document.getElementById('comidaPorcion')?.value || 100);
    const kcalPorBase = Number(document.getElementById('comidaKcal')?.value);
    const proteinaPorBase = Number(document.getElementById('comidaProteina')?.value);
    const carbosPorBase = Number(document.getElementById('comidaCarbos')?.value);
    const grasasPorBase = Number(document.getElementById('comidaGrasas')?.value);
    const esCrudo = document.getElementById('comidaEsCrudo')?.checked ?? false;
    const alcance = document.getElementById('comidaAlcance')?.value || 'compartido';
    const perfilCodigo = alcance === 'propio' ? obtenerPerfilActivoCodigo() : 'compartido';

    if (
        !alimentoCodigo ||
        !nombre ||
        Number.isNaN(kcalPorBase) ||
        Number.isNaN(proteinaPorBase) ||
        Number.isNaN(carbosPorBase) ||
        Number.isNaN(grasasPorBase)
    ) {
        alert('Completa el código, nombre y valores nutricionales del alimento.');
        return;
    }

    const body = {
        alimentoCodigo,
        perfilCodigo,
        nombre,
        categoria,
        porcionBaseGramos,
        kcalPorBase,
        proteinaPorBase,
        carbosPorBase,
        grasasPorBase,
        esCrudo,
        estado: 'activo'
    };

    const url = editandoComida && codigoComidaEdit
        ? `${API_BASE}/comidas/${encodeURIComponent(codigoComidaEdit)}`
        : `${API_BASE}/comidas`;

    try {
        const res = await fetch(url, {
            method: editandoComida ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await res.json();

        if (data.success === true) {
            resetFormComida();
            await obtenerComidas();
        } else {
            alert(data.error || data.message || 'No se pudo guardar el alimento.');
        }
    } catch (error) {
        console.error(error);
    }
}

async function editarComida(alimentoCodigo) {
    try {
        const res = await fetch(`${API_BASE}/comidas/${encodeURIComponent(alimentoCodigo)}`);
        const data = await res.json();
        const comida = data.data;

        if (data.success === true && comida) {
            editandoComida = true;
            codigoComidaEdit = comida.alimentoCodigo;

            if (document.getElementById('comidaCodigo')) document.getElementById('comidaCodigo').value = comida.alimentoCodigo;
            if (document.getElementById('comidaNombre')) document.getElementById('comidaNombre').value = comida.nombre;
            if (document.getElementById('comidaCategoria')) document.getElementById('comidaCategoria').value = comida.categoria || 'mixto';
            if (document.getElementById('comidaPorcion')) document.getElementById('comidaPorcion').value = comida.porcionBaseGramos ?? 100;
            if (document.getElementById('comidaKcal')) document.getElementById('comidaKcal').value = comida.kcalPorBase ?? 0;
            if (document.getElementById('comidaProteina')) document.getElementById('comidaProteina').value = comida.proteinaPorBase ?? 0;
            if (document.getElementById('comidaCarbos')) document.getElementById('comidaCarbos').value = comida.carbosPorBase ?? 0;
            if (document.getElementById('comidaGrasas')) document.getElementById('comidaGrasas').value = comida.grasasPorBase ?? 0;
            if (document.getElementById('comidaEsCrudo')) document.getElementById('comidaEsCrudo').checked = Boolean(comida.esCrudo);
            if (document.getElementById('comidaAlcance')) {
                document.getElementById('comidaAlcance').value = comida.perfilCodigo === 'compartido' ? 'compartido' : 'propio';
            }

            const btnGuardar = document.getElementById('btnGuardarComida');
            if (btnGuardar) btnGuardar.textContent = 'Actualizar alimento';
        }
    } catch (error) {
        console.error(error);
    }
}

async function eliminarComida(alimentoCodigo) {
    if (!esPerfilAdministradorBorrar()) {
        alert('Solo el perfil1 tiene permiso para borrar alimentos.');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/comidas/${encodeURIComponent(alimentoCodigo)}`, {
            method: 'DELETE'
        });
        const data = await res.json();

        if (data.success === true) {
            await obtenerComidas();
        } else {
            alert(data.message || 'No se pudo borrar el alimento.');
        }
    } catch (error) {
        console.error(error);
    }
}

function resetFormComida() {
    editandoComida = false;
    codigoComidaEdit = null;

    const form = document.getElementById('formComida');
    if (form) form.reset();

    const btnGuardar = document.getElementById('btnGuardarComida');
    if (btnGuardar) btnGuardar.textContent = 'Guardar alimento';
}