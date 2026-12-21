package com.policalum.erp.infrastructure.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.policalum.erp.application.dto.response.ClienteSesionResponse;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import java.time.LocalDateTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import com.policalum.erp.infrastructure.security.JwtAuthenticationEntryPoint;
import com.policalum.erp.infrastructure.security.JwtUtil;
import com.policalum.erp.infrastructure.security.RateLimitService;
import com.policalum.erp.infrastructure.security.SesionUsuarioCache;
import com.policalum.erp.infrastructure.security.TokenDenylist;

@WebMvcTest(ClientePortalController.class)
@AutoConfigureMockMvc(addFilters = false)
class ClientePortalControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean CuentaClienteService cuentas;
    @MockitoBean RateLimitService rateLimitService;
    @MockitoBean JwtUtil jwtUtil;
    @MockitoBean SesionUsuarioCache sesionUsuarioCache;
    @MockitoBean TokenDenylist tokenDenylist;
    @MockitoBean JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;

    @Test
    void loginEntregaCookieHttpOnlyYNoExponeToken() throws Exception {
        when(cuentas.ingresar(org.mockito.ArgumentMatchers.any())).thenReturn(
                new ClienteSesionResponse("secreto", UUID.randomUUID(), "Cliente", "cliente@correo.test",
                        "12345678", "999999999", LocalDateTime.now().plusHours(72)));

        var resultado = mvc.perform(post("/api/v1/public/clientes/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"cliente@correo.test\",\"password\":\"Clave1234\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("HttpOnly")))
                .andReturn();

        assertThat(resultado.getResponse().getContentAsString()).doesNotContain("secreto");
        assertThat(resultado.getResponse().getContentAsString()).doesNotContain("\"token\"");
    }
}
