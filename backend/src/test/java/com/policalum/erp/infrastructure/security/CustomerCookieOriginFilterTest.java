package com.policalum.erp.infrastructure.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CustomerCookieOriginFilterTest {
    @Test
    void bloqueaMutacionCookieadaDesdeOtroOrigen() throws Exception {
        CustomerCookieOriginFilter filtro = new CustomerCookieOriginFilter("https://sitio.policalum.com");
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/public/pedidos");
        request.setCookies(new Cookie("POLICALUM_CLIENTE", "token"));
        request.addHeader("Origin", "https://ataque.example");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = org.mockito.Mockito.mock(FilterChain.class);

        filtro.doFilter(request, response, chain);

        assertEquals(403, response.getStatus());
        verify(chain, never()).doFilter(request, response);
    }
}
