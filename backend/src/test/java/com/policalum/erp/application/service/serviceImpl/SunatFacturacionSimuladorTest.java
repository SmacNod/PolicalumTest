package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;

import com.policalum.erp.application.service.SunatFacturacionClient.Escenario;
import com.policalum.erp.application.service.SunatFacturacionClient.Estado;
import com.policalum.erp.application.service.SunatFacturacionClient.Solicitud;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class SunatFacturacionSimuladorTest {
    private final UUID sede = UUID.randomUUID();
    private final MockEnvironment config = new MockEnvironment()
            .withProperty("app.facturacion.piloto.emisores." + sede + ".ruc", "10000000000")
            .withProperty("app.facturacion.piloto.emisores." + sede + ".razon-social", "Emisor de pruebas");
    private final SunatFacturacionSimulador simulador = new SunatFacturacionSimulador(config);

    @Test
    void configuraRucPorSedeYSimulaLosResultados() {
        assertThat(simulador.emisores()).containsOnlyKeys(sede);
        assertThat(simulador.emisores().get(sede).ruc()).isEqualTo("10000000000");
        assertThat(simulador.emitir(solicitud(Escenario.ACEPTACION)).estado()).isEqualTo(Estado.ACEPTADO);
        assertThat(simulador.emitir(solicitud(Escenario.OBSERVACION)).estado()).isEqualTo(Estado.CON_OBSERVACION);
        assertThat(simulador.emitir(solicitud(Escenario.RECHAZO)).estado()).isEqualTo(Estado.RECHAZADO);
    }

    @Test
    void consultarRecuperaElResultadoSinReenviar() {
        var caso = solicitud(Escenario.RESPUESTA_PERDIDA);
        assertThat(simulador.emitir(caso).estado()).isEqualTo(Estado.INCIERTO);
        assertThat(simulador.consultar(caso).estado()).isEqualTo(Estado.ACEPTADO);
    }

    @Test
    void evidenciaXmlDeclaraModoDePruebaYEscapeaElContenido() {
        var archivo = EvidenciaFiscalPiloto.crear("PRUEBA-00000001", "BOLETA", Estado.RECHAZADO,
                "Error de prueba <cliente>", "{}", "cdr");
        assertThat(archivo.nombre()).endsWith("-cdr.xml");
        assertThat(new String(archivo.contenido(), java.nio.charset.StandardCharsets.UTF_8))
                .contains("PRUEBA_SIN_VALIDEZ_TRIBUTARIA", "Error de prueba &lt;cliente&gt;");
    }

    private Solicitud solicitud(Escenario escenario) {
        return new Solicitud(UUID.randomUUID(), sede, simulador.emisores().get(sede), "BOLETA", "{}", escenario);
    }
}
