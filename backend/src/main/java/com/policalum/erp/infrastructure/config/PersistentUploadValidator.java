package com.policalum.erp.infrastructure.config;

import com.policalum.erp.infrastructure.storage.CloudinaryMedioStorage;
import java.nio.file.Files;
import java.nio.file.Path;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
@RequiredArgsConstructor
@Slf4j
public class PersistentUploadValidator implements ApplicationRunner {

    private final FileStorageProperties properties;
    private final CloudinaryMedioStorage cloudinary;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (!properties.isPersistent() && !(properties.isAllowEphemeralPrivate() && cloudinary.disponible())) {
            throw new IllegalStateException(
                    "Producción requiere almacenamiento persistente. Monta un volumen y configura POLICALUM_UPLOADS_BASE_PATH y POLICALUM_UPLOADS_PERSISTENT=true.");
        }
        if (!properties.isPersistent()) {
            log.warn("Medios públicos en Cloudinary. Los archivos privados locales pueden perderse al redesplegar este entorno de pruebas.");
        }
        Files.createDirectories(Path.of(properties.getBasePath()).toAbsolutePath().normalize());
    }
}
