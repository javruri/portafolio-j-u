"""
Puente entre la página web y los mismos módulos de Python del proyecto
(extraer.py y conciliacion.py, copiados sin cambios desde el repositorio).
"""
import csv
import io
import json

from conciliacion import conciliar
from extraer import extraer_datos


def procesar(facturas_json, cartola_csv):
    """facturas_json: [{"archivo", "texto"}] -> facturas extraídas + conciliación"""
    facturas = []
    for f in json.loads(facturas_json):
        datos = extraer_datos(f["texto"])
        datos["archivo"] = f["archivo"]
        facturas.append(datos)

    movimientos = [{"fecha": r["Fecha"], "descripcion": r["Descripción"], "monto": int(r["Monto"])}
                   for r in csv.DictReader(io.StringIO(cartola_csv.lstrip("﻿")), delimiter=";")]
    validas = [f for f in facturas if f["total"]]
    return json.dumps({"facturas": facturas, "conciliacion": conciliar(validas, movimientos)})


def excel(resultado_json):
    """Arma el Excel con openpyxl y lo devuelve como bytes para descargarlo."""
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill

    r = json.loads(resultado_json)
    wb = Workbook()

    def hoja(ws, columnas, filas, color):
        ws.append([c[0] for c in columnas])
        for f in filas:
            ws.append([f.get(c[1]) for c in columnas])
        for c in ws[1]:
            c.font = Font(bold=True, color="FFFFFF")
            c.fill = PatternFill("solid", fgColor=color)
        for i, (_, clave) in enumerate(columnas):
            letra = chr(65 + i)
            ws.column_dimensions[letra].width = 34 if clave in ("proveedor", "descripcion", "observaciones") else 14
            if clave in ("neto", "iva", "total", "total_factura", "pagado", "diferencia", "monto"):
                for celda in ws[letra][1:]:
                    celda.number_format = '"$" #,##0'

    ws = wb.active
    ws.title = "Facturas"
    hoja(ws, [("Archivo", "archivo"), ("Proveedor", "proveedor"), ("RUT", "rut"), ("Folio", "folio"),
              ("Fecha", "fecha"), ("Neto", "neto"), ("IVA", "iva"), ("Total", "total"),
              ("Estado", "estado"), ("Observaciones", "observaciones")], r["facturas"], "111827")
    c = r["conciliacion"]
    pago = [("Folio", "folio"), ("Proveedor", "proveedor"), ("Total factura", "total_factura"),
            ("Pagado", "pagado"), ("Diferencia", "diferencia"), ("Fecha pago", "fecha_pago")]
    hoja(wb.create_sheet("Conciliadas"), pago, c["conciliadas"], "059669")
    hoja(wb.create_sheet("Diferencias"), pago, c["diferencias"], "D97706")
    hoja(wb.create_sheet("Pendientes"), [("Folio", "folio"), ("Proveedor", "proveedor"),
                                         ("Total factura", "total_factura"), ("Fecha", "fecha")], c["pendientes"], "DC2626")
    hoja(wb.create_sheet("Sin factura"), [("Fecha", "fecha"), ("Descripción", "descripcion"),
                                          ("Monto", "monto"), ("Detalle", "detalle")], c["sin_factura"], "6B7280")
    salida = io.BytesIO()
    wb.save(salida)
    return salida.getvalue()
