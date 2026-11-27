// Demo del robot de facturas: pdf.js lee el texto de los PDF y Python (Pyodide)
// ejecuta extraer.py y conciliacion.py, los mismos archivos del proyecto.

const EJEMPLOS = ["factura_1500.pdf", "factura_1537.pdf", "factura_1574.pdf", "factura_1611.pdf",
                  "factura_1648.pdf", "factura_1685.pdf", "factura_1722.pdf", "factura_1759.pdf"];

const $ = (id) => document.getElementById(id);
const propios = []; // PDF que sube el visitante: { nombre, archivo }
let resultado = null;

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pesos = (n) => (n == null ? "-" : "$ " + Number(n).toLocaleString("es-CL"));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Consola ----------
function log(texto, clase = "") {
  const consola = $("consola");
  if (consola.dataset.limpia !== "1") { consola.textContent = ""; consola.dataset.limpia = "1"; }
  const linea = document.createElement("span");
  if (clase) linea.className = clase;
  linea.textContent = texto + "\n";
  consola.append(linea);
  consola.scrollTop = consola.scrollHeight;
}

// ---------- Lista de archivos ----------
function pintarArchivos() {
  const item = (nombre, propio) =>
    `<div class="archivo${propio ? " is-propio" : ""}"><b>PDF</b><span>${escapar(nombre)}</span></div>`;
  $("archivos").innerHTML = EJEMPLOS.map((n) => item(n, false)).join("") +
    propios.map((p) => item(p.nombre, true)).join("");
}

$("subir").addEventListener("change", (e) => {
  for (const archivo of e.target.files) propios.push({ nombre: archivo.name, archivo });
  e.target.value = "";
  pintarArchivos();
});

// ---------- Python ----------
const python = (async () => {
  const py = await loadPyodide();
  await py.loadPackage("micropip");
  await py.runPythonAsync("import micropip\nawait micropip.install('openpyxl')");
  for (const archivo of ["extraer.py", "conciliacion.py", "demo.py"]) {
    py.FS.writeFile(archivo, await fetch("py/" + archivo).then((r) => r.text()));
  }
  py.runPython("import demo");
  $("py-estado").classList.add("is-ready");
  $("py-estado").lastChild.textContent = "Python listo";
  $("ejecutar").disabled = false;
  return py;
})().catch((e) => {
  $("py-estado").lastChild.textContent = "No se pudo cargar Python";
  log("Error cargando Python: " + e.message, "bad");
  throw e;
});

// ---------- Lectura de PDF (equivalente a pdfplumber) ----------
async function textoDePdf(datos) {
  const pdf = await pdfjsLib.getDocument({ data: datos }).promise;
  const lineas = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const porFila = new Map(); // agrupa los textos que están a la misma altura
    for (const it of items) {
      if (!it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      const clave = [...porFila.keys()].find((k) => Math.abs(k - y) <= 2) ?? y;
      if (!porFila.has(clave)) porFila.set(clave, []);
      porFila.get(clave).push(it);
    }
    [...porFila.entries()].sort((a, b) => b[0] - a[0]).forEach(([, fila]) =>
      lineas.push(fila.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join(" ")));
  }
  return lineas.join("\n");
}

// ---------- Ejecutar ----------
$("ejecutar").addEventListener("click", async () => {
  const boton = $("ejecutar");
  boton.disabled = true;
  $("consola").dataset.limpia = "0";
  $("resultados").hidden = true;
  const py = await python;

  try {
    log(`$ python lector_facturas.py`, "dim");
    const facturas = [];
    for (const nombre of EJEMPLOS) {
      const datos = await fetch("ejemplos/" + nombre).then((r) => r.arrayBuffer());
      facturas.push({ archivo: nombre, texto: await textoDePdf(datos) });
    }
    for (const p of propios) {
      try {
        facturas.push({ archivo: p.nombre, texto: await textoDePdf(await p.archivo.arrayBuffer()) });
      } catch {
        log(`  No se pudo leer ${p.nombre} (¿es un PDF válido?)`, "bad");
      }
    }
    log(`Leyendo ${facturas.length} archivo(s)...`);
    const cartola = await fetch("ejemplos/cartola_banco.csv").then((r) => r.text());
    resultado = JSON.parse(py.globals.get("demo").procesar(JSON.stringify(facturas), cartola));

    for (const f of resultado.facturas) {
      await esperar(140);
      const clase = f.estado === "OK" ? "ok" : "warn";
      log(`  [${f.estado.padEnd(7)}] ${f.archivo.padEnd(20)} ${pesos(f.total).padStart(12)}  ${f.observaciones}`, clase);
    }

    await esperar(300);
    const c = resultado.conciliacion;
    log(`\n$ python conciliar.py`, "dim");
    log(`  Conciliadas ........ ${c.conciliadas.length}`, "ok");
    log(`  Con diferencia ..... ${c.diferencias.length}`, c.diferencias.length ? "warn" : "");
    log(`  Pendientes de pago . ${c.pendientes.length}`, c.pendientes.length ? "bad" : "");
    log(`  Pagos sin factura .. ${c.sin_factura.length}`);
    log(`\nListo. Excel generado.`, "ok");
    mostrarResultados();
  } catch (e) {
    log("Error: " + e.message, "bad");
  } finally {
    boton.disabled = false;
    boton.textContent = "Ejecutar de nuevo";
  }
});

// ---------- Resultados ----------
function mostrarResultados() {
  const c = resultado.conciliacion;
  const porPagar = c.pendientes.reduce((s, f) => s + f.total_factura, 0) +
                   c.diferencias.reduce((s, f) => s + f.diferencia, 0);
  $("kpis").innerHTML = [
    ["Facturas leídas", resultado.facturas.length, ""],
    ["Pagadas OK", c.conciliadas.length, "ok"],
    ["Por revisar", c.diferencias.length + c.pendientes.length + c.sin_factura.length, "warn"],
    ["Monto por pagar", pesos(porPagar), "bad"],
  ].map(([t, v, cl]) => `<div class="kpi ${cl}"><span>${t}</span><strong>${v}</strong></div>`).join("");

  $("tabla-facturas").innerHTML =
    `<thead><tr><th>Archivo</th><th>Proveedor</th><th>RUT</th><th>Folio</th><th>Fecha</th>
     <th class="num">Neto</th><th class="num">IVA</th><th class="num">Total</th><th>Estado</th><th>Observaciones</th></tr></thead><tbody>` +
    resultado.facturas.map((f) => `<tr>
      <td>${escapar(f.archivo)}</td><td>${escapar(f.proveedor)}</td><td>${escapar(f.rut)}</td>
      <td>${escapar(f.folio)}</td><td>${escapar(f.fecha)}</td>
      <td class="num">${pesos(f.neto)}</td><td class="num">${pesos(f.iva)}</td><td class="num">${pesos(f.total)}</td>
      <td><span class="badge ${f.estado === "OK" ? "ok" : "warn"}">${escapar(f.estado)}</span></td>
      <td class="obs">${escapar(f.observaciones)}</td></tr>`).join("") + "</tbody>";

  const filas = [
    ...c.conciliadas.map((f) => ({ ...f, est: ["Pagada", "ok"] })),
    ...c.diferencias.map((f) => ({ ...f, est: [`Diferencia ${pesos(f.diferencia)}`, "warn"] })),
    ...c.pendientes.map((f) => ({ ...f, est: ["Pendiente", "bad"] })),
    ...c.sin_factura.map((f) => ({ folio: "-", proveedor: f.descripcion, pagado: -f.monto, fecha_pago: f.fecha, est: ["Sin factura", "gris"] })),
  ];
  $("tabla-conciliacion").innerHTML =
    `<thead><tr><th>Folio</th><th>Proveedor / Glosa</th><th class="num">Factura</th><th class="num">Pagado</th><th>Fecha pago</th><th>Estado</th></tr></thead><tbody>` +
    filas.map((f) => `<tr><td>${escapar(f.folio)}</td><td>${escapar(f.proveedor)}</td>
      <td class="num">${pesos(f.total_factura)}</td><td class="num">${pesos(f.pagado)}</td>
      <td>${escapar(f.fecha_pago ?? "")}</td><td><span class="badge ${f.est[1]}">${escapar(f.est[0])}</span></td></tr>`).join("") + "</tbody>";

  $("resultados").hidden = false;
  $("resultados").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("descargar").addEventListener("click", async () => {
  const py = await python;
  const bytes = py.globals.get("demo").excel(JSON.stringify(resultado)).toJs();
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "conciliacion.xlsx" });
  a.click();
  URL.revokeObjectURL(a.href);
});

pintarArchivos();
