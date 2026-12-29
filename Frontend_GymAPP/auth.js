function obtenerInicialesPerfil(usr) {
    const base = String(usr.apodo || usr.nombre || usr.perfilCodigo || 'GY').trim();
    const partes = base.split(/\s+/);
    if (partes.length >= 2) {
        return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return base.slice(0, 2).toUpperCase();
}

async function obtenerPerfiles() {
    const contenedor = document.getElementById('lista-perfiles');
    if (!contenedor) return;

    try {
        const res = await fetch(`${API_BASE}/usuarios/`, { method: 'GET' });
        const data = await res.json();
        const usuarios = (data.data || []).filter(u => u.estado !== 'inactivo');

        if (usuarios.length === 0) {
            contenedor.innerHTML = '<p class="estado-texto">No hay perfiles activos registrados.</p>';
            return;
        }

        contenedor.innerHTML = '';
        for (const usr of usuarios) {
            const nombreVisible = usr.nombre || usr.perfilCodigo;
            const apodoVisible = usr.apodo || '';
            const iniciales = obtenerInicialesPerfil(usr);

            const tarjeta = document.createElement('article');
            tarjeta.className = 'card-perfil card-perfil-limpia';
            tarjeta.dataset.perfil = usr.perfilCodigo;
            tarjeta.onclick = () => seleccionarPerfilLogin(
                usr.perfilCodigo,
                nombreVisible,
                apodoVisible,
                iniciales
            );

            const avatar = document.createElement('div');
            avatar.className = 'avatar-circulo';
            avatar.textContent = iniciales;

            const titulo = document.createElement('h3');
            titulo.textContent = nombreVisible;

            tarjeta.append(avatar, titulo);
            contenedor.appendChild(tarjeta);
        }
    } catch (error) {
        console.error(error);
        contenedor.innerHTML = '<p class="mensaje-error">No se pudo conectar con el servidor de perfiles.</p>';
    }
}

function seleccionarPerfilLogin(perfilCodigo, nombre = '', apodo = '', iniciales = 'GY') {
    const inputPerfil = document.getElementById('login-perfil-codigo');
    const titulo = document.getElementById('titulo-perfil');
    const subtitulo = document.getElementById('subtitulo-perfil');
    const avatarLogin = document.getElementById('avatar-login');
    const panelLogin = document.getElementById('panel-login');
    const inputPin = document.getElementById('login-pin');
    const msgError = document.getElementById('mensaje-error');

    document.querySelectorAll('.card-perfil').forEach(card => {
        card.classList.toggle('seleccionada', card.dataset.perfil === perfilCodigo);
    });

    if (inputPerfil) inputPerfil.value = perfilCodigo;
    if (titulo) titulo.textContent = `${nombre || perfilCodigo}${apodo ? ` (${apodo})` : ''}`;
    if (subtitulo) subtitulo.textContent = `Código de perfil: ${perfilCodigo}`;
    if (avatarLogin) avatarLogin.textContent = iniciales;

    if (msgError) {
        msgError.textContent = '';
        msgError.classList.add('oculto');
    }

    if (panelLogin) panelLogin.classList.remove('oculto');
    if (inputPin) {
        inputPin.value = '';
        inputPin.focus();
    }
}

function cancelarSeleccionPerfil() {
    const panelLogin = document.getElementById('panel-login');
    const inputPin = document.getElementById('login-pin');
    const msgError = document.getElementById('mensaje-error');

    if (panelLogin) panelLogin.classList.add('oculto');
    if (inputPin) inputPin.value = '';
    if (msgError) {
        msgError.textContent = '';
        msgError.classList.add('oculto');
    }
    document.querySelectorAll('.card-perfil').forEach(card => card.classList.remove('seleccionada'));
}

async function iniciarSesion(event) {
    if (event) event.preventDefault();

    const perfilCodigo = document.getElementById('login-perfil-codigo')?.value.trim().toLowerCase();
    const pin = document.getElementById('login-pin')?.value.trim();
    const msgError = document.getElementById('mensaje-error');

    if (!perfilCodigo || !pin) {
        if (msgError) {
            msgError.textContent = 'Selecciona un perfil e ingresa el PIN.';
            msgError.classList.remove('oculto');
        }
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/usuarios/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ perfilCodigo, pin })
        });

        const data = await res.json();
        console.log(data);

        if (data.success === true) {
            guardarSesion(data.data);
            aplicarTemaPerfil(data.data?.perfilCodigo);
            window.location.href = 'panelGeneral.html';
        } else {
            if (msgError) {
                msgError.textContent = data.message || 'PIN incorrecto';
                msgError.classList.remove('oculto');
            } else {
                alert(data.message || 'PIN incorrecto');
            }
        }
    } catch (error) {
        console.error(error);
        if (msgError) {
            msgError.textContent = 'Error de conexión al validar el PIN.';
            msgError.classList.remove('oculto');
        }
    }
}

function abrirModalCrearPerfil() {
    const modal = document.getElementById('modal-crear-perfil');
    const errorEl = document.getElementById('mensaje-error-crear-perfil');
    const form = document.getElementById('form-crear-perfil');

    if (form) form.reset();
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('oculto');
    }
    if (modal) {
        modal.classList.remove('oculto');
        document.getElementById('nuevo-perfil-codigo')?.focus();
    }
}

function cerrarModalCrearPerfil() {
    const modal = document.getElementById('modal-crear-perfil');
    const errorEl = document.getElementById('mensaje-error-crear-perfil');
    if (modal) modal.classList.add('oculto');
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('oculto');
    }
}

async function crearUsuario(event) {
    if (event) event.preventDefault();

    const URL = `${API_BASE}/usuarios`;
    const errorEl = document.getElementById('mensaje-error-crear-perfil');

    try {
        const perfilCodigo = document.getElementById('nuevo-perfil-codigo').value.trim().toLowerCase();
        const pin = document.getElementById('nuevo-pin').value.trim();
        const nombre = document.getElementById('nuevo-nombre').value.trim();
        const apodo = document.getElementById('nuevo-apodo').value.trim();
        const pesoKg = Number(document.getElementById('nuevo-peso').value);
        const metaDiasSemana = Number(document.getElementById('nuevo-dias-semana').value);
        const objetivoKcal = Number(document.getElementById('nuevo-kcal').value);
        const metaProteinaG = Number(document.getElementById('nuevo-proteina').value);
        const metaCarbosG = Number(document.getElementById('nuevo-carbos').value);
        const metaGrasasG = Number(document.getElementById('nuevo-grasas').value);
        const estado = document.getElementById('nuevo-estado').value.trim().toLowerCase();

        const body = {
            perfilCodigo,
            pin,
            nombre,
            apodo: apodo || nombre,
            pesoKg,
            objetivoKcal,
            metaProteinaG,
            metaCarbosG,
            metaGrasasG,
            metaDiasSemana,
            estado
        };

        const response = await fetch(URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok && data.success === true) {
            cerrarModalCrearPerfil();
            await obtenerPerfiles();
        } else {
            const mensaje = data.error || data.message || `No se pudo crear el usuario (HTTP ${response.status})`;
            if (errorEl) {
                errorEl.textContent = mensaje;
                errorEl.classList.remove('oculto');
            } else {
                alert(mensaje);
            }
        }
    } catch (error) {
        console.error(error);
        const mensaje = error?.message || 'Error de conexión con el servidor';
        if (errorEl) {
            errorEl.textContent = mensaje;
            errorEl.classList.remove('oculto');
        } else {
            alert(mensaje);
        }
    }
}

function obtenerPerfilActivo() {
    try {
        const clave = typeof CLAVE_SESION !== 'undefined' ? CLAVE_SESION : 'gymappPerfilActivo';
        const raw =
            localStorage.getItem(clave) ||
            localStorage.getItem('gymappPerfilActivo') ||
            localStorage.getItem('sesionGymApp') ||
            localStorage.getItem('sesion') ||
            localStorage.getItem('usuario') ||
            sessionStorage.getItem('sesionGymApp');

        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.data || parsed;
    } catch (_) {
        return null;
    }
}

function aplicarTemaPerfil(perfilCodigo) {
    const codigo = String(perfilCodigo || '').trim().toLowerCase();
    if (!document.body) return;

    if (codigo) {
        document.body.dataset.perfil = codigo;
    } else {
        delete document.body.dataset.perfil;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const perfil = obtenerPerfilActivo();
    if (perfil?.perfilCodigo) {
        aplicarTemaPerfil(perfil.perfilCodigo);
    }
});