package com.policalum.erp.application.service;

import java.util.Map;
import java.util.UUID;

/** Contrato interno. El identificador se conserva entre emisión, consulta y reintentos del cliente. */
public interface SunatFacturacionClient {
    Map<UUID, Emisor> emisores();
    Resultado emitir(Solicitud solicitud);
    Resultado consultar(Solicitud solicitud);

    record Emisor(String ruc, String razonSocial) {}
    record Solicitud(UUID id, UUID sedeId, Emisor emisor, String tipo, String datos, Escenario escenario) {}
    record Resultado(Estado estado, String mensaje) {}

    enum Escenario { ACEPTACION, OBSERVACION, RECHAZO, RESPUESTA_PERDIDA }
    enum Estado { INCIERTO, ACEPTADO, CON_OBSERVACION, RECHAZADO }
}
