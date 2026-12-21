package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.policalum.erp.application.dto.request.ClienteRegistroRequest;
import com.policalum.erp.domain.model.Cliente;
import com.policalum.erp.domain.model.CuentaCliente;
import com.policalum.erp.infrastructure.repository.ClienteRepository;
import com.policalum.erp.infrastructure.repository.CuentaClienteRepository;
import com.policalum.erp.infrastructure.repository.SesionClienteRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.springframework.beans.factory.ObjectProvider;
import com.policalum.erp.infrastructure.repository.RecuperacionClienteRepository;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class CuentaClienteServiceTest {
    @Mock ClienteRepository clientes;
    @Mock CuentaClienteRepository cuentas;
    @Mock SesionClienteRepository sesiones;
    @Mock PasswordEncoder encoder;
    @Mock ObjectProvider<jakarta.servlet.http.HttpServletRequest> requestProvider;
    @Mock RecuperacionClienteRepository recuperaciones;
    @Mock CorreoTransaccionalService correo;
    @InjectMocks CuentaClienteService servicio;

    @Test
    void registrarCreaSesionParaElMismoClienteComercial() {
        Cliente cliente = Cliente.builder().id(UUID.randomUUID()).build();
        when(cuentas.existsByEmail("cliente@correo.test")).thenReturn(false);
        when(clientes.findByEmail("cliente@correo.test")).thenReturn(Optional.of(cliente));
        when(clientes.save(any())).thenAnswer(i -> i.getArgument(0));
        when(encoder.encode("Clave1234")).thenReturn("hash");
        when(cuentas.save(any())).thenAnswer(i -> {
            CuentaCliente cuenta = i.getArgument(0);
            cuenta.setId(UUID.randomUUID());
            return cuenta;
        });
        when(sesiones.save(any())).thenAnswer(i -> i.getArgument(0));

        var respuesta = servicio.registrar(new ClienteRegistroRequest(
                "cliente@correo.test", "Clave1234", "Clave1234", "Cliente", "Prueba", "999999999"));

        assertThat(respuesta.clienteId()).isEqualTo(cliente.getId());
        assertThat(respuesta.token()).hasSizeGreaterThan(50);
        verify(sesiones).save(any());
    }
}
