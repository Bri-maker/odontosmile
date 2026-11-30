const STORAGE_KEY = "odontosmile_pasco_citas_v1";
const ADMIN_PIN = "odontosmile2026"; // Cambia esta clave antes de publicar

const TRATAMIENTOS = [
  {
    id: "ort-1",
    nombre: "Ortodoncia Invisible (Aligners)",
    categoria: "ortodoncia",
    etiqueta: "Popular",
    descripcion: "Alineadores transparentes de última generación sin alambres visibles. Incluye escaneo 3D.",
    precio: 2500
  },
  {
    id: "gen-1",
    nombre: "Limpieza Profunda Ultrasonic + Profilaxis",
    categoria: "general",
    etiqueta: "Básico",
    descripcion: "Eliminación completa de placa bacteriana, sarro y pulido dental con ultrasonido.",
    precio: 150
  },
  {
    id: "est-1",
    nombre: "Blanqueamiento LED de Última Gen",
    categoria: "estetica",
    etiqueta: "Oferta",
    descripcion: "Aclara hasta 4 tonos en 1 sola sesión con gel desensibilizante y lámpara LED.",
    precio: 450
  },
  {
    id: "imp-1",
    nombre: "Implante Dental de Titanium Premium",
    categoria: "implantes",
    etiqueta: "Premium",
    descripcion: "Restauración de pieza completa con integración ósea de alta duración.",
    precio: 1800
  },
  {
    id: "est-2",
    nombre: "Carillas Ultra-Finas Cerámicas",
    categoria: "estetica",
    etiqueta: "Nuevo",
    descripcion: "Láminas estéticas ultra resistentes para transformar forma y color de tu sonrisa.",
    precio: 900
  },
  {
    id: "gen-2",
    nombre: "Curaciones de Resina Fotocurable",
    categoria: "general",
    etiqueta: "Frecuente",
    descripcion: "Restauración estética invisible para dientes con caries mediante resina híbrida.",
    precio: 120
  }
];

let categoriaActiva = "todos";
let metodoPagoActivo = "Yape / Plin";
let modoVista = "cliente"; // "cliente" | "admin"
let adminAutenticado = false;

const gridTratamientos = document.getElementById("gridTratamientos");
const servicioSelect = document.getElementById("servicioSelect");
const montoTotalLabel = document.getElementById("montoTotalLabel");
const resumenMonto = document.getElementById("resumenMonto");
const formReserva = document.getElementById("formReserva");
const estadoForm = document.getElementById("estadoForm");

const btnModoCliente = document.getElementById("btnModoCliente");
const btnModoAdmin = document.getElementById("btnModoAdmin");
const panelLoginAdmin = document.getElementById("panelLoginAdmin");
const claveAdminInput = document.getElementById("claveAdmin");
const btnIngresarAdmin = document.getElementById("btnIngresarAdmin");
const btnSalirAdmin = document.getElementById("btnSalirAdmin");
const mensajeAdmin = document.getElementById("mensajeAdmin");

const buscarCitaInput = document.getElementById("buscarCita");
const cuerpoCitas = document.getElementById("cuerpoCitas");
const vacioCitas = document.getElementById("vacioCitas");

function escapar(valor) {
  const div = document.createElement("div");
  div.textContent = valor ?? "";
  return div.innerHTML;
}

function formatoSoles(monto) {
  return `S/ ${Number(monto || 0).toFixed(2)}`;
}

function obtenerCitas() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function guardarCitas(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
}

function obtenerPrecioServicioSeleccionado() {
  const opt = servicioSelect.options[servicioSelect.selectedIndex];
  return opt ? Number(opt.dataset.precio || 0) : 0;
}

function obtenerModalidadSeleccionada() {
  const checked = document.querySelector('input[name="modalidadPago"]:checked');
  return checked ? checked.value : "abono";
}

function calcularMontoAPagar() {
  const modalidad = obtenerModalidadSeleccionada();
  const precioTratamiento = obtenerPrecioServicioSeleccionado();
  montoTotalLabel.textContent = formatoSoles(precioTratamiento);
  return modalidad === "total" ? precioTratamiento : 30;
}

function actualizarMontosUI() {
  const monto = calcularMontoAPagar();
  resumenMonto.textContent = formatoSoles(monto);
}

function renderizarTratamientos() {
  const filtrados =
    categoriaActiva === "todos"
      ? TRATAMIENTOS
      : TRATAMIENTOS.filter((t) => t.categoria === categoriaActiva);

  gridTratamientos.innerHTML = filtrados
    .map(
      (t) => `
      <article class="card-trat">
        <div>
          <span class="tag-badge">${escapar(t.etiqueta)}</span>
          <h3>${escapar(t.nombre)}</h3>
          <p>${escapar(t.descripcion)}</p>
        </div>
        <div class="card-trat-pie">
          <div class="precio-trat">
            <small>Precio Consulta/Tratamiento</small>
            <strong>S/ ${Number(t.precio).toLocaleString("es-PE")}</strong>
          </div>
          <button
            type="button"
            class="btn-primary btn-sm btn-elegir-trat"
            data-servicio="${escapar(t.nombre)}"
          >
            Reservar
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

function setModo(nuevoModo) {
  if (nuevoModo === "admin" && !adminAutenticado) {
    panelLoginAdmin.classList.remove("oculto");
    claveAdminInput.focus();
    return;
  }

  modoVista = nuevoModo;
  btnModoCliente.classList.toggle("activo", modoVista === "cliente");
  btnModoAdmin.classList.toggle("activo", modoVista === "admin");

  if (modoVista === "cliente") {
    buscarCitaInput.placeholder =
      "Ingresa tu DNI, teléfono o código (ej. ODO-1234) para ver tus reservas...";
  } else {
    buscarCitaInput.placeholder =
      "Admin: filtra todas las citas por paciente, DNI, código o estado...";
  }

  renderizarCitas();
}

function renderizarCitas() {
  const todas = obtenerCitas();
  const termino = buscarCitaInput.value.trim().toLowerCase();

  let visibles = todas;

  if (modoVista === "cliente") {
    // En vista cliente solo muestra coincidencias exactas o parciales si busca, o las del último paciente si aún no escribió
    if (termino) {
      visibles = todas.filter(
        (c) =>
          c.codigo.toLowerCase().includes(termino) ||
          c.dni.toLowerCase().includes(termino) ||
          c.telefono.toLowerCase().includes(termino) ||
          c.paciente.toLowerCase().includes(termino)
      );
    } else {
      const ultimoDni = localStorage.getItem("odontosmile_ultimo_dni") || "";
      visibles = ultimoDni ? todas.filter((c) => c.dni === ultimoDni) : [];
    }
  } else if (termino) {
    visibles = todas.filter(
      (c) =>
        c.codigo.toLowerCase().includes(termino) ||
        c.paciente.toLowerCase().includes(termino) ||
        c.dni.toLowerCase().includes(termino) ||
        c.telefono.toLowerCase().includes(termino) ||
        c.servicio.toLowerCase().includes(termino) ||
        c.estado.toLowerCase().includes(termino)
    );
  }

  const totalConfirmadas = visibles.filter((c) => c.estado === "Confirmada").length;
  const sumaMonto = visibles
    .filter((c) => c.estado !== "Cancelada")
    .reduce((acc, c) => acc + Number(c.montoPagado || 0), 0);

  document.getElementById("kpiTotal").textContent = String(visibles.length);
  document.getElementById("kpiTotalLabel").textContent =
    modoVista === "admin" ? "Citas Registradas (Admin)" : "Mis Citas Encontradas";
  document.getElementById("kpiConfirmadas").textContent = String(totalConfirmadas);
  document.getElementById("kpiIngresos").textContent = formatoSoles(sumaMonto);
  document.getElementById("kpiIngresosLabel").textContent =
    modoVista === "admin" ? "Ingresos Registrados" : "Monto de Mis Citas";

  if (visibles.length === 0) {
    cuerpoCitas.innerHTML = "";
    vacioCitas.classList.remove("oculto");
    return;
  }

  vacioCitas.classList.add("oculto");

  cuerpoCitas.innerHTML = visibles
    .map((c) => {
      const claseSt =
        c.estado === "Confirmada"
          ? "st-confirmada"
          : c.estado === "Cancelada"
          ? "st-cancelada"
          : "st-pendiente";

      let accionesHtml = "";
      if (modoVista === "admin" && adminAutenticado) {
        accionesHtml = `
          <button type="button" class="btn-accion" data-accion="confirmar" data-cod="${escapar(c.codigo)}">Confirmar</button>
          <button type="button" class="btn-accion" data-accion="cancelar" data-cod="${escapar(c.codigo)}">Cancelar</button>
          <button type="button" class="btn-accion" data-accion="borrar" data-cod="${escapar(c.codigo)}">Eliminar</button>
        `;
      } else {
        accionesHtml =
          c.estado !== "Cancelada"
            ? `<button type="button" class="btn-accion" data-accion="cancelar" data-cod="${escapar(c.codigo)}">Cancelar turno</button>`
            : "—";
      }

      return `
        <tr>
          <td><strong>${escapar(c.codigo)}</strong></td>
          <td>
            <div><strong>${escapar(c.paciente)}</strong></div>
            <small>DNI: ${escapar(c.dni)} · Tel: ${escapar(c.telefono)}</small>
          </td>
          <td>${escapar(c.servicio)}</td>
          <td>${escapar(c.fecha)} · ${escapar(c.hora)}</td>
          <td>
            <div><strong>${formatoSoles(c.montoPagado)}</strong></div>
            <small>${escapar(c.metodoPago)} ${c.operacion ? `(${escapar(c.operacion)})` : ""}</small>
          </td>
          <td><span class="badge-estado ${claseSt}">${escapar(c.estado)}</span></td>
          <td>${accionesHtml}</td>
        </tr>
      `;
    })
    .join("");
}

// Eventos filtros y selección de servicio
document.querySelectorAll(".filtro-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filtro-btn").forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    categoriaActiva = btn.dataset.cat;
    renderizarTratamientos();
  });
});

function llevarAFormularioConServicio(nombreServicio) {
  for (const option of servicioSelect.options) {
    if (option.value === nombreServicio) {
      servicioSelect.value = nombreServicio;
      break;
    }
  }
  actualizarMontosUI();
  document.getElementById("reservar").scrollIntoView({ behavior: "smooth" });
}

gridTratamientos.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-elegir-trat");
  if (!btn) return;
  llevarAFormularioConServicio(btn.dataset.servicio);
});

document.querySelectorAll(".link-reservar").forEach((link) => {
  link.addEventListener("click", (e) => {
    const serv = link.dataset.servicio;
    if (!serv) return;
    e.preventDefault();
    llevarAFormularioConServicio(serv);
  });
});

servicioSelect.addEventListener("change", actualizarMontosUI);

document.querySelectorAll('input[name="modalidadPago"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    document.querySelectorAll(".modalidad-card").forEach((card) => card.classList.remove("activo"));
    radio.closest(".modalidad-card").classList.add("activo");
    actualizarMontosUI();
  });
});

document.querySelectorAll(".metodo-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".metodo-btn").forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    metodoPagoActivo = btn.dataset.metodo;
  });
});

formReserva.addEventListener("submit", (e) => {
  e.preventDefault();

  const paciente = document.getElementById("nombreCompleto").value.trim();
  const dni = document.getElementById("dni").value.trim();
  const telefono = document.getElementById("telefono").value.trim();
  const servicio = servicioSelect.value;
  const fecha = document.getElementById("fechaCita").value;
  const hora = document.getElementById("horaCita").value;
  const operacion = document.getElementById("codigoOperacion").value.trim();
  const montoPagado = calcularMontoAPagar();

  if (!paciente || !dni || !telefono || !servicio || !fecha || !hora) {
    estadoForm.style.color = "#dc2626";
    estadoForm.textContent = "Completa todos los campos obligatorios (*).";
    return;
  }

  const codigo = `ODO-${Math.floor(1000 + Math.random() * 9000)}`;
  const nuevaCita = {
    codigo,
    paciente,
    dni,
    telefono,
    servicio,
    fecha,
    hora,
    modalidad: obtenerModalidadSeleccionada(),
    metodoPago: metodoPagoActivo,
    operacion,
    montoPagado,
    estado: operacion ? "Confirmada" : "Pendiente",
    creadoEn: new Date().toISOString()
  };

  const citas = obtenerCitas();
  citas.unshift(nuevaCita);
  guardarCitas(citas);
  localStorage.setItem("odontosmile_ultimo_dni", dni);

  estadoForm.style.color = "#16a34a";
  estadoForm.textContent = `Cita ${codigo} registrada para ${paciente} (${formatoSoles(montoPagado)}).`;
  formReserva.reset();
  actualizarMontosUI();
  renderizarCitas();
});

// Vista cliente vs admin
btnModoCliente.addEventListener("click", () => setModo("cliente"));
btnModoAdmin.addEventListener("click", () => setModo("admin"));

btnIngresarAdmin.addEventListener("click", () => {
  const clave = claveAdminInput.value.trim();
  if (clave === ADMIN_PIN) {
    adminAutenticado = true;
    panelLoginAdmin.classList.add("oculto");
    btnSalirAdmin.classList.remove("oculto");
    mensajeAdmin.textContent = "";
    claveAdminInput.value = "";
    setModo("admin");
  } else {
    mensajeAdmin.style.color = "#dc2626";
    mensajeAdmin.textContent = "Clave incorrecta.";
  }
});

btnSalirAdmin.addEventListener("click", () => {
  adminAutenticado = false;
  btnSalirAdmin.classList.add("oculto");
  panelLoginAdmin.classList.add("oculto");
  setModo("cliente");
});

cuerpoCitas.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-accion");
  if (!btn) return;

  const accion = btn.dataset.accion;
  const cod = btn.dataset.cod;
  let citas = obtenerCitas();

  if (accion === "confirmar" && adminAutenticado) {
    citas = citas.map((c) => (c.codigo === cod ? { ...c, estado: "Confirmada" } : c));
  } else if (accion === "cancelar") {
    citas = citas.map((c) => (c.codigo === cod ? { ...c, estado: "Cancelada" } : c));
  } else if (accion === "borrar" && adminAutenticado) {
    citas = citas.filter((c) => c.codigo !== cod);
  }

  guardarCitas(citas);
  renderizarCitas();
});

buscarCitaInput.addEventListener("input", renderizarCitas);

// Inicio
renderizarTratamientos();
actualizarMontosUI();
renderizarCitas();
