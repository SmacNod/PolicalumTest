package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.policalum.erp.application.service.KardexService;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.domain.enums.EstadoInventarioPedido;
import com.policalum.erp.domain.enums.EstadoDespachoPedido;
import com.policalum.erp.domain.enums.EstadoComprobantePedido;
import com.policalum.erp.domain.model.Cliente;
import com.policalum.erp.domain.model.Sede;
import com.policalum.erp.domain.model.ReservaPedido;
import com.policalum.erp.domain.model.PedidoWeb;
import com.policalum.erp.infrastructure.repository.CatalogoFraccionRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import com.policalum.erp.infrastructure.repository.ReservaPedidoRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PedidoWebOperacionServiceTest {
    @Mock PedidoWebRepository pedidos;
    @Mock com.policalum.erp.infrastructure.repository.UserRepository usuarios;
    @Mock ReservaPedidoRepository reservas;
    @Mock CatalogoFraccionRepository fracciones;
    @Mock KardexService kardex;
    @Mock EventoNegocioService eventos;
    @Mock com.policalum.erp.application.service.VentaService ventas;
    @Mock com.policalum.erp.infrastructure.repository.VentaRepository ventaRepository;
    @Mock com.policalum.erp.infrastructure.repository.DetalleVentaRepository detallesVenta;
    @Mock com.policalum.erp.infrastructure.repository.DetallePedidoWebRepository detallesPedido;
    @Mock com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository pagos;
    @InjectMocks PedidoWebOperacionService servicio;

    @org.junit.jupiter.api.BeforeEach
    void autenticar() {
        var auth = org.mockito.Mockito.mock(org.springframework.security.core.Authentication.class);
        when(auth.isAuthenticated()).thenReturn(true);
        when(auth.getName()).thenReturn("admin@test.invalid");
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(auth);
        when(usuarios.findByEmailAndActivoTrue("admin@test.invalid")).thenReturn(Optional.of(
                com.policalum.erp.domain.model.User.builder().rol(com.policalum.erp.domain.model.Rol.builder()
                        .nombre(com.policalum.erp.domain.enums.RolNombre.ROLE_ADMIN).build()).build()));
    }

    @org.junit.jupiter.api.AfterEach
    void limpiar() { org.springframework.security.core.context.SecurityContextHolder.clearContext(); }

    @Test
    void noDescuentaInventarioSinPagoConfirmado() {
        UUID id = UUID.randomUUID();
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(PedidoWeb.builder()
                .id(id).estadoPago(EstadoPagoPedido.PROCESANDO).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).build()));

        assertThatThrownBy(() -> servicio.iniciarPreparacion(id))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("pago aprobado");
        verify(kardex, never()).registrarMovimiento(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void noCancelaPedidoConPagoIncierto() {
        UUID id = UUID.randomUUID();
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(PedidoWeb.builder().id(id)
                .estadoPago(EstadoPagoPedido.PROCESANDO).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).build()));
        assertThatThrownBy(() -> servicio.cambiarEstado(id, EstadoPedidoWeb.CANCELADO))
                .hasMessageContaining("verificarse");
        org.mockito.Mockito.verifyNoInteractions(reservas, kardex);
    }

    @Test
    void cancelarSinPagoLiberaReservaSinMoverKardex() {
        UUID id = UUID.randomUUID();
        PedidoWeb pedido = PedidoWeb.builder().id(id).numero("PC-prueba").cliente(Cliente.builder().id(UUID.randomUUID()).nombre("QA").build())
                .sede(Sede.builder().id(UUID.randomUUID()).build()).estadoPago(EstadoPagoPedido.PENDIENTE)
                .estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).estadoInventario(EstadoInventarioPedido.RESERVADO)
                .estadoDespacho(EstadoDespachoPedido.PENDIENTE).estadoComprobante(EstadoComprobantePedido.PENDIENTE).build();
        ReservaPedido reserva = ReservaPedido.builder().estado("ACTIVA").build();
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(reservas.findByPedidoIdAndEstado(id, "ACTIVA")).thenReturn(java.util.List.of(reserva));
        when(pedidos.save(pedido)).thenReturn(pedido);
        var resultado = servicio.cambiarEstado(id, EstadoPedidoWeb.CANCELADO);
        org.assertj.core.api.Assertions.assertThat(resultado.estadoPedido()).isEqualTo("CANCELADO");
        org.assertj.core.api.Assertions.assertThat(reserva.getEstado()).isEqualTo("LIBERADA");
        org.mockito.Mockito.verifyNoInteractions(kardex);
    }

    @Test
    void registrarVentaFiscalNoMueveReservasNiKardex() {
        UUID id = UUID.randomUUID(), ventaId = UUID.randomUUID();
        var pedido = PedidoWeb.builder().id(id).estadoPago(EstadoPagoPedido.APROBADO)
                .estadoPedido(EstadoPedidoWeb.CONFIRMADO).estadoComprobante(EstadoComprobantePedido.PENDIENTE).build();
        var pago = com.policalum.erp.domain.model.PagoPedidoWeb.builder().pedido(pedido).estado(EstadoPagoPedido.APROBADO).build();
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(pagos.findByPedidoIdAndEstado(id, EstadoPagoPedido.APROBADO)).thenReturn(java.util.List.of(pago));
        when(detallesPedido.findByPedidoId(id)).thenReturn(java.util.List.of());
        when(ventas.registrarPedidoWeb(pedido, java.util.List.of(), pago, com.policalum.erp.domain.enums.TipoComprobante.BOLETA, null)).thenReturn(ventaId);
        org.assertj.core.api.Assertions.assertThat(servicio.registrarVentaFiscal(id, com.policalum.erp.domain.enums.TipoComprobante.BOLETA, null)).isEqualTo(ventaId);
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoComprobante()).isEqualTo(EstadoComprobantePedido.GENERADO);
        org.mockito.Mockito.verifyNoInteractions(reservas, kardex);
    }
}
