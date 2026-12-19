package com.policalum.erp.application.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record PedidoWebRequest(
        @NotNull UUID sedeId,
        @NotBlank @Pattern(regexp = "RECOJO|DOMICILIO|AGENCIA") String modalidadEntrega,
        @Size(max = 80) String distrito,
        @Size(max = 255) String direccionEntrega,
        @Size(max = 2000) String observaciones,
        @NotEmpty @Valid List<LineaPedidoWeb> lineas
) {
    public record LineaPedidoWeb(
            @NotNull UUID productoId,
            UUID fraccionId,
            @NotNull @DecimalMin("0.0001") BigDecimal cantidad
    ) {}
}
