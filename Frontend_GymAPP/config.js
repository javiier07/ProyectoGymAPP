const URL_API_LOCAL = 'http://localhost:3000/api';
const URL_API_PRODUCCION = 'https://proyectogymapp.onrender.com/api';

const ES_LOCAL =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

const API_BASE = ES_LOCAL ? URL_API_LOCAL : URL_API_PRODUCCION;
const CLAVE_SESION = 'gymappPerfilActivo';

function guardarSesion(usuario) {
    localStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
}

function obtenerSesion() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_SESION)) || null;
    } catch (error) {
        console.error(error);
        return null;
    }
}

function validarSesion() {
    const sesion = obtenerSesion();
    if (!sesion || !sesion.perfilCodigo) {
        window.location.href = 'index.html';
        return null;
    }
    return sesion;
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
    window.location.href = 'index.html';
}

function obtenerPerfilActivoCodigo() {
    const sesion = obtenerSesion();
    return String(sesion?.perfilCodigo || '').trim().toLowerCase();
}

function normalizarFechaISO(fecha) {
    if (!fecha) {
        const ahora = new Date();
        const y = ahora.getFullYear();
        const m = String(ahora.getMonth() + 1).padStart(2, '0');
        const d = String(ahora.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    if (fecha instanceof Date) {
        const y = fecha.getFullYear();
        const m = String(fecha.getMonth() + 1).padStart(2, '0');
        const d = String(fecha.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    return String(fecha).trim().slice(0, 10);
}