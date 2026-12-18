package com.policalum.erp.infrastructure.payment.izipay;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class IzipaySignatureVerifierTest {

    private final IzipaySignatureVerifier verifier = new IzipaySignatureVerifier();

    @Test
    void acceptsValidHmacForExactUtf8Payload() {
        String payload = "{\"code\":\"00\",\"message\":\"OK\"}";
        String signature = "pEtIqzMVJOPGTgV9ooRm9ZypLNw0j8Rv8I9dHR6i444=";

        assertTrue(verifier.isValid(payload, "test-merchant-hash", signature));
    }

    @Test
    void rejectsTamperedPayload() {
        String payload = "{\"code\":\"00\",\"message\":\"NO\"}";
        String signature = "pEtIqzMVJOPGTgV9ooRm9ZypLNw0j8Rv8I9dHR6i444=";

        assertFalse(verifier.isValid(payload, "test-merchant-hash", signature));
    }

    @Test
    void rejectsMalformedBase64Signature() {
        assertFalse(verifier.isValid("{}", "test-merchant-hash", "not-base64"));
    }
}
