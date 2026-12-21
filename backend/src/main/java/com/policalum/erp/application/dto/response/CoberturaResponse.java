package com.policalum.erp.application.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

public record CoberturaResponse(
        UUID productoId, String productoNombre, int planchas, int filas, int columnas,
        String orientacion, BigDecimal areaSolicitadaMetros, BigDecimal areaCubiertaMetros,
        BigDecimal mermaEstimadaPorcentaje, BigDecimal subtotalReferencial,
        boolean estimacion
) {}
