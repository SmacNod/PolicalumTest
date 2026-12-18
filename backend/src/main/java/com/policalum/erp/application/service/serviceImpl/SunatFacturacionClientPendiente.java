package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.service.SunatFacturacionClient;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!fiscal-piloto | prod")
public class SunatFacturacionClientPendiente implements SunatFacturacionClient {
    @Override
    public Map<UUID, Emisor> emisores() { return Map.of(); }

    @Override
    public Resultado emitir(Solicitud solicitud) {
        throw new IllegalStateException("La emisión fiscal está deshabilitada.");
    }

    @Override
    public Resultado consultar(Solicitud solicitud) {
        throw new IllegalStateException("La consulta fiscal está deshabilitada.");
    }
}
