package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.infrastructure.config.FileStorageProperties;
import com.policalum.erp.infrastructure.storage.CloudinaryMedioStorage;
import jakarta.validation.ValidationException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;

class CmsMedioServiceTest {

    @TempDir Path directorio;

    @Test
    void conservaRutasLocalesSinConfiguracionCloudinary() throws Exception {
        FileStorageProperties props = new FileStorageProperties();
        props.setBasePath(directorio.toString());
        CmsMedioService servicio = new CmsMedioService(props, new CloudinaryMedioStorage(""));
        byte[] contenido = Files.readAllBytes(Path.of("../sitio_web/public/icons/icon-96x96.png"));
        String ruta = servicio.guardar(new MockMultipartFile("archivo", "foto.png", "image/png", contenido));
        assertTrue(ruta.startsWith("/api/v1/public/medios?ruta=sitio/"));
        try (var entrada = servicio.cargar(ruta.split("ruta=", 2)[1]).getInputStream()) {
            assertArrayEquals(contenido, entrada.readAllBytes());
        }
        assertThrows(ValidationException.class, () -> servicio.guardar(
                new MockMultipartFile("archivo", "malicioso.html", "text/html", contenido)));
    }

    @Test
    void rechazaUnaImagenHtmlRenombradaComoPng() {
        CmsMedioService servicio = new CmsMedioService(new FileStorageProperties(), new CloudinaryMedioStorage(""));
        MockMultipartFile archivo = new MockMultipartFile("archivo", "falso.png", "image/png",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));
        ValidationException error = assertThrows(ValidationException.class, () -> servicio.guardar(archivo));
        assertTrue(error.getMessage().contains("contenido"));
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "CLOUDINARY_LIVE_TEST", matches = "true")
    void subeConsultaYEliminaImagenYVideoReales() throws Exception {
        CloudinaryMedioStorage almacenamiento = new CloudinaryMedioStorage(System.getenv("CLOUDINARY_URL"));
        assertTrue(almacenamiento.disponible());
        CmsMedioService servicio = new CmsMedioService(new FileStorageProperties(), almacenamiento);
        verificarMedio(servicio, almacenamiento, Path.of("../sitio_web/public/icons/icon-96x96.png"), "image/png", false);
        verificarMedio(servicio, almacenamiento, Path.of("../sitio_web/public/videos/espesor.mp4"), "video/mp4", true);
    }

    private void verificarMedio(CmsMedioService servicio, CloudinaryMedioStorage almacenamiento,
                                Path archivo, String mime, boolean video) throws Exception {
        byte[] original = Files.readAllBytes(archivo);
        String ruta = servicio.guardar(new MockMultipartFile("archivo", archivo.getFileName().toString(), mime, original));
        String publicId = URI.create(ruta).getPath().replaceFirst("^.*?/sitio/", "sitio/").replaceFirst("\\.[^.]+$", "");
        try {
            assertTrue(ruta.startsWith("https://"));
            HttpClient cliente = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
            HttpResponse<byte[]> descarga = cliente.send(HttpRequest.newBuilder(URI.create(ruta))
                    .timeout(Duration.ofSeconds(30)).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
            assertEquals(200, descarga.statusCode());
            assertTrue(descarga.headers().firstValue("Content-Type").orElse("").startsWith(mime));
            assertTrue(descarga.body().length > 0);
            assertFalse(Files.exists(directorio.resolve(publicId)));
        } finally {
            almacenamiento.eliminar(publicId, video);
        }
    }
}
