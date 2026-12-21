package com.policalum.erp.application.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Contrato interno de facturación. El UUID se conserva durante la emisión y las consultas. */
public interface SunatFacturacionClient {
    String codigo();
    boolean disponible();
    Resultado emitir(Solicitud solicitud);
    Resultado consultar(Solicitud solicitud);
    default String ambiente() { return "PRODUCCION"; }
    default PlanEmision planificar(UUID sedeId, String tipo, Datos datos) { return null; }
    default void validar(Solicitud solicitud) {}

    record Emisor(String ruc, String razonSocial, String direccionFiscal, String ubigeo) {}
    record Linea(String nombre, String presentacion, BigDecimal cantidad, BigDecimal precioConIgv,
                 BigDecimal neto, BigDecimal tasaIgv, BigDecimal igv, BigDecimal total,
                 String unidad, String codigoInterno, String afectacion, UUID detalleVentaId) {
        public Linea(String nombre, String presentacion, BigDecimal cantidad, BigDecimal precioConIgv,
                     BigDecimal neto, BigDecimal tasaIgv, BigDecimal igv, BigDecimal total) {
            this(nombre, presentacion, cantidad, precioConIgv, neto, tasaIgv, igv, total, null, null, null, null);
        }
        public Linea(String nombre, String presentacion, BigDecimal cantidad, BigDecimal precioConIgv,
                     BigDecimal neto, BigDecimal tasaIgv, BigDecimal igv, BigDecimal total,
                     String unidad, String codigoInterno, String afectacion) {
            this(nombre, presentacion, cantidad, precioConIgv, neto, tasaIgv, igv, total, unidad, codigoInterno, afectacion, null);
        }
    }
    record Datos(Emisor emisor, String sede, String direccionSede,
                 String receptor, String tipoDocumento, String documento, String direccionReceptor,
                 String fechaVenta, String ticket, String moneda, BigDecimal neto, BigDecimal igv,
                 BigDecimal total, List<Linea> lineas, NotaCredito nota, Traslado traslado,
                 boolean anticipo, List<AnticipoAplicado> anticipos, Regularizacion regularizacion) {
        public Datos {
            anticipos = anticipos == null ? List.of() : List.copyOf(anticipos);
        }

        public BigDecimal montoFiscal() {
            return total.subtract(anticipos.stream().map(AnticipoAplicado::monto)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
        }

        public Datos(Emisor emisor, String sede, String direccionSede, String receptor, String tipoDocumento,
                     String documento, String direccionReceptor, String fechaVenta, String ticket, String moneda,
                     BigDecimal neto, BigDecimal igv, BigDecimal total, List<Linea> lineas,
                     NotaCredito nota, Traslado traslado, boolean anticipo, List<AnticipoAplicado> anticipos) {
            this(emisor, sede, direccionSede, receptor, tipoDocumento, documento, direccionReceptor, fechaVenta,
                    ticket, moneda, neto, igv, total, lineas, nota, traslado, anticipo, anticipos, null);
        }

        public Datos conRegularizacion(Regularizacion regularizacion) {
            return new Datos(emisor, sede, direccionSede, receptor, tipoDocumento, documento, direccionReceptor,
                    fechaVenta, ticket, moneda, neto, igv, total, lineas, nota, traslado, anticipo, anticipos, regularizacion);
        }

        public Datos(Emisor emisor, String sede, String direccionSede, String receptor, String tipoDocumento,
                     String documento, String direccionReceptor, String fechaVenta, String ticket, String moneda,
                     BigDecimal neto, BigDecimal igv, BigDecimal total, List<Linea> lineas,
                     NotaCredito nota, Traslado traslado) {
            this(emisor, sede, direccionSede, receptor, tipoDocumento, documento, direccionReceptor, fechaVenta,
                    ticket, moneda, neto, igv, total, lineas, nota, traslado, false, List.of());
        }
        public Datos(Emisor emisor, String sede, String direccionSede, String receptor, String tipoDocumento,
                     String documento, String direccionReceptor, String fechaVenta, String ticket, String moneda,
                     BigDecimal neto, BigDecimal igv, BigDecimal total, List<Linea> lineas) {
            this(emisor, sede, direccionSede, receptor, tipoDocumento, documento, direccionReceptor, fechaVenta,
                    ticket, moneda, neto, igv, total, lineas, null, null);
        }
    }
    record Regularizacion(String fechaOperacion, String periodoTributario, String motivo, String estadoContable) {}
    /** Importe bruto del comprobante de anticipo, pagado y aceptado por el proveedor. */
    record AnticipoAplicado(String tipo, String serie, String correlativo, BigDecimal monto) {}
    record NotaCredito(String tipoOriginal, String serieOriginal, String correlativoOriginal, String codigo, String motivo) {}
    record Traslado(String modalidad, String fecha, String ubigeoPartida, String ubigeoLlegada,
                    String direccionLlegada, BigDecimal peso, Integer bultos,
                    Transportista transportista, Conductor conductor, String placa, NotaCredito referencia) {}
    record Transportista(String ruc, String denominacion, String registroMtc, String autorizacion, String entidadAutorizadora) {}
    record Conductor(String dni, String nombres, String apellidos, String licencia) {}
    record PlanEmision(String serie, long ultimoCorrelativo, String anexo, LocalDate fechaEmision) {}
    record Solicitud(UUID id, UUID sedeId, String tipo, Datos datos, String idExterno,
                     String serie, String correlativo, LocalDate fechaEmision, String anexo) {
        public Solicitud(UUID id, UUID sedeId, String tipo, Datos datos, String idExterno) {
            this(id, sedeId, tipo, datos, idExterno, null, null, null, null);
        }
    }
    record Evidencia(String formato, String nombre, String tipo, byte[] contenido) {}
    record Resultado(Estado estado, String mensaje, String codigo, String idExterno, String serie,
                     String correlativo, LocalDate fechaEmision, List<Evidencia> evidencias, String hash) {
        public Resultado(Estado estado, String mensaje, String codigo, String idExterno, String serie,
                         String correlativo, LocalDate fechaEmision, List<Evidencia> evidencias) {
            this(estado, mensaje, codigo, idExterno, serie, correlativo, fechaEmision, evidencias, null);
        }
        public Resultado {
            evidencias = evidencias == null ? List.of() : List.copyOf(evidencias);
        }
    }

    enum Estado { INCIERTO, ACEPTADO, CON_OBSERVACION, RECHAZADO }
}
