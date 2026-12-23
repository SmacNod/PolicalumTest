package com.policalum.erp.application.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PlazoEmisionFiscalTest {
    private final LocalDate hoy = LocalDate.of(2027, 1, 1);
    private final ZoneId lima = ZoneId.of("America/Lima");

    @Test
    void distingueOportunidadDeEmisionYPlazosDeRemision() {
        assertThat(PlazoEmisionFiscal.evaluar(hoy.atTime(23, 59), lima, hoy).estado()).isEqualTo(PlazoEmisionFiscal.Estado.EN_PLAZO);
        assertThat(PlazoEmisionFiscal.evaluar(hoy.minusDays(1).atTime(23, 59), lima, hoy).estado()).isEqualTo(PlazoEmisionFiscal.Estado.VENCIDO);
        assertThat(PlazoEmisionFiscal.evaluar(hoy.plusDays(1).atStartOfDay(), lima, hoy).estado()).isEqualTo(PlazoEmisionFiscal.Estado.FECHA_FUTURA);
        assertThat(PlazoEmisionFiscal.evaluar(null, lima, hoy).estado()).isEqualTo(PlazoEmisionFiscal.Estado.SIN_FECHA);
        assertThat(PlazoEmisionFiscal.limiteRemisionIndividual("FACTURA", hoy)).isEqualTo(hoy.plusDays(3));
        assertThat(PlazoEmisionFiscal.limiteRemisionIndividual("BOLETA", hoy)).isEqualTo(hoy.plusDays(5));
        assertThat(PlazoEmisionFiscal.limiteRemisionIndividual("GUIA_REMISION", hoy)).isNull();
        assertThat(PlazoEmisionFiscal.limiteRemisionIndividual("NOTA_CREDITO", hoy, "FACTURA")).isEqualTo(hoy.plusDays(3));
        assertThat(PlazoEmisionFiscal.limiteRemisionIndividual("NOTA_CREDITO", hoy, "BOLETA")).isEqualTo(hoy.plusDays(5));
    }

    @Test
    void usaFechaPeruanaAunqueElServidorRegistreEnUtc() {
        var evaluacion = PlazoEmisionFiscal.evaluar(LocalDateTime.of(2027, 1, 1, 3, 30), ZoneId.of("UTC"), hoy);
        assertThat(evaluacion.fechaOperacion()).isEqualTo(hoy.minusDays(1));
        assertThat(evaluacion.estado()).isEqualTo(PlazoEmisionFiscal.Estado.VENCIDO);
    }
}
