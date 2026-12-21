package com.policalum.erp.infrastructure.storage;

import com.cloudinary.Cloudinary;
import com.policalum.erp.exception.FileStorageException;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/** Almacenamiento remoto exclusivamente para los medios públicos del sitio. */
@Component
@Slf4j
public class CloudinaryMedioStorage {

    private final Cloudinary cliente;

    public CloudinaryMedioStorage(@Value("${CLOUDINARY_URL:}") String configuracion) {
        if (configuracion.isBlank()) {
            cliente = null;
            return;
        }
        try {
            URI uri = URI.create(configuracion);
            if (!"cloudinary".equals(uri.getScheme()) || uri.getHost() == null
                    || uri.getUserInfo() == null || !uri.getUserInfo().matches("[^:]+:.+")) {
                throw new IllegalArgumentException();
            }
            cliente = new Cloudinary(configuracion);
            cliente.config.timeout = 90;
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException("CLOUDINARY_URL tiene un formato inválido");
        }
    }

    public boolean disponible() {
        return cliente != null;
    }

    public String subir(MultipartFile archivo, String publicId, boolean video) {
        Path temporal = null;
        try (InputStream entrada = archivo.getInputStream()) {
            // El SDK HTTP5 admite File y byte[], no InputStream. Evitar cargar videos completos en memoria.
            temporal = Files.createTempFile("policalum-medio-", ".upload");
            Files.copy(entrada, temporal, StandardCopyOption.REPLACE_EXISTING);
            Map<?, ?> resultado = cliente.uploader().upload(temporal.toFile(), Map.of(
                    "resource_type", video ? "video" : "image",
                    "public_id", publicId,
                    "overwrite", false));
            Object url = resultado.get("secure_url");
            if (!(url instanceof String segura) || !segura.startsWith("https://")) {
                throw new FileStorageException("Cloudinary no devolvió una URL segura");
            }
            return segura;
        } catch (IOException | RuntimeException ex) {
            // Los errores del proveedor pueden incluir datos de autenticación.
            log.warn("Falló la subida de un medio a Cloudinary ({})", ex.getClass().getSimpleName());
            throw new FileStorageException("No se pudo subir el medio a Cloudinary");
        } finally {
            if (temporal != null) {
                try {
                    Files.deleteIfExists(temporal);
                } catch (IOException ex) {
                    log.warn("No se pudo limpiar el archivo temporal de un medio");
                }
            }
        }
    }

    public void eliminar(String publicId, boolean video) {
        if (publicId == null || !publicId.matches("sitio/\\d{4}/\\d{2}/[0-9a-f-]{36}")) {
            throw new IllegalArgumentException("Identificador de medio inválido");
        }
        try {
            Map<?, ?> resultado = cliente.uploader().destroy(publicId, Map.of(
                    "resource_type", video ? "video" : "image", "invalidate", true));
            if (!"ok".equals(resultado.get("result")) && !"not found".equals(resultado.get("result"))) {
                throw new FileStorageException("Cloudinary no confirmó la eliminación");
            }
        } catch (IOException | RuntimeException ex) {
            throw new FileStorageException("No se pudo eliminar el medio de Cloudinary");
        }
    }
}
