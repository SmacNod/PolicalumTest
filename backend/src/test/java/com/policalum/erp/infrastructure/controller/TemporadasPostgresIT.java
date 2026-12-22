package com.policalum.erp.infrastructure.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.infrastructure.security.RolePermissionGuard;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.time.Instant;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named = "POLICALUM_TEST_DB_URL",
        matches = "jdbc:postgresql://127\\.0\\.0\\.1:[0-9]+/erppoli_it_temporadas")
@SpringBootTest(properties = "spring.jpa.hibernate.ddl-auto=update")
@AutoConfigureMockMvc(addFilters = false)
class TemporadasPostgresIT {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @MockitoBean(name = "rolePermissionGuard") RolePermissionGuard permisos;
    private final ObjectMapper json = new ObjectMapper();

    @Test
    @WithMockUser(username = "temporadas-admin@example.test", roles = "ADMIN")
    void guardaBorradorPublicaEmiteEventoYVerificaControlTemporal() throws Exception {
        when(permisos.permite(any(), eq("sitio_web"), anyString())).thenReturn(true);
        var inicial = mvc.perform(get("/api/v1/cms/temporadas").param("anio", "2027"))
                .andExpect(status().isOk()).andReturn();
        JsonNode lista = json.readTree(inicial.getResponse().getContentAsByteArray()).get("eventos");
        assertThat(lista.isArray()).isTrue();
        assertThat(lista.size()).isGreaterThan(10);
        long antes = eventosEmitidos();
        long borrador = id(mvc.perform(post("/api/v1/cms/temporadas/borradores").contentType(MediaType.APPLICATION_JSON)
                        .content(lista.toString())).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
        assertThat(eventosEmitidos()).isEqualTo(antes);
        long publicada = id(mvc.perform(post("/api/v1/cms/temporadas/publicaciones/{id}", borrador))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
        assertThat(publicada).isGreaterThan(borrador);
        assertThat(eventosEmitidos()).isGreaterThan(antes);
        mvc.perform(get("/api/v1/public/temporadas"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.version").isString()).andExpect(jsonPath("$.servidor").isNumber());
        var vence = Instant.now().plusSeconds(120).toEpochMilli();
        try {
            mvc.perform(put("/api/v1/cms/temporadas/control").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"modo\":\"ESTANDAR\",\"evento\":\"\",\"vence\":" + vence + "}")).andExpect(status().isOk());
            mvc.perform(get("/api/v1/public/temporadas")).andExpect(status().isOk()).andExpect(jsonPath("$.tema").isEmpty());
            mvc.perform(get("/api/v1/cms/temporadas").param("anio", "2027"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.publicacion").value(publicada))
                    .andExpect(jsonPath("$.control.modo").value("ESTANDAR"));
        } finally {
            mvc.perform(put("/api/v1/cms/temporadas/control").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"modo\":\"AUTOMATICO\",\"evento\":\"\",\"vence\":null}")).andExpect(status().isOk());
        }
    }

    @Test
    @WithMockUser(roles = "MULTIFUNCIONAL")
    void operadorNoPuedePublicar() throws Exception {
        when(permisos.permite(any(), anyString(), anyString())).thenReturn(true);
        mvc.perform(post("/api/v1/cms/temporadas/publicaciones/1")).andExpect(status().isForbidden());
    }

    private long id(byte[] respuesta) throws Exception { return json.readTree(respuesta).get("version").asLong(); }
    private long eventosEmitidos() {
        return db.queryForObject("SELECT count(*) FROM cms_outbox WHERE tipo = 'temporadas'", Long.class);
    }
}
