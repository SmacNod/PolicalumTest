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

    record Emisor(String ruc, String razonSocial, String direccionFiscal, String ubigeo) {}
    record Linea(String nombre, String presentacion, BigDecimal cantidad, BigDecimal precioConIgv,
                 BigDecimal neto, BigDecimal tasaIgv, BigDecimal igv, BigDecimal total) {}
    record Datos(Emisor emisor, String sede, String direccionSede,
                 String receptor, String tipoDocumento, String documento, String direccionReceptor,
                 String fechaVenta, String ticket, String moneda, BigDecimal neto, BigDecimal igv,
                 BigDecimal total, List<Linea> lineas) {}
    record Solicitud(UUID id, UUID sedeId, String tipo, Datos datos, String idExterno) {}
    record Evidencia(String formato, String nombre, String tipo, byte[] contenido) {}
    record Resultado(Estado estado, String mensaje, String codigo, String idExterno, String serie,
                     String correlativo, LocalDate fechaEmision, List<Evidencia> evidencias) {
        public Resultado {
            evidencias = evidencias == null ? List.of() : List.copyOf(evidencias);
        }
    }

    enum Estado { INCIERTO, ACEPTADO, CON_OBSERVACION, RECHAZADO }
}
