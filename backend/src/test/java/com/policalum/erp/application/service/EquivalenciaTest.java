package com.policalum.erp.application.service;
import com.policalum.erp.domain.model.*;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class EquivalenciaTest {
    @Test void devolucionConservaElFactorDeVenta() {
        var p = Producto.builder().id(UUID.randomUUID()).build();
        var f = CatalogoFraccion.builder().producto(p).id(UUID.randomUUID()).nombreFraccion("Cuarto")
                .factorDescuentoKardex(new BigDecimal("0.25")).build();
        var venta = Equivalencia.actual(p, f, new BigDecimal("1.5"), UUID.randomUUID());
        f.setFactorDescuentoKardex(BigDecimal.ONE);
        var retorno = Equivalencia.historica(venta.detalleId(), f, venta.comercial(), venta.factor(), venta.nombre());
        assertEquals(0, new BigDecimal("0.3750").compareTo(retorno.base()));
        assertThrows(IllegalStateException.class, () -> Equivalencia.historica(null, f, BigDecimal.ONE, null, null));
        assertThrows(IllegalArgumentException.class, () -> Equivalencia.actual(Producto.builder().id(UUID.randomUUID()).build(), f, BigDecimal.ONE, null));
    }
    @Test void rechazaPerdidaDePrecisionYDesborde() {
        assertThrows(IllegalArgumentException.class, () -> new Equivalencia(null,null,null,new BigDecimal("0.0001"), new BigDecimal("0.25")));
        assertThrows(IllegalArgumentException.class, () -> Equivalencia.exacto(new BigDecimal("100000000")));
    }
}
