package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record RecuperarClienteRequest(@NotBlank @Email @Size(max = 150) String email) {}
