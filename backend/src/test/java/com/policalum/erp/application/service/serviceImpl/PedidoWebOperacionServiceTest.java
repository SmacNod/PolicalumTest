package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.policalum.erp.application.service.KardexService;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.enums.EstadoPedidoWeb;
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
    @Mock ReservaPedidoRepository reservas;
    @Mock CatalogoFraccionRepository fracciones;
    @Mock KardexService kardex;
    @Mock EventoNegocioService eventos;
    @InjectMocks PedidoWebOperacionService servicio;

    @Test
    void noDescuentaInventarioSinPagoConfirmado() {
        UUID id = UUID.randomUUID();
        when(pedidos.findById(id)).thenReturn(Optional.of(PedidoWeb.builder()
                .id(id).estadoPago(EstadoPagoPedido.PROCESANDO).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).build()));

        assertThatThrownBy(() -> servicio.iniciarPreparacion(id))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("pago aprobado");
        verify(kardex, never()).registrarMovimiento(org.mockito.ArgumentMatchers.any());
    }
}
