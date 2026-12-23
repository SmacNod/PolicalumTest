package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.model.UbigeoCatalogo;

import com.policalum.erp.application.service.SunatFacturacionClient.Emisor;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
public class ConfiguracionFiscal {
    private final boolean habilitada;
    private final boolean correccionesAnticiposProduccionValidada;
    private final Map<UUID, Emisor> emisores;

    public ConfiguracionFiscal(Environment environment) {
        habilitada = environment.getProperty("app.facturacion.habilitada", Boolean.class, false);
        correccionesAnticiposProduccionValidada = environment.getProperty(
                "app.facturacion.correcciones-anticipos-produccion-validada", Boolean.class, false);
        emisores = Map.copyOf(Binder.get(environment)
                .bind("app.facturacion.emisores", Bindable.mapOf(UUID.class, Emisor.class))
                .orElse(Map.of()));
        for (Emisor emisor : emisores.values()) {
            if (emisor.ruc() == null || !emisor.ruc().matches("(10|20)[0-9]{9}")) {
                throw new IllegalArgumentException("El emisor fiscal requiere RUC 10 o RUC 20.");
            }
            ConfiguracionServiceImpl.validarRuc(emisor.ruc());
            if (emisor.razonSocial() == null || emisor.razonSocial().isBlank()
                    || emisor.direccionFiscal() == null || emisor.direccionFiscal().isBlank()
                    || !UbigeoCatalogo.existe(emisor.ubigeo())) {
                throw new IllegalArgumentException("Cada emisor fiscal requiere razón social, dirección fiscal y un ubigeo válido del INEI.");
            }
        }
    }

    public boolean habilitada() { return habilitada; }
    public boolean correccionesAnticiposProduccionValidada() { return correccionesAnticiposProduccionValidada; }
    public Map<UUID, Emisor> emisores() { return emisores; }
}
