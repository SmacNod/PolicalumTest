package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record PedidoDesdeCotizacionRequest(
        @NotBlank @Pattern(regexp = "RECOJO|DOMICILIO|AGENCIA") String modalidadEntrega,
        @Size(max = 80) String distrito,
        @Size(max = 255) String direccionEntrega,
        @Size(max = 2000) String observaciones
) {}
