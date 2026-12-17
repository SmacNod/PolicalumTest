package com.policalum.erp.infrastructure.payment.izipay;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class IzipaySignatureVerifier {

    private static final String HMAC_SHA256 = "HmacSHA256";

    public boolean isValid(String payloadHttp, String claveHash, String signature) {
        if (payloadHttp == null || claveHash == null || claveHash.isBlank() || signature == null || signature.isBlank()) {
            return false;
        }

        final byte[] receivedSignature;
        try {
            receivedSignature = Base64.getDecoder().decode(signature);
        } catch (IllegalArgumentException exception) {
            return false;
        }

        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            mac.init(new SecretKeySpec(claveHash.getBytes(StandardCharsets.UTF_8), HMAC_SHA256));
            byte[] expectedSignature = mac.doFinal(payloadHttp.getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(expectedSignature, receivedSignature);
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("No se pudo inicializar la validación HMAC-SHA256 de Izipay", exception);
        }
    }
}
