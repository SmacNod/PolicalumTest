package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.*;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;

@Service
@RequiredArgsConstructor
public class IzipayReembolsoService {
    private final IzipayProperties config;
    private final IzipayCheckoutService checkout;
    private final IzipayWebhookService webhook;
    private final PagoPedidoWebRepository pagos;
    private final PedidoWebRepository pedidos;
    private final ReservaPedidoRepository reservas;
    private final VentaRepository ventas;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaccion;
    private final RestClient.Builder cliente;
    private final ObjectMapper json = new ObjectMapper();

    public record Reembolso(UUID id, UUID pagoId, BigDecimal monto, String motivo, String estado,
                            String transactionId, String refundId) {}
    private record Preparado(Reembolso reembolso, String orden, Map<String, Object> cuerpo, boolean nuevo) {}

    private void exigirConfiguracion() {
        if (!config.isEnabled() || !config.isRefundsEnabled()
                || !"https://api-pw.izipay.pe/refund/v1/Transaction/Refund".equals(config.getRefundUrl())
                || !"https://api-pw.izipay.pe/refund/v1/refunds/status".equals(config.getRefundStatusUrl())
                || !"https://api-pw.izipay.pe/security/v1/Token/Generate".equals(config.getSessionTokenUrl())
                || config.getRefundRuc() == null || !config.getRefundRuc().matches("[0-9]{11}")) {
            throw new IllegalStateException("Los reembolsos Izipay requieren habilitación y credenciales de producción.");
        }
    }

    public Reembolso solicitar(UUID pagoId, UUID operacionId, String motivo) {
        exigirConfiguracion();
        if (operacionId == null || motivo == null || motivo.isBlank() || motivo.length() > 500) {
            throw new IllegalArgumentException("Indique una operación y motivo válido.");
        }
        Preparado preparado = transaccion.execute(status -> {
            var inicial = pagos.findById(pagoId).orElseThrow();
            var pedido = pedidos.findParaActualizar(inicial.getPedido().getId()).orElseThrow();
            var pago = pagos.findParaActualizarByTransactionId(inicial.getTransactionId()).orElseThrow();
            var previo = buscarOpcional(operacionId);
            if (previo != null) {
                if (!previo.pagoId().equals(pagoId) || !previo.motivo().equals(motivo.trim()))
                    throw new IllegalArgumentException("La operación ya fue utilizada.");
                return new Preparado(previo, null, null, false);
            }
            if (!"IZIPAY".equals(pago.getProveedor()) || pedido.getEstadoPago() != EstadoPagoPedido.APROBADO
                    || pago.getEstado() != EstadoPagoPedido.APROBADO || pedido.getEstadoPedido() != EstadoPedidoWeb.CONFIRMADO
                    || pedido.getEstadoInventario() != EstadoInventarioPedido.COMPROMETIDO
                    || pago.getMonto().compareTo(pedido.getTotal()) != 0 || pagos.reembolsoPendiente(pedido.getId())) {
                throw new IllegalStateException("Se requiere un pedido pagado y pendiente de preparación, sin reembolso pendiente.");
            }
            var orden = ordenFirmada(pago.getPayloadRaw());
            String unique = requerido(orden, "uniqueId");
            String autorizacion = requerido(orden, "codeAuth");
            String referencia = requerido(orden, "referenceNumber");
            String transactionId = IzipayCheckoutService.uuidTransaccion();
            Map<String, Object> cuerpo = Map.of("merchantCode", config.getMerchantCode(), "ruc", config.getRefundRuc(),
                    "idUnique", unique, "language", "ESP", "order", Map.of("authorizationCode", autorizacion,
                    "referenceNumber", referencia, "currency", "PEN", "refundAmount", pago.getMonto().setScale(2).toPlainString(),
                    "totalAmount", "", "transactionDate", ""), "card", Map.of("brand", "", "firstSixDigits", "", "lastFourDigits", ""));
            jdbc.update("INSERT INTO reembolsos_izipay(id,pago_id,monto,motivo,estado,transaction_id) VALUES (?,?,?,?,'INCIERTO',?)",
                    operacionId, pagoId, pago.getMonto(), motivo.trim(), transactionId);
            return new Preparado(buscar(operacionId), IzipayCheckoutService.numeroOrdenProveedor(pedido, pago), cuerpo, true);
        });
        if (!preparado.nuevo()) return preparado.reembolso();
        Reembolso r = preparado.reembolso();
        try {
            String token = checkout.generarAutorizacion(r.transactionId(), preparado.orden(), r.monto(), "REFUND");
            JsonNode respuesta = cliente.build().post().uri(config.getRefundUrl())
                    .headers(headers -> headers.setBearerAuth(token)).header("transactionId", r.transactionId())
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON).body(preparado.cuerpo())
                    .retrieve().body(JsonNode.class);
            if (respuesta != null && "00".equals(respuesta.path("code").asText())
                    && config.getMerchantCode().equals(respuesta.at("/response/merchantCode").asText())
                    && config.getRefundRuc().equals(respuesta.at("/response/ruc").asText())) {
                String refundId = respuesta.at("/response/result/refundTransactionId").asText();
                if (!refundId.isBlank()) jdbc.update("UPDATE reembolsos_izipay SET refund_id=?, estado='REGISTRADO', actualizado_en=now() WHERE id=? AND estado='INCIERTO'", refundId, r.id());
            }
        } catch (RuntimeException e) {
            // La solicitud puede haberse procesado. Mantener su identidad y exigir conciliación.
        }
        return buscar(r.id());
    }

    public Reembolso consultar(UUID id) {
        exigirConfiguracion();
        Reembolso r = buscar(id);
        if (!"REGISTRADO".equals(r.estado()) || r.refundId() == null) return r;
        try {
            String orden = transaccion.execute(status -> {
                var pago = pagos.findById(r.pagoId()).orElseThrow();
                return IzipayCheckoutService.numeroOrdenProveedor(pago.getPedido(), pago);
            });
            String transactionId = IzipayCheckoutService.uuidTransaccion();
            String token = checkout.generarAutorizacion(transactionId, orden, r.monto(), "REFUND");
            JsonNode respuesta = cliente.build().get().uri(config.getRefundStatusUrl()
                            + "?merchantCode={comercio}&refundId={reembolso}&language=ESP", config.getMerchantCode(), r.refundId())
                    .headers(headers -> headers.setBearerAuth(token)).header("transactionId", transactionId).retrieve().body(JsonNode.class);
            if (respuesta != null && "00".equals(respuesta.path("code").asText())) {
                JsonNode detalle = respuesta.path("response");
                if ("50".equals(detalle.path("statusCode").asText()) && "AUTORIZADO".equals(detalle.path("statusName").asText())
                        && "00".equals(detalle.path("responseCode").asText())) {
                    transaccion.executeWithoutResult(status -> confirmar(r));
                } else if ("RECHAZADO".equals(detalle.path("statusName").asText())) {
                    jdbc.update("UPDATE reembolsos_izipay SET estado='RECHAZADO', actualizado_en=now() WHERE id=? AND estado='REGISTRADO'", id);
                }
            }
        } catch (RuntimeException e) {
            // Dejar pendiente para una consulta posterior.
        }
        return buscar(id);
    }

    private void confirmar(Reembolso r) {
        var inicial = pagos.findById(r.pagoId()).orElseThrow();
        var pedido = pedidos.findParaActualizar(inicial.getPedido().getId()).orElseThrow();
        var pago = pagos.findParaActualizarByTransactionId(inicial.getTransactionId()).orElseThrow();
        if (!"REGISTRADO".equals(buscar(r.id()).estado())) return;
        if (pedido.getEstadoPedido() != EstadoPedidoWeb.CONFIRMADO) throw new IllegalStateException("El pedido requiere conciliación.");
        reservas.findByPedidoIdAndEstado(pedido.getId(), "ACTIVA").forEach(reserva -> reserva.setEstado("LIBERADA"));
        ventas.findByReferenciaPedidoOnline("pedido:" + pedido.getId()).ifPresent(venta -> venta.setEstado(EstadoVenta.ANULADA));
        pago.setEstado(EstadoPagoPedido.REEMBOLSADO);
        pedido.setEstadoPago(EstadoPagoPedido.REEMBOLSADO);
        pedido.setEstadoPedido(EstadoPedidoWeb.CANCELADO);
        pedido.setEstadoInventario(EstadoInventarioPedido.LIBERADO);
        jdbc.update("UPDATE reembolsos_izipay SET estado='AUTORIZADO', actualizado_en=now() WHERE id=?", r.id());
    }

    private JsonNode ordenFirmada(String raw) {
        try {
            var sobre = json.readTree(raw);
            String payload = sobre.path("payloadHttp").asText();
            webhook.verificarFirma(payload, sobre.path("signature").asText());
            return json.readTree(payload).at("/response/order/0");
        } catch (Exception e) {
            throw new IllegalStateException("La evidencia firmada del pago requiere conciliación.");
        }
    }

    private static String requerido(JsonNode nodo, String campo) {
        String valor = nodo.path(campo).asText();
        if (valor.isBlank()) throw new IllegalStateException("Falta la referencia de Izipay: " + campo);
        return valor;
    }

    public java.util.List<Reembolso> listar(UUID pagoId) {
        return jdbc.query("SELECT id,pago_id,monto,motivo,estado,transaction_id,refund_id FROM reembolsos_izipay WHERE pago_id=? ORDER BY creado_en DESC",
                (rs, i) -> new Reembolso(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getBigDecimal(3),
                        rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7)), pagoId);
    }

    public Reembolso buscar(UUID id) {
        Reembolso r = buscarOpcional(id);
        if (r == null) throw new IllegalArgumentException("Reembolso no encontrado.");
        return r;
    }

    private Reembolso buscarOpcional(UUID id) {
        return jdbc.query("SELECT id,pago_id,monto,motivo,estado,transaction_id,refund_id FROM reembolsos_izipay WHERE id=?",
                (rs, i) -> new Reembolso(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getBigDecimal(3),
                        rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7)), id).stream().findFirst().orElse(null);
    }
}
