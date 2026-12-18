package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.service.SunatFacturacionClient;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
@Profile("fiscal-piloto & !prod")
public class SunatFacturacionSimulador implements SunatFacturacionClient {
    private final Map<UUID, Emisor> emisores;

    public SunatFacturacionSimulador(Environment environment) {
        emisores = Map.copyOf(Binder.get(environment)
                .bind("app.facturacion.piloto.emisores", Bindable.mapOf(UUID.class, Emisor.class))
                .orElse(Map.of()));
        if (emisores.values().stream().anyMatch(emisor -> emisor.ruc() == null
                || !emisor.ruc().matches("(10|20)[0-9]{9}")
                || emisor.razonSocial() == null || emisor.razonSocial().isBlank()
                || emisor.razonSocial().length() > 200)) {
            throw new IllegalArgumentException("Cada sede piloto requiere RUC de 11 dígitos y razón social ficticia.");
        }
    }

    @Override
    public Map<UUID, Emisor> emisores() { return emisores; }

    @Override
    public Resultado emitir(Solicitud solicitud) { return resolver(solicitud, false); }

    @Override
    public Resultado consultar(Solicitud solicitud) { return resolver(solicitud, true); }

    private Resultado resolver(Solicitud solicitud, boolean consulta) {
        return switch (solicitud.escenario()) {
            case ACEPTACION -> new Resultado(Estado.ACEPTADO, "Aceptación simulada.");
            case OBSERVACION -> new Resultado(Estado.CON_OBSERVACION, "Aceptado con una observación simulada.");
            case RECHAZO -> new Resultado(Estado.RECHAZADO, "Rechazo simulado. No se reenvió el documento.");
            case RESPUESTA_PERDIDA -> consulta
                    ? new Resultado(Estado.ACEPTADO, "La consulta recuperó la aceptación simulada del mismo envío.")
                    : new Resultado(Estado.INCIERTO, "Respuesta perdida simulada. Consulta el envío antes de tomar otra acción.");
        };
    }
}
