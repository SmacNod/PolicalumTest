package com.policalum.erp.infrastructure.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.policalum.erp.infrastructure.config.FileStorageProperties;
import com.policalum.erp.infrastructure.storage.CloudinaryMedioStorage;
import org.mockito.Mockito;
import org.springframework.jdbc.core.JdbcTemplate;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class IntegracionPublicaControllerTest {

    @Test
    void publicaLaVersionDelContratoSinExponerRutasFisicas() throws Exception {
        FileStorageProperties uploads = new FileStorageProperties();
        uploads.setPersistent(true);
        JdbcTemplate jdbc = Mockito.mock(JdbcTemplate.class);
        Mockito.when(jdbc.queryForObject(Mockito.anyString(), Mockito.eq(Integer.class))).thenReturn(6, 5);
        var mvc = MockMvcBuilders.standaloneSetup(new IntegracionPublicaController(uploads, new CloudinaryMedioStorage(""), jdbc)).build();

        mvc.perform(get("/api/v1/public/integracion"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contratoCms").value(2))
                .andExpect(jsonPath("$.uploadsPersistentes").value(true))
                .andExpect(jsonPath("$.esquemaCms").value(true))
                .andExpect(jsonPath("$.esquemaPortafolio").value(true))
                .andExpect(jsonPath("$.portafolioMediosDedicados").value(true));
    }

    @Test
    void reconoceCloudinaryComoAlmacenamientoDeMediosPublicos() throws Exception {
        FileStorageProperties uploads = new FileStorageProperties();
        CloudinaryMedioStorage cloudinary = Mockito.mock(CloudinaryMedioStorage.class);
        Mockito.when(cloudinary.disponible()).thenReturn(true);
        JdbcTemplate jdbc = Mockito.mock(JdbcTemplate.class);
        Mockito.when(jdbc.queryForObject(Mockito.anyString(), Mockito.eq(Integer.class))).thenReturn(6, 5);
        var mvc = MockMvcBuilders.standaloneSetup(new IntegracionPublicaController(uploads, cloudinary, jdbc)).build();
        mvc.perform(get("/api/v1/public/integracion"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.uploadsPersistentes").value(true));
    }
}
