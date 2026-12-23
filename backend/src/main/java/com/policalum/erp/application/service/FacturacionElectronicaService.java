package com.policalum.erp.application.service;

import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import java.util.UUID;
import java.time.LocalDate;
import java.math.BigDecimal;

public interface FacturacionElectronicaService {
    FacturacionElectronicaPanelDTO panel(String email, UUID sedeId);
    EstadoPos estadoPos(String email, UUID sedeId);
    ResumenVentaFiscal resumenVenta(UUID ventaId, UUID sedeId);
    record ResumenVentaFiscal(String estado, String ruc, String ambiente) {}
    record EstadoPos(UUID sedeId, String ruc, String ambiente, String estado, String mensaje) {}
    Comprobante emitir(String email, UUID ventaId);
    Comprobante regularizarVenta(String email, UUID ventaId, String motivo);
    Comprobante emitirAnticipo(String email, UUID pagoId);
    Comprobante regularizarAnticipo(String email, UUID pagoId, String motivo);
    Comprobante emitirNotaAnticipo(String email, UUID pagoId);
    Comprobante emitirNota(String email, UUID ventaId, UUID devolucionId);
    Comprobante emitirNotaDebito(String email, UUID ventaOriginalId, UUID ventaCargoId, String motivo);
    java.util.List<ResumenDiarioLinea> resumenDiario(String email, UUID sedeId, LocalDate fecha);
    record ResumenDiarioLinea(UUID documentoId, String tipo, String serie, String correlativo,
                              String estado, String receptor, String documento, BigDecimal neto,
                              BigDecimal igv, BigDecimal montoFiscal, String ambiente) {}
    Comprobante emitirBajaBoleta(String email, UUID ventaId, String motivo, boolean noOtorgada);
    Comprobante emitirBajaFactura(String email, UUID ventaId, String motivo, boolean noOtorgada);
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
                         String placa, java.util.List<LineaGuiaSolicitud> lineas, DestinatarioGuia destinatario) {
        public GuiaSolicitud(UUID despachoId, String modalidad, LocalDate fecha, String ubigeoPartida,
                             String ubigeoLlegada, BigDecimal peso, Integer bultos,
                             SunatFacturacionClient.Transportista transportista, SunatFacturacionClient.Conductor conductor,
                             String placa) {
            this(despachoId, modalidad, fecha, ubigeoPartida, ubigeoLlegada, peso, bultos,
                    transportista, conductor, placa, null, null);
        }
    }
    record LineaGuiaSolicitud(UUID detalleVentaId, BigDecimal cantidad) {}
    record DestinatarioGuia(String nombre, String tipoDocumento, String documento) {}
}
