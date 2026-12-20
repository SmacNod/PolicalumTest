package com.policalum.erp.infrastructure.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class FileStoragePropertiesTest {

    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(TestConfiguration.class);

    @Test
    void bindsPersistentUploadEnvironmentContract() {
        context.withPropertyValues(
                        "policalum.uploads.base-path=/persistent/uploads",
                        "policalum.uploads.persistent=true")
                .run(ctx -> {
                    FileStorageProperties properties = ctx.getBean(FileStorageProperties.class);
                    assertThat(properties.getBasePath()).isEqualTo("/persistent/uploads");
                    assertThat(properties.isPersistent()).isTrue();
                });
    }

    @EnableConfigurationProperties(FileStorageProperties.class)
    static class TestConfiguration {}
}
