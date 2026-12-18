package com.policalum.erp.application.dto.response;

import com.policalum.erp.application.service.SunatFacturacionClient.Estado;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import com.policalum.erp.domain.enums.TipoComprobante;
import java.util.List;
import java.util.UUID;

public record FacturacionElectronicaPanelDTO(
        boolean habilitada,
        String mensaje,
        List<EmisorSede> emisores,
        Totales totales,
        List<Comprobante> historial,
        List<VentaCandidata> ventas,
        ResumenLocal resumenLocal
) {
    public record EmisorSede(UUID sedeId, String sede, String ruc, String razonSocial) {}
    public record Totales(long facturas, long boletas, long aceptados, long conObservacion, long rechazados, long inciertos) {}
    public record Comprobante(UUID id, UUID ventaId, UUID sedeId, String ruc, String tipo, String referencia,
                              Estado estado, String mensaje, BigDecimal monto, List<String> evidencias,
                              String proveedor, String idExterno, String serie, String correlativo,
                              LocalDate fechaEmision, String codigoResultado) {}
    public record ResumenLocal(List<ComprobanteLocal> historial, ComprobanteLocal ultimaFactura, ComprobanteLocal ultimaBoleta) {}
    public record ComprobanteLocal(String serie, TipoComprobante tipoComprobante, LocalDateTime fechaRegistro,
                                  String estadoRegistro, BigDecimal monto) {}
    public record VentaCandidata(UUID id, String referencia, String tipo, BigDecimal monto) {}
}
