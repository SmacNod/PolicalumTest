package com.policalum.erp.application.dto.request;

import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import jakarta.validation.constraints.NotNull;

public record CambioEstadoPedidoWebRequest(@NotNull EstadoPedidoWeb estado) {}
