package com.policalum.erp.infrastructure.facturacion.lucode;

import java.io.InputStream;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Transporte exclusivo de integración: Lucode recibe la petición real antes de perder su respuesta. */
@TestConfiguration(proxyBeanMethods = false)
public class LucodeSandboxTransportePrueba {

    @Bean
    ControlTransporte controlTransporte() {
        return new ControlTransporte();
    }

    @Bean
    @Primary
    LucodeFacturacionClient lucodeConTransporteDePrueba(Environment environment, ControlTransporte control)
            throws Exception {
        if (!"SANDBOX".equals(environment.getProperty("app.facturacion.lucode.ambiente"))) {
            throw new IllegalStateException("La prueba de pérdida de respuesta solo admite Sandbox.");
        }
        HttpClient real = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER).build();
        HttpClient transporte = mock(HttpClient.class);
        when(transporte.send(any(HttpRequest.class), org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any()))
                .thenAnswer(invocacion -> {
                    HttpRequest solicitud = invocacion.getArgument(0);
                    HttpResponse.BodyHandler<InputStream> handler = invocacion.getArgument(1);
                    String ruta = solicitud.uri().getPath();
                    if ("POST".equals(solicitud.method())) {
                        if ("/api/v3/status".equals(ruta)) control.consultas.incrementAndGet();
                        else control.emisiones.incrementAndGet();
                    }
                    HttpResponse<InputStream> respuesta = real.send(solicitud, handler);
                    String pendiente = control.rutaPendiente.get();
                    if ("POST".equals(solicitud.method()) && ruta.equals(pendiente)
                            && control.rutaPendiente.compareAndSet(pendiente, null)) {
                        try (InputStream body = respuesta.body()) {
                            assertThat(respuesta.statusCode()).isEqualTo(200);
                            assertThat(body.read()).isNotEqualTo(-1);
                        }
                        control.perdidas.incrementAndGet();
                        throw new HttpTimeoutException("Pérdida controlada después de recibir la respuesta real de Lucode");
                    }
                    return respuesta;
                });
        return new LucodeFacturacionClient(environment, transporte);
    }

    public static class ControlTransporte {
        private final AtomicReference<String> rutaPendiente = new AtomicReference<>();
        private final AtomicInteger emisiones = new AtomicInteger();
        private final AtomicInteger consultas = new AtomicInteger();
        private final AtomicInteger perdidas = new AtomicInteger();

        public void perderSiguienteRespuesta(String ruta) {
            assertThat(rutaPendiente.compareAndSet(null, ruta)).isTrue();
        }

        public int emisiones() { return emisiones.get(); }
        public int consultas() { return consultas.get(); }
        public int perdidas() { return perdidas.get(); }
    }
}
