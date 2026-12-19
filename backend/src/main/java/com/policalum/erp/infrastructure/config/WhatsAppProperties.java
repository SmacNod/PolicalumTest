package com.policalum.erp.infrastructure.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "policalum.whatsapp")
@Getter @Setter
public class WhatsAppProperties {
    private boolean enabled;
    private String apiVersion = "v23.0";
    private String graphUrl = "https://graph.facebook.com";
    private String phoneNumberId;
    private String accessToken;
    private String verifyToken;
    private String appSecret;
    private String templateQuoteReceived;
    private String templateOrderCreated;
    private String templatePaymentConfirmed;
    private String templateOrderStatus;
    private String templateLanguage = "es_PE";
}
