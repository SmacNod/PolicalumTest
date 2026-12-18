package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.service.SunatFacturacionClient;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.facturacion.proveedor", havingValue = "pendiente", matchIfMissing = true)
public class SunatFacturacionClientPendiente implements SunatFacturacionClient {
    @Override
    public String codigo() { return "pendiente"; }

    @Override
    public boolean disponible() { return false; }

    @Override
    public Resultado emitir(Solicitud solicitud) {
        throw new IllegalStateException("Proveedor fiscal no disponible.");
    }

    @Override
    public Resultado consultar(Solicitud solicitud) {
        throw new IllegalStateException("Proveedor fiscal no disponible.");
    }
}
