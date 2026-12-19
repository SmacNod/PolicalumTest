package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.model.EventoNegocio;
import com.policalum.erp.domain.model.WhatsAppMensaje;
import com.policalum.erp.infrastructure.config.WhatsAppProperties;
import com.policalum.erp.infrastructure.repository.EventoNegocioRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import com.policalum.erp.infrastructure.repository.CotizacionRepository;
import com.policalum.erp.infrastructure.repository.WhatsAppMensajeRepository;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

@Service
@RequiredArgsConstructor
@Slf4j
public class WhatsAppBusinessService {
    private final WhatsAppProperties properties;
    private final EventoNegocioRepository eventos;
    private final PedidoWebRepository pedidos;
    private final CotizacionRepository cotizaciones;
    private final WhatsAppMensajeRepository mensajes;
    private final RestClient.Builder restClient;
    private final ObjectMapper json = new ObjectMapper();

    @Scheduled(fixedDelay = 15000, initialDelay = 30000)
    @Transactional
    public void procesarPendientes() {
        if (!properties.isEnabled()) return;
        for (EventoNegocio evento : eventos.findTop100ByEstadoInOrderByCreatedAtAsc(List.of("PENDIENTE", "REINTENTANDO"))) {
            if (evento.getIntentos() >= 8) {
                evento.setEstado("FALLIDO");
                continue;
            }
            if (!soportado(evento.getTipo())) continue;
            try {
                enviar(evento);
                evento.setUltimoError(null);
            } catch (Exception ex) {
                evento.setEstado("REINTENTANDO");
                evento.setIntentos(evento.getIntentos() + 1);
                evento.setUltimoError(abreviar(ex.getMessage()));
            }
        }
    }

    private void enviar(EventoNegocio evento) {
        WhatsAppMensaje existente = mensajes.findByEventoId(evento.getId()).orElse(null);
        if (existente != null && List.of("ENVIADO", "ENTREGADO", "LEIDO").contains(existente.getEstado())) return;
        String telefono;
        String referencia;
        if (evento.getTipo().startsWith("QUOTE_")) {
            var cotizacion = cotizaciones.findById(evento.getReferenciaId())
                    .orElseThrow(() -> new IllegalStateException("Cotización del evento no encontrada"));
            telefono = cotizacion.getCliente().getCelular().replaceAll("[^0-9]", "");
            referencia = cotizacion.getId().toString();
        } else {
            var pedido = pedidos.findById(evento.getReferenciaId())
                    .orElseThrow(() -> new IllegalStateException("Pedido del evento no encontrado"));
            telefono = pedido.getCliente().getCelular().replaceAll("[^0-9]", "");
            referencia = pedido.getNumero();
        }
        String plantilla = plantilla(evento.getTipo());
        Map<String, Object> template = new LinkedHashMap<>();
        template.put("name", plantilla);
        template.put("language", Map.of("code", properties.getTemplateLanguage()));
        template.put("components", List.of(Map.of(
                "type", "body",
                "parameters", List.of(Map.of("type", "text", "text", referencia)))));
        String cuerpo = jsonString(Map.of(
                "messaging_product", "whatsapp",
                "to", telefono.startsWith("51") ? telefono : "51" + telefono,
                "type", "template",
                "template", template));
        String respuesta = restClient.build().post()
                .uri(properties.getGraphUrl() + "/" + properties.getApiVersion() + "/"
                        + properties.getPhoneNumberId() + "/messages")
                .header("Authorization", "Bearer " + properties.getAccessToken())
                .header("Content-Type", "application/json")
                .body(cuerpo).retrieve().body(String.class);
        JsonNode raiz = leer(respuesta);
        String providerId = raiz.at("/messages/0/id").asText(null);
        WhatsAppMensaje mensaje = existente == null ? WhatsAppMensaje.builder().build() : existente;
        mensaje.setEvento(evento);
        mensaje.setTelefono(telefono);
        mensaje.setPlantilla(plantilla);
        mensaje.setEstado("ENVIADO");
        mensaje.setProviderId(providerId);
        mensaje.setIntentos(mensaje.getIntentos() == null ? 1 : mensaje.getIntentos() + 1);
        mensaje.setUltimoError(null);
        mensaje.setCreatedAt(mensaje.getCreatedAt() == null ? LocalDateTime.now() : mensaje.getCreatedAt());
        mensaje.setUpdatedAt(LocalDateTime.now());
        mensajes.save(mensaje);
    }

    private boolean soportado(String tipo) {
        return List.of("QUOTE_CREATED", "QUOTE_ACCEPTED", "QUOTE_REJECTED", "ORDER_CREATED",
                "PAYMENT_CONFIRMED", "ORDER_PREPARATION_STARTED", "ORDER_READY",
                "DELIVERY_IN_TRANSIT", "DELIVERY_COMPLETED").contains(tipo);
    }

    private String plantilla(String tipo) {
        String valor = switch (tipo) {
            case "ORDER_CREATED" -> properties.getTemplateOrderCreated();
            case "PAYMENT_CONFIRMED" -> properties.getTemplatePaymentConfirmed();
            case "ORDER_PREPARATION_STARTED", "ORDER_READY", "DELIVERY_IN_TRANSIT", "DELIVERY_COMPLETED",
                    "QUOTE_ACCEPTED", "QUOTE_REJECTED" -> properties.getTemplateOrderStatus();
            default -> properties.getTemplateQuoteReceived();
        };
        if (valor == null || valor.isBlank()) throw new IllegalStateException("Falta configurar la plantilla WhatsApp para " + tipo);
        if (properties.getPhoneNumberId() == null || properties.getAccessToken() == null) {
            throw new IllegalStateException("WhatsApp Cloud API no está configurado");
        }
        return valor;
    }

    private String jsonString(Object valor) {
        try { return json.writeValueAsString(valor); }
        catch (Exception ex) { throw new IllegalStateException("No se pudo serializar WhatsApp", ex); }
    }

    private JsonNode leer(String valor) {
        try { return json.readTree(valor); }
        catch (Exception ex) { throw new IllegalStateException("Respuesta WhatsApp inválida", ex); }
    }

    private static String abreviar(String valor) {
        return valor == null ? null : valor.substring(0, Math.min(1000, valor.length()));
    }
}
