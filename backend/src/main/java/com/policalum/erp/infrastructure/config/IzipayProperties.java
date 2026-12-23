package com.policalum.erp.infrastructure.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "policalum.izipay")
@Getter @Setter
public class IzipayProperties {
    private boolean enabled;
    private boolean refundsEnabled;
    private String refundRuc;
    private String refundUrl;
    private String refundStatusUrl;
    private String merchantCode;
    private String hashKey;
    private String sessionTokenUrl;
    private String orderSearchUrl;
    private String authorization;
    private String publicKeyRsa;
    private String checkoutScript;
    private String webhookUrl;
    private String apiKey;
}
