package com.policalum.erp.application.service;

import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import java.util.UUID;
import java.time.LocalDate;
import java.math.BigDecimal;

public interface FacturacionElectronicaService {
    FacturacionElectronicaPanelDTO panel(String email, UUID sedeId);
    EstadoPos estadoPos(String email, UUID sedeId);
    record EstadoPos(UUID sedeId, String ruc, String ambiente, String estado, String mensaje) {}
    Comprobante emitir(String email, UUID ventaId);
    Comprobante regularizarVenta(String email, UUID ventaId, String motivo);
    Comprobante emitirAnticipo(String email, UUID pagoId);
    Comprobante regularizarAnticipo(String email, UUID pagoId, String motivo);
    Comprobante emitirNotaAnticipo(String email, UUID pagoId);
    Comprobante emitirNota(String email, UUID ventaId, UUID devolucionId);
    CorreccionFiscal emitirCorreccionAnticipos(String email, UUID ventaId, UUID devolucionId);
    Comprobante emitirGuia(String email, GuiaSolicitud solicitud);
    Comprobante consultar(String email, UUID id);
    Archivo evidencia(String email, UUID id, String formato);

    record CorreccionFiscal(BigDecimal monto, BigDecimal montoAceptado, boolean completada,
                            java.util.List<Comprobante> documentos) {}
    record Archivo(String nombre, String tipo, byte[] contenido) {}
    record GuiaSolicitud(@jakarta.validation.constraints.NotNull UUID despachoId,
                         @jakarta.validation.constraints.NotBlank String modalidad,
                         @jakarta.validation.constraints.NotNull LocalDate fecha, String ubigeoPartida,
                         String ubigeoLlegada, @jakarta.validation.constraints.Positive BigDecimal peso,
                         @jakarta.validation.constraints.Positive Integer bultos,
                         SunatFacturacionClient.Transportista transportista, SunatFacturacionClient.Conductor conductor,
                         String placa) {}
}
