package com.policalum.erp.application.dto.response;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record IzipayCheckoutResponse(
        UUID pedidoId,
        String transactionId,
        String checkoutScript,
        String authorization,
        String keyRsa,
        Map<String, Object> config
) {}
