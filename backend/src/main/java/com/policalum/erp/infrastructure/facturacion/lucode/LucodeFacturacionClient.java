package com.policalum.erp.infrastructure.facturacion.lucode;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.service.SunatFacturacionClient;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.facturacion.proveedor", havingValue = "lucode")
public class LucodeFacturacionClient implements SunatFacturacionClient {
    private static final Logger LOG = LoggerFactory.getLogger(LucodeFacturacionClient.class);
    private static final String DOCUMENTOS = "/api/v3/documents";
    private static final String ESTADO = "/api/v3/status";
    private static final int LIMITE_JSON = 1024 * 1024;
    private static final int LIMITE_ARCHIVO = 16 * 1024 * 1024;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http;
    private final String token;
    private final String ruc;
    private final String ambiente;
    private final URI origen;
    private final boolean perfilCompatible;
    private final boolean anticiposProduccionValidada;
    private final Map<UUID, SedeFiscal> sedes;
    private final Duration timeout;

    @Autowired
    public LucodeFacturacionClient(Environment environment) {
        this(environment, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER).build());
    }

    LucodeFacturacionClient(Environment environment, HttpClient http) {
        this.http = http;
        token = environment.getProperty("app.facturacion.lucode.token", "");
        ruc = environment.getProperty("app.facturacion.lucode.ruc", "");
        ambiente = environment.getProperty("app.facturacion.lucode.ambiente", "SANDBOX").toUpperCase(java.util.Locale.ROOT);
        origen = switch (ambiente) {
            case "SANDBOX" -> URI.create("https://sandbox.apisunat.pe");
            case "PRODUCCION" -> URI.create("https://app.apisunat.pe");
            default -> throw new IllegalArgumentException("Ambiente Lucode inválido.");
        };
        anticiposProduccionValidada = environment.getProperty("app.facturacion.lucode.anticipos-produccion-validada", Boolean.class, false);
        perfilCompatible = environment.acceptsProfiles(Profiles.of("prod")) == "PRODUCCION".equals(ambiente);
        timeout = Duration.ofSeconds(environment.getProperty("app.facturacion.lucode.timeout-segundos", Long.class, 30L));
        if (timeout.isNegative() || timeout.isZero()) throw new IllegalArgumentException("Timeout Lucode inválido.");
        sedes = Map.copyOf(Binder.get(environment)
                .bind("app.facturacion.lucode.sedes", Bindable.mapOf(UUID.class, SedeFiscal.class))
                .orElse(Map.of()));
    }

    @Override public String codigo() { return "lucode"; }
    @Override public String ambiente() { return ambiente; }
    @Override public boolean disponible() {
        return perfilCompatible && !token.isBlank() && ruc.matches("20[0-9]{9}") && !sedes.isEmpty();
    }

    @Override
    public PlanEmision planificar(UUID sedeId, String tipo, Datos datos) {
        exigirEmisor(datos);
        SedeFiscal sede = sedes.get(sedeId);
        if (sede == null) throw new IllegalArgumentException("Configura las series fiscales Lucode de la sede.");
        SerieFiscal serie = switch (tipo) {
            case "FACTURA" -> sede.factura();
            case "BOLETA" -> sede.boleta();
            case "NOTA_CREDITO" -> "FACTURA".equals(datos.nota().tipoOriginal()) ? sede.notaFactura() : sede.notaBoleta();
            case "GUIA_REMISION" -> sede.guia();
            default -> throw new IllegalArgumentException("Tipo de comprobante Lucode no habilitado.");
        };
        String prefijo = switch (tipo) {
            case "FACTURA" -> "F";
            case "BOLETA" -> "B";
            case "NOTA_CREDITO" -> "FACTURA".equals(datos.nota().tipoOriginal()) ? "F" : "B";
            default -> "T";
        };
        if (serie == null || serie.codigo() == null || !serie.codigo().matches(prefijo + "[A-Z0-9]{3}")
                || serie.ultimoCorrelativo() == null || serie.ultimoCorrelativo() < 0
                || serie.ultimoCorrelativo() >= 99_999_999L) {
            throw new IllegalArgumentException("Configura la serie y último correlativo fiscal de " + tipo + ".");
        }
        if (sede.anexo() == null || !sede.anexo().matches("[0-9]{4}")) {
            throw new IllegalArgumentException("Configura el código de establecimiento SUNAT de la sede.");
        }
        return new PlanEmision(serie.codigo(), serie.ultimoCorrelativo(), sede.anexo(),
                LocalDate.now(ZoneId.of("America/Lima")));
    }

    @Override public void validar(Solicitud solicitud) {
        exigirEmisor(solicitud.datos());
        if ("PRODUCCION".equals(ambiente) && !anticiposProduccionValidada
                && (solicitud.datos().anticipo() || !solicitud.datos().anticipos().isEmpty())) {
            throw new IllegalArgumentException("La regularización fiscal de anticipos requiere validación con Lucode en producción.");
        }
        LucodeComprobanteJson.emision(solicitud);
    }

    @Override public Resultado emitir(Solicitud solicitud) {
        validar(solicitud);
        return enviar("GUIA_REMISION".equals(solicitud.tipo()) ? "/api/v3/dispatches" : DOCUMENTOS,
                LucodeComprobanteJson.emision(solicitud), solicitud);
    }

    @Override public Resultado consultar(Solicitud solicitud) {
        exigirEmisor(solicitud.datos());
        return enviar(ESTADO, LucodeComprobanteJson.identidad(solicitud), solicitud);
    }

    private void exigirEmisor(Datos datos) {
        if (!disponible() || datos == null || datos.emisor() == null || !ruc.equals(datos.emisor().ruc())) {
            throw new IllegalArgumentException("El RUC fiscal no coincide con la organización Lucode configurada.");
        }
    }

    private Resultado enviar(String ruta, Map<String, Object> cuerpo, Solicitud solicitud) {
        try {
            HttpRequest request = HttpRequest.newBuilder(origen.resolve(ruta)).timeout(timeout)
                    .header("Authorization", "Bearer " + token).header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(json.writeValueAsBytes(cuerpo))).build();
            HttpResponse<InputStream> respuesta = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = respuesta.body()) {
                if (respuesta.statusCode() != 200) {
                    return incierto(solicitud, "Lucode respondió HTTP " + respuesta.statusCode()
                            + ". Verifica el documento con su identidad fiscal antes de continuar.");
                }
                JsonNode resultado = json.readTree(leer(body, LIMITE_JSON));
                if (resultado == null || !resultado.path("success").asBoolean(false)) {
                    return incierto(solicitud, "Lucode no confirmó el documento. Consulta su estado.");
                }
                return interpretar(resultado.path("payload"), solicitud);
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return incierto(solicitud, "Comunicación interrumpida. Consulta el estado.");
        } catch (IOException ex) {
            LOG.warn("Fallo de comunicación fiscal Lucode para documento {}", solicitud.id());
            return incierto(solicitud, "Respuesta de Lucode no disponible. Consulta el estado.");
        }
    }

    private Resultado interpretar(JsonNode payload, Solicitud solicitud) {
        String estadoRemoto = payload.path("estado").asText("");
        Estado estado = switch (estadoRemoto) {
            case "ACEPTADO" -> Estado.ACEPTADO;
            case "OBSERVADO", "CON_OBSERVACION" -> Estado.CON_OBSERVACION;
            case "RECHAZADO" -> Estado.RECHAZADO;
            default -> Estado.INCIERTO;
        };
        var archivos = new ArrayList<Evidencia>();
        descargar(payload.path("xml"), "xml", solicitud, archivos);
        descargar(payload.path("cdr"), "cdr", solicitud, archivos);
        JsonNode pdf = payload.path("pdf");
        descargar(pdf.hasNonNull("a4") ? pdf.path("a4") : pdf.path("ticket"), "pdf", solicitud, archivos);
        String hash = payload.path("hash").asText(null);
        String mensaje = switch (estado) {
            case ACEPTADO -> "Lucode confirmó el comprobante.";
            case CON_OBSERVACION -> "Lucode informó observaciones.";
            case RECHAZADO -> "Lucode informó un rechazo.";
            case INCIERTO -> "Documento pendiente de confirmación por Lucode.";
        };
        var xml = archivos.stream().filter(archivo -> "xml".equals(archivo.formato())).findFirst();
        boolean coincide = xml.isPresent() && LucodeXmlIdentidad.coincide(xml.get(), solicitud);
        if (!coincide && "SANDBOX".equals(ambiente) && xml.isPresent()) {
            mensaje += " El XML del sandbox es de ejemplo o no coincide con la identidad solicitada; evidencia sin validez tributaria.";
        }
        if (!coincide && "PRODUCCION".equals(ambiente)) {
            archivos.clear();
            if (estado == Estado.ACEPTADO || estado == Estado.CON_OBSERVACION) estado = Estado.INCIERTO;
            mensaje = "Lucode informó " + estadoRemoto + ", pero el XML no está disponible o no coincide con el comprobante. Consulta su estado sin reenviar.";
            hash = null;
        }
        return new Resultado(estado, mensaje, estadoRemoto.isBlank() ? null : estadoRemoto, null,
                solicitud.serie(), solicitud.correlativo(), solicitud.fechaEmision(), archivos, hash);
    }

    private void descargar(JsonNode enlace, String formato, Solicitud solicitud, List<Evidencia> archivos) {
        if (!enlace.isTextual() || enlace.asText().isBlank()) return;
        try {
            URI uri = URI.create(enlace.asText());
            // Los enlaces de descarga son datos externos. Nunca se siguen redirecciones ni se envía el token.
            boolean origenValido = origen.getHost().equals(uri.getHost())
                    || ("PRODUCCION".equals(ambiente) && "apisunat.pe".equals(uri.getHost()));
            if (!"https".equals(uri.getScheme()) || !origenValido
                    || uri.getUserInfo() != null || uri.getPort() != -1 && uri.getPort() != 443) {
                throw new IOException("Origen de evidencia no permitido");
            }
            HttpResponse<InputStream> respuesta = http.send(HttpRequest.newBuilder(uri).timeout(timeout).GET().build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = respuesta.body()) {
                if (respuesta.statusCode() != 200) throw new IOException("Evidencia no disponible");
                byte[] contenido = leer(body, LIMITE_ARCHIVO);
                String tipo = tipoArchivo(formato, contenido);
                String extension = "application/zip".equals(tipo) ? "zip" : formato.equals("pdf") ? "pdf" : "xml";
                String nombre = (formato.equals("cdr") ? "R-" : "") + solicitud.serie() + "-"
                        + solicitud.correlativo() + "." + extension;
                archivos.add(new Evidencia(formato, nombre, tipo, contenido));
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (IOException | IllegalArgumentException ex) {
            LOG.warn("Evidencia {} pendiente de recuperación para documento {}", formato, solicitud.id());
        }
    }

    private static String tipoArchivo(String formato, byte[] bytes) throws IOException {
        if (formato.equals("pdf") && bytes.length >= 5
                && new String(bytes, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-")) {
            return "application/pdf";
        }
        if (!formato.equals("pdf") && bytes.length >= 4 && bytes[0] == 'P' && bytes[1] == 'K') {
            return "application/zip";
        }
        if (!formato.equals("pdf") && bytes.length > 0) {
            String inicio = new String(bytes, 0, Math.min(bytes.length, 256), java.nio.charset.StandardCharsets.UTF_8)
                    .replace("\uFEFF", "").stripLeading();
            if (inicio.startsWith("<?xml") || inicio.matches("(?s)<(?:[A-Za-z0-9_]+:)?(?:Invoice|CreditNote|DespatchAdvice|ApplicationResponse)\\b.*")) {
                return "application/xml";
            }
        }
        throw new IOException("Formato de evidencia inesperado");
    }

    private static byte[] leer(InputStream stream, int limite) throws IOException {
        byte[] bytes = stream.readNBytes(limite + 1);
        if (bytes.length == 0 || bytes.length > limite) throw new IOException("Tamaño de respuesta inválido");
        return bytes;
    }

    private static Resultado incierto(Solicitud solicitud, String mensaje) {
        return new Resultado(Estado.INCIERTO, mensaje, null, null, solicitud.serie(), solicitud.correlativo(),
                solicitud.fechaEmision(), List.of());
    }

    public record SerieFiscal(String codigo, Long ultimoCorrelativo) {}
    public record SedeFiscal(String anexo, SerieFiscal factura, SerieFiscal boleta,
                             SerieFiscal notaFactura, SerieFiscal notaBoleta, SerieFiscal guia) {}
}
