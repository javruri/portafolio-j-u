// ===== Configuración =====
const SERVICIOS = [
  { id: "corte", nombre: "Corte de pelo", duracion: 30, precio: 12000 },
  { id: "barba", nombre: "Perfilado de barba", duracion: 20, precio: 8000 },
  { id: "combo", nombre: "Corte + barba", duracion: 50, precio: 18000 },
  { id: "color", nombre: "Coloración", duracion: 90, precio: 35000 },
];
const HORAS = ["10:00", "10:30", "11:00", "11:30", "12:00", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00"];
const DIAS_A_MOSTRAR = 7;
const CLAVE = "agendapro_reservas";

// ===== Estado =====
const seleccion = { servicio: null, fecha: null, hora: null };
let reservas = cargar();

// ===== Persistencia (localStorage con try/catch por si está bloqueado) =====
function cargar() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(reservas)); } catch { /* modo privado: solo en memoria */ }
}

// ===== Utilidades =====
const $ = (id) => document.getElementById(id);
const clp = (n) => n.toLocaleString("es-CL", { style: "currency", currency: "CLP" });
// Fecha local en formato AAAA-MM-DD (toISOString usaría UTC y podría cambiar el día)
const isoFecha = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoyISO = () => isoFecha(new Date());
// Evita inyección de HTML al mostrar datos escritos por el usuario
const escapar = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fechaLarga = (iso) =>
  new Date(iso + "T12:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" });

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("is-visible");
  setTimeout(() => t.classList.remove("is-visible"), 2500);
}

// ===== Paso 1: servicios =====
$("services").innerHTML = SERVICIOS.map(
  (s) => `<button type="button" class="service" data-id="${s.id}">
            <strong>${s.nombre}</strong><small>${s.duracion} min · ${clp(s.precio)}</small>
          </button>`
).join("");

$("services").addEventListener("click", (e) => {
  const btn = e.target.closest(".service");
  if (!btn) return;
  document.querySelectorAll(".service").forEach((b) => b.classList.remove("is-selected"));
  btn.classList.add("is-selected");
  seleccion.servicio = SERVICIOS.find((s) => s.id === btn.dataset.id);
  actualizarResumen();
});

// ===== Paso 2: días (se salta el domingo) =====
function generarDias() {
  const dias = [];
  const d = new Date();
  while (dias.length < DIAS_A_MOSTRAR) {
    if (d.getDay() !== 0) dias.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

$("days").innerHTML = generarDias()
  .map((d) => `<button type="button" class="day" data-fecha="${isoFecha(d)}">
      <small>${d.toLocaleDateString("es-CL", { weekday: "short" })}</small>
      <strong>${d.getDate()}</strong>
      <small>${d.toLocaleDateString("es-CL", { month: "short" })}</small>
    </button>`)
  .join("");

$("days").addEventListener("click", (e) => {
  const btn = e.target.closest(".day");
  if (!btn) return;
  document.querySelectorAll(".day").forEach((b) => b.classList.remove("is-selected"));
  btn.classList.add("is-selected");
  seleccion.fecha = btn.dataset.fecha;
  seleccion.hora = null;
  mostrarHoras();
  actualizarResumen();
});

function mostrarHoras() {
  const ocupadas = reservas.filter((r) => r.fecha === seleccion.fecha).map((r) => r.hora);
  const ahora = new Date();
  const esHoy = seleccion.fecha === hoyISO();

  $("slots").innerHTML = HORAS.map((h) => {
    const [hh, mm] = h.split(":").map(Number);
    const pasada = esHoy && (hh < ahora.getHours() || (hh === ahora.getHours() && mm <= ahora.getMinutes()));
    const deshabilitada = ocupadas.includes(h) || pasada;
    return `<button type="button" class="slot" data-hora="${h}" ${deshabilitada ? "disabled" : ""}>${h}</button>`;
  }).join("");
}

$("slots").addEventListener("click", (e) => {
  const btn = e.target.closest(".slot");
  if (!btn || btn.disabled) return;
  document.querySelectorAll(".slot").forEach((b) => b.classList.remove("is-selected"));
  btn.classList.add("is-selected");
  seleccion.hora = btn.dataset.hora;
  actualizarResumen();
});

// ===== Resumen =====
function actualizarResumen() {
  const { servicio, fecha, hora } = seleccion;
  if (!servicio && !fecha) return;
  $("summary").innerHTML = `
    <strong>Resumen:</strong>
    ${servicio ? `${servicio.nombre} (${clp(servicio.precio)})` : "— elige servicio"} ·
    ${fecha ? fechaLarga(fecha) : "— elige día"} ·
    ${hora ? hora + " hrs" : "— elige hora"}`;
}

// ===== Paso 3: confirmar =====
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = $("nombre").value.trim();
  const telefono = $("telefono").value.trim();
  const error = $("error");

  if (!seleccion.servicio) return (error.textContent = "Elige un servicio.");
  if (!seleccion.fecha || !seleccion.hora) return (error.textContent = "Elige día y hora.");
  if (nombre.length < 2) return (error.textContent = "Escribe tu nombre.");
  if (!/^\+?[\d\s]{8,15}$/.test(telefono)) return (error.textContent = "Escribe un teléfono válido.");
  error.textContent = "";

  reservas.push({
    id: Date.now(),
    servicio: seleccion.servicio.id,
    fecha: seleccion.fecha,
    hora: seleccion.hora,
    nombre,
    telefono,
  });
  guardar();
  toast(`✅ Reserva confirmada: ${fechaLarga(seleccion.fecha)} a las ${seleccion.hora}`);

  // Reiniciar formulario
  e.target.reset();
  document.querySelectorAll(".is-selected").forEach((b) => b.classList.remove("is-selected"));
  Object.assign(seleccion, { servicio: null, fecha: null, hora: null });
  $("slots").innerHTML = '<p class="muted">Selecciona un día para ver los horarios.</p>';
  $("summary").textContent = "Completa los pasos para ver el resumen.";
  renderPanel();
});

// ===== Panel admin =====
function renderPanel() {
  const ordenadas = [...reservas].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const servicio = (id) => SERVICIOS.find((s) => s.id === id);

  $("badge").textContent = reservas.length;
  $("k-total").textContent = reservas.length;
  $("k-hoy").textContent = reservas.filter((r) => r.fecha === hoyISO()).length;
  $("k-ingresos").textContent = clp(reservas.reduce((t, r) => t + servicio(r.servicio).precio, 0));

  $("tbody").innerHTML = ordenadas.length
    ? ordenadas.map((r) => `
        <tr>
          <td>${fechaLarga(r.fecha)}</td>
          <td>${r.hora}</td>
          <td>${escapar(r.nombre)}</td>
          <td>${escapar(r.telefono)}</td>
          <td>${servicio(r.servicio).nombre}</td>
          <td><button class="cancel" data-id="${r.id}">Cancelar</button></td>
        </tr>`).join("")
    : `<tr><td colspan="6" class="empty">Aún no hay reservas. Crea una en la pestaña "Reservar".</td></tr>`;
}

$("tbody").addEventListener("click", (e) => {
  const btn = e.target.closest(".cancel");
  if (!btn || !confirm("¿Cancelar esta reserva?")) return;
  reservas = reservas.filter((r) => r.id !== Number(btn.dataset.id));
  guardar();
  renderPanel();
  if (seleccion.fecha) mostrarHoras();
  toast("Reserva cancelada");
});

// ===== Cambiar de vista =====
document.querySelectorAll(".view").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".view, .panel").forEach((el) => el.classList.remove("is-active"));
    btn.classList.add("is-active");
    $(btn.dataset.view).classList.add("is-active");
  });
});

renderPanel();
