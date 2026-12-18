package com.policalum.erp.application.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import com.policalum.erp.domain.enums.TipoComprobante;

public record FacturacionElectronicaPanelDTO(
        String ruc,
        boolean rucEmpresa20,
        String razonSocial,
        String enlaceCodigo,
        String enlaceMensaje,
        long boletas,
        long facturas,
        long notasCredito,
        long aceptados,
        long conObservacion,
        long rechazados,
        List<ComprobanteSunatDTO> historial,
        ComprobanteSunatDTO ultimaFactura,
        ComprobanteSunatDTO ultimaBoleta
) {
    public record ComprobanteSunatDTO(
            String serie,
            String documentoCliente,
            String estadoCdr,
            BigDecimal monto,
            TipoComprobante tipoComprobante,
            LocalDateTime fechaRegistro
    ) {}
}
