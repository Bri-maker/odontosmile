import { crearCitaPaciente, listarPacientesCitas } from './supabase.js';

export const SERVICIOS_ODONTOLOGICOS = [
  {
    titulo: 'Odontología general',
    descripcion: 'Evaluación, prevención y cuidado de tu salud bucal para mantener una sonrisa saludable.',
    imagen: './hero-dentist.webp',
    enlace: './tratamientos.html#odontologia-general'
  },
  {
    titulo: 'Estética dental',
    descripcion: 'Alternativas para mejorar la apariencia de tu sonrisa y recuperar tu confianza.',
    imagen: './assets/estetica-dental.webp',
    enlace: './tratamientos.html#estetica-dental'
  },
  {
    titulo: 'Ortodoncia',
    descripcion: 'Opciones de tratamiento para corregir la posición de los dientes y mejorar tu mordida.',
    imagen: './assets/ortodoncia.webp',
    enlace: './especialidades.html#ortodoncia'
  },
  {
    titulo: 'Odontopediatría',
    descripcion: 'Cuidado dental para los más pequeños, con atención amable y prevención desde la infancia.',
    imagen: './assets/odontopediatria.webp',
    enlace: './especialidades.html#odontopediatria'
  },
  {
    titulo: 'Limpieza dental',
    descripcion: 'Procedimientos preventivos para mantener una boca limpia y contribuir a tu salud bucal.',
    imagen: './assets/limpieza-dental.webp',
    enlace: './tratamientos.html#limpieza-dental'
  },
  {
    titulo: 'Rehabilitación oral',
    descripcion: 'Soluciones odontológicas orientadas a recuperar la función y estética de tu sonrisa.',
    imagen: './assets/rehabilitacion-oral.webp',
    enlace: './tratamientos.html#rehabilitacion-oral'
  }
];

export function renderServiciosGrid(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = SERVICIOS_ODONTOLOGICOS.map(
    (srv) => `
      <article class="card">
        <img
          src="${srv.imagen}"
          alt="${srv.titulo}"
          class="card__img"
          onerror="this.src='./hero-dentist.webp'"
        />
        <div class="card__body">
          <h3>${srv.titulo}</h3>
          <p>${srv.descripcion}</p>
          <a class="card__link" href="${srv.enlace}">Conocer más →</a>
        </div>
      </article>
    `
  ).join('');
}

export function initDashboardPage() {
  const form = document.getElementById('cita-form');
  const tbody = document.getElementById('pacientes-tbody');
  const searchInput = document.getElementById('buscar-paciente');
  const statusEl = document.getElementById('form-status');
  const totalPacientesEl = document.getElementById('stat-total');
  const citasHoyEl = document.getElementById('stat-hoy');
  const pendientesEl = document.getElementById('stat-pendientes');

  if (!form || !tbody) return;

  let cachePacientes = [];

  function renderTabla(lista) {
    if (!lista.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; color: var(--muted);">
            Aún no hay pacientes registrados. Agenda una cita desde el formulario.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = lista
      .map(
        (item) => `
          <tr>
            <td><strong>${escapeHtml(item.paciente_nombre)}</strong></td>
            <td>${escapeHtml(item.telefono)}</td>
            <td>${escapeHtml(item.servicio)}</td>
            <td>${escapeHtml(item.fecha_cita)}</td>
            <td>${escapeHtml(item.hora_cita)}</td>
            <td><span class="status-pill">${escapeHtml(item.estado || 'Pendiente')}</span></td>
          </tr>
        `
      )
      .join('');
  }

  function actualizarMetricas(lista) {
    const hoyISO = new Date().toISOString().split('T')[0];
    if (totalPacientesEl) totalPacientesEl.textContent = String(lista.length);
    if (citasHoyEl) {
      citasHoyEl.textContent = String(lista.filter((c) => c.fecha_cita === hoyISO).length);
    }
    if (pendientesEl) {
      pendientesEl.textContent = String(
        lista.filter((c) => (c.estado || 'Pendiente') === 'Pendiente').length
      );
    }
  }

  async function cargarPacientes() {
    try {
      const { records } = await listarPacientesCitas();
      cachePacientes = records;
      actualizarMetricas(cachePacientes);
      renderTabla(cachePacientes);
    } catch (err) {
      statusEl.textContent = `Error al cargar pacientes: ${err.message}`;
      statusEl.style.color = '#b91c1c';
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = 'Guardando cita y registrando paciente...';
    statusEl.style.color = 'var(--muted)';

    const datos = {
      paciente_nombre: form.paciente_nombre.value,
      telefono: form.telefono.value,
      correo: form.correo.value,
      servicio: form.servicio.value,
      fecha_cita: form.fecha_cita.value,
      hora_cita: form.hora_cita.value,
      notas: form.notas.value
    };

    try {
      const { source } = await crearCitaPaciente(datos);
      form.reset();
      statusEl.textContent =
        source === 'supabase'
          ? 'Cita agendada y paciente registrado en Supabase.'
          : 'Cita agendada y paciente registrado en el dashboard (modo local).';
      statusEl.style.color = '#15803d';
      await cargarPacientes();
    } catch (err) {
      statusEl.textContent = `No se pudo agendar la cita: ${err.message}`;
      statusEl.style.color = '#b91c1c';
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      const filtrados = cachePacientes.filter(
        (p) =>
          p.paciente_nombre.toLowerCase().includes(q) ||
          p.servicio.toLowerCase().includes(q) ||
          p.telefono.toLowerCase().includes(q)
      );
      renderTabla(filtrados);
    });
  }

  cargarPacientes();
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
