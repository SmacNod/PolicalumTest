package com.policalum.erp.application.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Desglose monetario de una operación gravada al 18 %, incluido en el total. */
public record DesgloseIgv(BigDecimal neto, BigDecimal igv) {
    private static final BigDecimal FACTOR = new BigDecimal("1.18");

    public static DesgloseIgv desdeTotal(BigDecimal total) {
        BigDecimal neto = total.divide(FACTOR, 2, RoundingMode.HALF_UP);
        return new DesgloseIgv(neto, total.subtract(neto));
    }

    /** Reconoce el cálculo actual y el histórico que redondeaba el neto a cuatro decimales. */
    public boolean compatible(BigDecimal total, BigDecimal netoHistorico, BigDecimal igvHistorico) {
        if (netoHistorico == null || igvHistorico == null) return false;
        if (neto.compareTo(netoHistorico) == 0 && igv.compareTo(igvHistorico) == 0) return true;
        BigDecimal netoAnterior = total.divide(FACTOR, 4, RoundingMode.HALF_UP);
        return netoAnterior.compareTo(netoHistorico) == 0
                && total.subtract(netoAnterior).setScale(2, RoundingMode.HALF_UP).compareTo(igvHistorico) == 0;
    }
}
