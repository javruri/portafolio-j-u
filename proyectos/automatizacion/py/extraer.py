"""
Extrae los datos de una factura a partir de su texto.

No depende de ninguna librería externa: recibe el texto (de un PDF o de OCR)
y devuelve un diccionario. Por eso también se usa tal cual en la demo web.

Para agregar un formato nuevo de factura, basta con sumar una etiqueta a las listas de abajo.
"""
import re

# Etiquetas que usan distintos proveedores para el mismo dato
ETIQUETAS_FOLIO = [r"factura\s+electr[oó]nica\s+n[°ºo.]*", r"factura\s+nro\.?", r"factura\s+n[°ºo.]*", r"folio:?"]
ETIQUETAS_FECHA = [r"fecha\s+emisi[oó]n:?", r"fecha:?", r"emitida\s+el"]
ETIQUETAS_NETO = [r"monto\s+neto", r"subtotal", r"neto"]
ETIQUETAS_IVA = [r"i\.?v\.?a\.?\s*(?:\(?19\s*%\)?)?"]
ETIQUETAS_TOTAL = [r"total\s+a\s+pagar", r"monto\s+total", r"total"]

RUT = r"\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]"
MONTO = r"\$?\s*([\d.]+(?:,\d+)?)"
FECHA = r"(\d{1,2})[/-](\d{1,2})[/-](\d{4})"


def _a_numero(texto):
    """'$ 1.234.567' -> 1234567"""
    return int(texto.replace(".", "").split(",")[0])


def _buscar(etiquetas, patron_valor, texto):
    """Busca la primera etiqueta que aparezca seguida del valor."""
    for etiqueta in etiquetas:
        m = re.search(etiqueta + r"\s*" + patron_valor, texto, re.IGNORECASE)
        if m:
            return m
    return None


def rut_valido(rut):
    """Valida el dígito verificador de un RUT chileno (módulo 11)."""
    cuerpo, dv = rut.replace(".", "").upper().split("-")
    suma, factor = 0, 2
    for d in reversed(cuerpo):
        suma += int(d) * factor
        factor = 2 if factor == 7 else factor + 1
    esperado = 11 - suma % 11
    esperado = {11: "0", 10: "K"}.get(esperado, str(esperado))
    return dv == esperado


def extraer_datos(texto):
    """Devuelve los datos de la factura y una lista de advertencias."""
    lineas = [l.strip() for l in texto.splitlines() if l.strip()]
    datos = {"proveedor": lineas[0] if lineas else "", "rut": "", "folio": "", "fecha": "",
             "neto": None, "iva": None, "total": None}
    avisos = []

    # El primer RUT del documento es el del emisor (el segundo es el del cliente)
    ruts = re.findall(RUT, texto)
    if ruts:
        datos["rut"] = ruts[0].upper()
        if not rut_valido(datos["rut"]):
            avisos.append(f"RUT {datos['rut']} con dígito verificador inválido")

    if m := _buscar(ETIQUETAS_FOLIO, r"(\d+)", texto):
        datos["folio"] = m.group(1)
    if m := _buscar(ETIQUETAS_FECHA, FECHA, texto):
        d, mes, a = m.groups()
        datos["fecha"] = f"{a}-{int(mes):02d}-{int(d):02d}"
    if m := _buscar(ETIQUETAS_NETO, MONTO, texto):
        datos["neto"] = _a_numero(m.group(1))
    if m := _buscar(ETIQUETAS_IVA, MONTO, texto):
        datos["iva"] = _a_numero(m.group(1))

    # "Total" aparece varias veces; nos quedamos con la última (la de abajo de la factura)
    for etiqueta in ETIQUETAS_TOTAL:
        encontrados = re.findall(etiqueta + r"\s*" + MONTO, texto, re.IGNORECASE)
        if encontrados:
            datos["total"] = _a_numero(encontrados[-1])
            break

    # Validaciones: así el robot avisa en vez de equivocarse en silencio
    for campo in ("rut", "folio", "fecha", "total"):
        if not datos[campo]:
            avisos.append(f"No se encontró {campo}")
    if datos["neto"] and datos["iva"] and datos["total"]:
        if abs(datos["neto"] + datos["iva"] - datos["total"]) > 1:
            avisos.append("Neto + IVA no coincide con el total")
        elif abs(round(datos["neto"] * 0.19) - datos["iva"]) > 1:
            avisos.append("El IVA no es el 19% del neto")

    datos["estado"] = "OK" if not avisos else "Revisar"
    datos["observaciones"] = "; ".join(avisos)
    return datos
