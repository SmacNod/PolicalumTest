package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class ConfiguracionFiscalTest {
    @Test
    void soportaRucDiezYVeinteSinHabilitarEmision() {
        UUID sede10 = UUID.randomUUID();
        UUID sede20 = UUID.randomUUID();
        MockEnvironment ambiente = new MockEnvironment();
        configurar(ambiente, sede10, "10000000006");
        configurar(ambiente, sede20, "20000000001");
        var configuracion = new ConfiguracionFiscal(ambiente);
        assertThat(configuracion.habilitada()).isFalse();
        assertThat(configuracion.emisores()).containsOnlyKeys(sede10, sede20);
    }

    @Test
    void rechazaRucConDigitoIncorrecto() {
        MockEnvironment ambiente = new MockEnvironment();
        configurar(ambiente, UUID.randomUUID(), "10000000000");
        assertThatThrownBy(() -> new ConfiguracionFiscal(ambiente)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void proveedorPendienteNoPermiteOperar() {
        var proveedor = new SunatFacturacionClientPendiente();
        assertThat(proveedor.disponible()).isFalse();
        assertThatThrownBy(() -> proveedor.emitir(null)).isInstanceOf(IllegalStateException.class);
    }

    private static void configurar(MockEnvironment ambiente, UUID sede, String ruc) {
        String prefijo = "app.facturacion.emisores." + sede + ".";
        ambiente.setProperty(prefijo + "ruc", ruc);
        ambiente.setProperty(prefijo + "razon-social", "Emisor IT");
        ambiente.setProperty(prefijo + "direccion-fiscal", "Dirección IT");
        ambiente.setProperty(prefijo + "ubigeo", "150101");
    }
}
