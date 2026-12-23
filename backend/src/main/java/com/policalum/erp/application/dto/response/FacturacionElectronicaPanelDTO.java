package com.policalum.erp.application.dto.response;

import com.policalum.erp.application.service.SunatFacturacionClient.Estado;
import com.policalum.erp.application.service.SunatFacturacionClient.Regularizacion;
import com.policalum.erp.application.service.PlazoEmisionFiscal.Evaluacion;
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
        ResumenLocal resumenLocal,
        List<OperacionFiscalCandidata> notas,
        List<OperacionFiscalCandidata> guias,
        List<AnticipoCandidato> anticipos,
        boolean puedeRegularizar,
        List<Comprobante> regularizacionesPendientes,
        List<OperacionFiscalCandidata> bajasBoleta
) {
    public record EmisorSede(UUID sedeId, String sede, String ruc, String razonSocial) {}
    public record Totales(long facturas, long boletas, long aceptados, long conObservacion, long rechazados, long inciertos) {}
    public record Comprobante(UUID id, UUID ventaId, UUID sedeId, String ruc, String tipo, String referencia,
                              Estado estado, String mensaje, BigDecimal monto, List<String> evidencias,
                              String proveedor, String idExterno, String serie, String correlativo,
                              LocalDate fechaEmision, String codigoResultado, String ambiente, String hashFiscal, UUID pagoAnticipoId,
                              LocalDate fechaLimiteRemision, Regularizacion regularizacion) {}
    public record ResumenLocal(List<ComprobanteLocal> historial, ComprobanteLocal ultimaFactura, ComprobanteLocal ultimaBoleta) {}
    public record ComprobanteLocal(String serie, TipoComprobante tipoComprobante, LocalDateTime fechaRegistro,
                                  String estadoRegistro, BigDecimal monto) {}
    public record VentaCandidata(UUID id, String referencia, String tipo, BigDecimal monto, boolean requiereAnticipos, Evaluacion plazo) {}
    public record AnticipoCandidato(UUID id, String referencia, String tipo, BigDecimal monto, Evaluacion plazo) {}
    public record OperacionFiscalCandidata(UUID id, UUID ventaId, String referencia, String tipo,
                                           List<LineaGuia> lineasGuia, boolean requiereDestinatario) {
        public OperacionFiscalCandidata(UUID id, UUID ventaId, String referencia, String tipo) {
            this(id, ventaId, referencia, tipo, List.of(), false);
        }
    }
    public record LineaGuia(UUID detalleVentaId, String nombre, String presentacion, String unidad,
                            BigDecimal cantidadDisponible) {}
}
