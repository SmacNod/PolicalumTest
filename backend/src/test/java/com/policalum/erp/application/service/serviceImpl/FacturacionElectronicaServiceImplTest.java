package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import org.springframework.web.server.ResponseStatusException;

import com.policalum.erp.application.service.SunatFacturacionClient;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.repository.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;

@ExtendWith(MockitoExtension.class)
class FacturacionElectronicaServiceImplTest {
    @Mock VentaRepository ventaRepository;
    @Mock UserRepository usuarios;
    @Mock SunatFacturacionClient proveedor;
    @Mock JdbcTemplate jdbc;
    @Mock ConfiguracionFiscal configuracion;
    @InjectMocks FacturacionElectronicaServiceImpl service;

    @Test
    void panelMuestraVentasLocalesAunqueElProveedorEsteDeshabilitado() {
        UUID sedeId = UUID.randomUUID();
        Sede sede = new Sede();
        sede.setId(sedeId);
        User usuario = new User();
        usuario.setSede(sede);
        when(usuarios.findByEmailAndActivoTrue("usuario")).thenReturn(Optional.of(usuario));
        LocalDateTime fecha = LocalDateTime.of(2026, 12, 17, 15, 30);
        Venta venta = new Venta();
        venta.setSerieCorrelativo("F001-000000812");
        venta.setTipoComprobante(TipoComprobante.FACTURA);
        venta.setCreatedAt(fecha);
        venta.setTotal(new BigDecimal("1250.00"));
        when(ventaRepository.recientesParaSunat(eq(sedeId), any(Pageable.class))).thenReturn(List.of(venta));
        when(ventaRepository.recientesPorTipoParaSunat(eq(sedeId), eq(TipoComprobante.FACTURA), any(Pageable.class)))
                .thenReturn(List.of(venta));

        var panel = service.panel("usuario", null);
        var resumen = panel.resumenLocal();
        assertThat(panel.habilitada()).isFalse();
        assertThat(resumen.historial()).hasSize(1);
        assertThat(resumen.ultimaFactura()).isEqualTo(resumen.historial().get(0));
        assertThat(resumen.ultimaFactura().fechaRegistro()).isEqualTo(fecha);
        assertThat(resumen.ultimaFactura().tipoComprobante()).isEqualTo(TipoComprobante.FACTURA);
        assertThat(resumen.ultimaFactura().estadoRegistro()).isEqualTo("LOCAL");
        assertThat(resumen.ultimaBoleta()).isNull();
        verifyNoInteractions(proveedor);
    }

    @Test
    void emisionSinProveedorDevuelveServicioNoDisponible() {
        assertThatThrownBy(() -> service.emitir("usuario", UUID.randomUUID()))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode().value()).isEqualTo(503));
        verifyNoInteractions(jdbc, proveedor, ventaRepository);
    }
}
