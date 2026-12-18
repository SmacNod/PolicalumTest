package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

import com.policalum.erp.application.dto.response.EmpresaResponseDTO;
import com.policalum.erp.application.service.ConfiguracionService;
import com.policalum.erp.application.service.SunatFacturacionClient;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.domain.model.Venta;
import com.policalum.erp.infrastructure.repository.VentaRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
class FacturacionElectronicaServiceImplTest {
    @Mock VentaRepository ventaRepository;
    @Mock ConfiguracionService configuracionService;
    @Mock SunatFacturacionClient sunat;
    @InjectMocks FacturacionElectronicaServiceImpl service;

    @Test
    void panel_incluyeTipoYFechaRealDelComprobante() throws ReflectiveOperationException {
        LocalDateTime fechaRegistro = LocalDateTime.of(2026, 12, 17, 15, 30);
        Venta venta = new Venta();
        venta.setSerieCorrelativo("F001-000000812");
        venta.setTipoComprobante(TipoComprobante.FACTURA);
        venta.setCreatedAt(fechaRegistro);
        venta.setTotal(new BigDecimal("1250.00"));

        when(configuracionService.obtenerEmpresa()).thenReturn(new EmpresaResponseDTO(
                "20123456789", "POLICALUM", null, null, null, null, null, null, true, null, null));
        when(sunat.enlace()).thenReturn(new SunatFacturacionClient.EnlaceSunat("PENDIENTE", "API pendiente"));
        when(ventaRepository.contarPorTipoComprobante(isNull())).thenReturn(List.of());
        when(ventaRepository.contarPorEstadoSunat(isNull())).thenReturn(List.of());
        when(ventaRepository.recientesParaSunat(isNull(), any(Pageable.class))).thenReturn(List.of(venta));
        when(ventaRepository.recientesPorTipoParaSunat(isNull(), eq(TipoComprobante.FACTURA), any(Pageable.class)))
                .thenReturn(List.of(venta));
        when(ventaRepository.recientesPorTipoParaSunat(isNull(), eq(TipoComprobante.BOLETA), any(Pageable.class)))
                .thenReturn(List.of());

        var panel = service.panel(null);
        var comprobante = panel.historial().get(0);
        Map<String, Object> campos = new HashMap<>();
        for (var componente : comprobante.getClass().getRecordComponents()) {
            campos.put(componente.getName(), componente.getAccessor().invoke(comprobante));
        }

        assertThat(campos)
                .containsEntry("tipoComprobante", TipoComprobante.FACTURA)
                .containsEntry("fechaRegistro", fechaRegistro);
        assertThat(panel.ultimaFactura()).isEqualTo(comprobante);
        assertThat(panel.ultimaBoleta()).isNull();
    }
}
