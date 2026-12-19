package com.policalum.erp.infrastructure.config;

import java.nio.file.Files;
import java.nio.file.Path;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
@RequiredArgsConstructor
public class PersistentUploadValidator implements ApplicationRunner {

    private final FileStorageProperties properties;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (!properties.isPersistent()) {
            throw new IllegalStateException(
                    "Producción requiere almacenamiento persistente. Monta un volumen y configura POLICALUM_UPLOADS_BASE_PATH y POLICALUM_UPLOADS_PERSISTENT=true.");
        }
        Files.createDirectories(Path.of(properties.getBasePath()).toAbsolutePath().normalize());
    }
}
