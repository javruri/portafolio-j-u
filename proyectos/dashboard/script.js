// Catálogo de ejemplo
const PRODUCTOS = [
  { nombre: "Audífonos Bluetooth", categoria: "Tecnología", precio: 24990 },
  { nombre: "Smartwatch Fit", categoria: "Tecnología", precio: 39990 },
  { nombre: "Cargador rápido 30W", categoria: "Tecnología", precio: 12990 },
  { nombre: "Polerón básico", categoria: "Ropa", precio: 19990 },
  { nombre: "Zapatillas urbanas", categoria: "Ropa", precio: 44990 },
  { nombre: "Jockey bordado", categoria: "Ropa", precio: 9990 },
  { nombre: "Lámpara LED escritorio", categoria: "Hogar", precio: 15990 },
  { nombre: "Set de tazas x4", categoria: "Hogar", precio: 11990 },
  { nombre: "Botella térmica", categoria: "Deportes", precio: 13990 },
  { nombre: "Mat de yoga", categoria: "Deportes", precio: 17990 },
];
const CATEGORIAS = [...new Set(PRODUCTOS.map((p) => p.categoria))];
const COLORES = ["#10b981", "#0a0a0a", "#a3a3a3", "#d4d4d4"];

// Generador de datos simulados (con semilla, para que siempre salgan iguales)
// En un proyecto real estos datos vendrían de una API: fetch("/api/ventas?desde=...")
function aleatorio(semilla) {
  return () => ((semilla = (semilla * 9301 + 49297) % 233280) / 233280);
}
function generarVentas(dias) {
  const rnd = aleatorio(42);
  const ventas = [];
  const hoy = new Date();
  for (let i = dias - 1; i >= 0; i--) {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() - i);
    const finDeSemana = [0, 6].includes(fecha.getDay());
    const pedidos = Math.floor(rnd() * 8) + (finDeSemana ? 10 : 5) + Math.floor((dias - i) / 15);
    for (let p = 0; p < pedidos; p++) {
      const prod = PRODUCTOS[Math.floor(rnd() * PRODUCTOS.length)];
      const unidades = rnd() < 0.8 ? 1 : 2;
      ventas.push({ fecha: fechaISO(fecha), producto: prod.nombre, categoria: prod.categoria, unidades, total: prod.precio * unidades });
    }
  }
  return ventas;
}
function fechaISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 180 días: 90 para mostrar + 90 para comparar con el período anterior
const TODAS = generarVentas(180);

// Utilidades
const $ = (id) => document.getElementById(id);
const clp = (n) => n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
const num = (n) => n.toLocaleString("es-CL");
const suma = (arr, campo) => arr.reduce((t, x) => t + x[campo], 0);

function rango(dias, desplazamiento = 0) {
  const fin = new Date();
  fin.setDate(fin.getDate() - desplazamiento);
  const inicio = new Date(fin);
  inicio.setDate(fin.getDate() - dias + 1);
  return [fechaISO(inicio), fechaISO(fin)];
}
function filtrar(dias, categoria, desplazamiento = 0) {
  const [desde, hasta] = rango(dias, desplazamiento);
  return TODAS.filter((v) => v.fecha >= desde && v.fecha <= hasta && (categoria === "todas" || v.categoria === categoria));
}

// Gráficos
Chart.defaults.font.family = "Inter, system-ui, sans-serif";
Chart.defaults.color = "#737373";
Chart.defaults.font.size = 11;

const graficoLinea = new Chart($("chart-linea"), {
  type: "line",
  data: { labels: [], datasets: [{ label: "Ingresos", data: [], borderColor: "#10b981", borderWidth: 2, backgroundColor: "rgba(16,185,129,.08)", fill: true, cubicInterpolationMode: "monotone", pointRadius: 0, pointHoverRadius: 5 }] },
  options: {
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => clp(c.parsed.y) } } },
    scales: { y: { ticks: { callback: (v) => "$" + v / 1000 + "k" }, grid: { color: "#f0f0f0" }, border: { display: false } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } } },
  },
});

const graficoDona = new Chart($("chart-dona"), {
  type: "doughnut",
  data: { labels: CATEGORIAS, datasets: [{ data: [], backgroundColor: COLORES, borderWidth: 2, borderColor: "#fff" }] },
  options: {
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: { legend: { position: "bottom", labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true } }, tooltip: { callbacks: { label: (c) => `${c.label}: ${clp(c.parsed)}` } } },
  },
});

// Render principal
function variacion(actual, anterior, el) {
  if (!anterior) return (el.textContent = "");
  const pct = ((actual - anterior) / anterior) * 100;
  el.textContent = `${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}% vs período anterior`;
  el.className = pct >= 0 ? "up" : "down";
}

function render() {
  const dias = Number($("periodo").value);
  const cat = $("categoria").value;
  const actual = filtrar(dias, cat);
  const anterior = filtrar(dias, cat, dias);

  // KPIs
  const kpi = (arr) => {
    const ingresos = suma(arr, "total");
    return { ingresos, pedidos: arr.length, ticket: arr.length ? ingresos / arr.length : 0, unidades: suma(arr, "unidades") };
  };
  const a = kpi(actual), b = kpi(anterior);
  $("k-ingresos").textContent = clp(a.ingresos);
  $("k-pedidos").textContent = num(a.pedidos);
  $("k-ticket").textContent = clp(a.ticket);
  $("k-unidades").textContent = num(a.unidades);
  variacion(a.ingresos, b.ingresos, $("k-ingresos-d"));
  variacion(a.pedidos, b.pedidos, $("k-pedidos-d"));
  variacion(a.ticket, b.ticket, $("k-ticket-d"));
  variacion(a.unidades, b.unidades, $("k-unidades-d"));

  // Línea: ingresos por día
  const [desde] = rango(dias);
  const porDia = {};
  for (let d = new Date(desde + "T12:00"); fechaISO(d) <= fechaISO(new Date()); d.setDate(d.getDate() + 1)) porDia[fechaISO(d)] = 0;
  actual.forEach((v) => (porDia[v.fecha] += v.total));
  graficoLinea.data.labels = Object.keys(porDia).map((f) => new Date(f + "T12:00").toLocaleDateString("es-CL", { day: "numeric", month: "short" }));
  graficoLinea.data.datasets[0].data = Object.values(porDia);
  graficoLinea.update();

  // Dona: por categoría (siempre todas, para comparar)
  const todasCat = filtrar(dias, "todas");
  graficoDona.data.datasets[0].data = CATEGORIAS.map((c) => suma(todasCat.filter((v) => v.categoria === c), "total"));
  graficoDona.update();

  // Tabla: top productos
  const porProducto = {};
  actual.forEach((v) => {
    porProducto[v.producto] ??= { producto: v.producto, categoria: v.categoria, unidades: 0, total: 0 };
    porProducto[v.producto].unidades += v.unidades;
    porProducto[v.producto].total += v.total;
  });
  const top = Object.values(porProducto).sort((x, y) => y.total - x.total);
  $("tbody").innerHTML = top
    .map((p) => {
      const pct = a.ingresos ? (p.total / a.ingresos) * 100 : 0;
      return `<tr><td>${p.producto}</td><td>${p.categoria}</td><td class="num">${num(p.unidades)}</td><td class="num">${clp(p.total)}</td>
              <td><span class="bar" style="width:${Math.max(pct * 2, 4)}px"></span>${pct.toFixed(1)}%</td></tr>`;
    })
    .join("");
}

// Exportar CSV
$("exportar").addEventListener("click", () => {
  const datos = filtrar(Number($("periodo").value), $("categoria").value);
  const filas = [["fecha", "producto", "categoria", "unidades", "total"], ...datos.map((v) => [v.fecha, v.producto, v.categoria, v.unidades, v.total])];
  const csv = filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `ventas_${fechaISO(new Date())}.csv` });
  a.click();
  URL.revokeObjectURL(url);
});

// Inicio
$("categoria").innerHTML += CATEGORIAS.map((c) => `<option value="${c}">${c}</option>`).join("");
$("periodo").addEventListener("change", render);
$("categoria").addEventListener("change", render);
render();
