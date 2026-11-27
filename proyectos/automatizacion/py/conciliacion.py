"""
Lógica de la conciliación bancaria (sin librerías externas, también la usa la demo web).

Cruza dos fuentes que normalmente no se hablan entre sí:
  - las facturas de proveedores (lo que se DEBE pagar)
  - la cartola del banco (lo que realmente SE PAGÓ)
"""
import re
import unicodedata


def _normalizar(texto):
    """'Papelería Los Lagos Ltda.' -> 'PAPELERIA LOS LAGOS LTDA'"""
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Z0-9 ]", "", sin_tildes.upper()).strip()


def conciliar(facturas, movimientos):
    """
    facturas:    [{"folio", "proveedor", "total", ...}]
    movimientos: [{"fecha", "descripcion", "monto"}]   (pagos con monto negativo)

    Devuelve un diccionario con 4 listas: conciliadas, diferencias, pendientes y sin_factura.
    """
    por_folio = {str(f["folio"]): f for f in facturas}
    usadas = set()
    resultado = {"conciliadas": [], "diferencias": [], "pendientes": [], "sin_factura": []}

    for mov in movimientos:
        if mov["monto"] >= 0:
            continue  # los abonos (ingresos) no pagan facturas de proveedores
        pagado = -mov["monto"]
        factura = None

        # 1) Si la glosa trae el número de factura, es la pista más segura
        m = re.search(r"FACT\w*\.?\s*N?[°º]?\s*(\d+)", mov["descripcion"], re.IGNORECASE)
        if m and m.group(1) in por_folio:
            factura = por_folio[m.group(1)]
        # 2) Si no, buscamos una factura del mismo proveedor y el mismo monto
        else:
            glosa = _normalizar(mov["descripcion"])
            for f in facturas:
                if str(f["folio"]) not in usadas and f["total"] == pagado and _normalizar(f["proveedor"])[:12] in glosa:
                    factura = f
                    break

        if factura is None:
            resultado["sin_factura"].append({**mov, "detalle": "Pago sin factura asociada"})
            continue

        usadas.add(str(factura["folio"]))
        fila = {"folio": factura["folio"], "proveedor": factura["proveedor"], "total_factura": factura["total"],
                "pagado": pagado, "fecha_pago": mov["fecha"], "diferencia": factura["total"] - pagado}
        if fila["diferencia"] == 0:
            resultado["conciliadas"].append(fila)
        else:
            resultado["diferencias"].append(fila)

    for f in facturas:
        if str(f["folio"]) not in usadas:
            resultado["pendientes"].append({"folio": f["folio"], "proveedor": f["proveedor"],
                                            "total_factura": f["total"], "fecha": f.get("fecha", "")})
    return resultado
