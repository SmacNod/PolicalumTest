package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;

import com.policalum.erp.domain.model.ProductoCobertura;
import org.junit.jupiter.api.Test;

class CalculadoraCoberturaServiceTest {
    @Test
    void calculaCantidadSegunDimensionesEfectivasYTraslape() {
        ProductoCobertura regla = ProductoCobertura.builder()
                .largoMm(8000).anchoMm(1050).traslapeMm(50).mermaPorcentaje(java.math.BigDecimal.ZERO).build();

        var resultado = CalculadoraCoberturaService.calcular(6000, 8000, regla);

        assertThat(resultado.orientacion()).isEqualTo("TRANSVERSAL");
        assertThat(resultado.planchas()).isEqualTo(6);
        assertThat(resultado.areaCubiertaMetros()).isGreaterThanOrEqualTo(java.math.BigDecimal.valueOf(48));
    }
}
