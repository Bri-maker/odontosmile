
const SUPABASE_URL = "https://nwcqmahpabsyhvhujzyp.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mvszHxfWJvzTskJ2-6wlGQ_1_yqhcZR";

const LOCAL_STORAGE_KEY = "odontosmile_citas_pacientes";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// Crear una nueva cita
export async function crearCitaPaciente(nuevaCita) {

  const payload = {
    paciente_nombre: nuevaCita.paciente_nombre.trim(),
    telefono: nuevaCita.telefono.trim(),
    correo: (nuevaCita.correo || "").trim(),
    servicio: nuevaCita.servicio,
    fecha_cita: nuevaCita.fecha_cita,
    hora_cita: nuevaCita.hora_cita,
    notas: (nuevaCita.notas || "").trim(),
    estado: "Pendiente"
  };

  const { data, error } = await supabaseClient
    .from("citas")
    .insert([payload])
    .select();

  if (error) {
    console.error("Error al registrar cita:", error);
    throw error;
  }

  return {
    source: "supabase",
    record: data[0]
  };
}

// Mostrar todas las citas registradas
export async function listarPacientesCitas() {

  const { data, error } = await supabaseClient
    .from("citas")
    .select("*")
    .order("fecha_cita", { ascending: true })
    .order("hora_cita", { ascending: true });

  if (error) {
    console.error("Error al listar citas:", error);
    throw error;
  }

  return {
    source: "supabase",
    records: data || []
  };
}

