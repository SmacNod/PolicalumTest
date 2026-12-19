package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

public record ReglaCoberturaRequest(
        @NotNull UUID productoId,
        @NotNull @Min(100) @Max(30000) Integer largoMm,
        @NotNull @Min(100) @Max(10000) Integer anchoMm,
        @NotNull @Min(0) @Max(1000) Integer traslapeMm,
        @NotNull @DecimalMin("0") @DecimalMax("50") BigDecimal mermaPorcentaje,
        @Size(max = 80) String orientaciones,
        @NotNull Boolean activo
) {}
