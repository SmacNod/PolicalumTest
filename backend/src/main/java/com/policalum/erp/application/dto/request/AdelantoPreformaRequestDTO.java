package com.policalum.erp.application.dto.request;

import com.policalum.erp.domain.enums.MetodoPago;
import com.policalum.erp.domain.enums.TipoComprobante;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record AdelantoPreformaRequestDTO(
        @NotNull UUID operacionId,
        @NotNull TipoComprobante tipoComprobante,
        @NotNull MetodoPago metodoPago,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal monto,
        @Size(max = 100) String referencia
) { }
