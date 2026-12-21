package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record ClientePerfilFiscalRequest(
        @NotBlank @Pattern(regexp = "DNI|RUC|CE|PASAPORTE") String tipoDocumento,
        @NotBlank @Size(max = 20) String numeroDocumento,
        @Size(max = 255) String direccion,
        @Pattern(regexp = "^[0-9+()\\- ]{6,20}$") String telefono
) {}
