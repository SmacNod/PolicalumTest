package com.policalum.erp.infrastructure.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.infrastructure.config.WhatsAppProperties;
import com.policalum.erp.infrastructure.repository.WhatsAppMensajeRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/webhooks/whatsapp")
@RequiredArgsConstructor
public class WhatsAppWebhookController {
    private final WhatsAppProperties properties;
    private final WhatsAppMensajeRepository mensajes;
    private final ObjectMapper json = new ObjectMapper();

    @GetMapping
    public ResponseEntity<String> verificar(@RequestParam("hub.mode") String modo,
                                            @RequestParam("hub.verify_token") String token,
                                            @RequestParam("hub.challenge") String challenge) {
        if ("subscribe".equals(modo) && token.equals(properties.getVerifyToken())) return ResponseEntity.ok(challenge);
        return ResponseEntity.status(403).build();
    }

    @PostMapping
    public ResponseEntity<Void> recibir(@RequestHeader(value = "X-Hub-Signature-256", required = false) String firma,
                                        HttpServletRequest request) throws Exception {
        String cuerpo = new String(request.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        verificarFirma(cuerpo, firma);
        JsonNode raiz = json.readTree(cuerpo);
        for (JsonNode estado : raiz.at("/entry/0/changes/0/value/statuses")) {
            String id = estado.path("id").asText();
            String nuevo = estado.path("status").asText().toUpperCase();
            mensajes.findByProviderId(id).ifPresent(mensaje -> {
                mensaje.setEstado(nuevo);
                mensaje.setUpdatedAt(LocalDateTime.now());
                mensajes.save(mensaje);
            });
        }
        return ResponseEntity.ok().build();
    }

    private void verificarFirma(String cuerpo, String firma) {
        if (properties.getAppSecret() == null || properties.getAppSecret().isBlank()) {
            throw new IllegalStateException("Falta WHATSAPP_APP_SECRET");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.getAppSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] calculado = mac.doFinal(cuerpo.getBytes(StandardCharsets.UTF_8));
            String esperado = "sha256=" + java.util.HexFormat.of().formatHex(calculado);
            if (firma == null || !MessageDigest.isEqual(esperado.getBytes(StandardCharsets.UTF_8),
                    firma.getBytes(StandardCharsets.UTF_8))) throw new IllegalArgumentException("Firma WhatsApp inválida");
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalArgumentException("No se pudo validar la firma WhatsApp", ex);
        }
    }
}
