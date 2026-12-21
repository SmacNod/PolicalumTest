package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.infrastructure.config.FileStorageProperties;
import com.policalum.erp.infrastructure.storage.CloudinaryMedioStorage;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.jdbc.core.JdbcTemplate;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class IntegracionPublicaController {

    private final FileStorageProperties uploads;
    private final CloudinaryMedioStorage cloudinary;
    private final JdbcTemplate jdbc;

    @GetMapping("/integracion")
    public Map<String, Object> estado() {
        boolean esquemaCms = existe("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name='cms_ajustes' AND column_name IN (
                  'hero_imagen','navegacion_json','footer_json','seo_titulo','seo_descripcion','seo_imagen')
                """) == 6;
        boolean esquemaPortafolio = existe("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name='proyectos_portafolio' AND column_name IN (
                  'imagenes_json','publicado','video_url','hls_url','dash_url')
                """) == 5;
        return Map.of(
                "contratoCms", 2,
                "portafolioMediosDedicados", true,
                "uploadsPersistentes", uploads.isPersistent() || cloudinary.disponible(),
                "esquemaCms", esquemaCms,
                "esquemaPortafolio", esquemaPortafolio,
                "navegacionCms", true,
                "footerCms", true,
                "seoCms", true
        );
    }

    private int existe(String sql) {
        try {
            Integer total = jdbc.queryForObject(sql, Integer.class);
            return total == null ? 0 : total;
        } catch (Exception ignored) {
            return 0;
        }
    }
}
