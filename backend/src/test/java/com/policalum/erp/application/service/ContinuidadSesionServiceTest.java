package com.policalum.erp.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.policalum.erp.application.dto.response.LoginResponseDTO;
import com.policalum.erp.domain.model.RefreshToken;
import com.policalum.erp.domain.model.Rol;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.infrastructure.repository.RefreshTokenRepository;
import com.policalum.erp.infrastructure.repository.UserRepository;
import com.policalum.erp.infrastructure.security.JwtUtil;
import com.policalum.erp.infrastructure.security.TokenDenylist;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class ContinuidadSesionServiceTest {

    @Mock UserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtUtil jwtUtil;
    @Mock RefreshTokenRepository refreshTokenRepository;
    @Mock TokenDenylist tokenDenylist;
    @InjectMocks AuthService service;

    @Test
    void emiteTokenAleatorioPeroGuardaSoloSuHash() {
        User user = usuarioActivo();
        when(userRepository.findByEmailAndActivoTrue("admin@policalum.test")).thenReturn(Optional.of(user));
        when(refreshTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.emitirContinuidad("admin@policalum.test");

        assertThat(response.token()).hasSize(43);
        assertThat(response.expiraEnSegundos()).isEqualTo(60);
        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());
        assertThat(captor.getValue().getTokenHash()).doesNotContain(response.token());
        assertThat(captor.getValue().getTokenHash()).hasSize(64);
    }

    @Test
    void redimeTokenUnaSolaVezYEmiteNuevaSesion() {
        User user = usuarioActivo();
        RefreshToken continuidad = RefreshToken.builder()
                .userId(user.getId())
                .sesionVersion(0)
                .tokenHash(AuthService.hashTokenContinuidad("un-token-unico"))
                .expiresAt(LocalDateTime.now().plusSeconds(30))
                .revocado(false)
                .build();
        when(refreshTokenRepository.findByTokenHashForUpdate(any())).thenReturn(Optional.of(continuidad));
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(jwtUtil.generateToken(user)).thenReturn("access");
        when(refreshTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        LoginResponseDTO response = service.redimirContinuidad("un-token-unico");

        assertThat(response.token()).isEqualTo("access");
        assertThat(continuidad.isRevocado()).isTrue();
        verify(refreshTokenRepository).save(continuidad);
    }

    @Test
    void rechazaTokenExpiradoOYaConsumidoSinEmitirSesion() {
        RefreshToken continuidad = RefreshToken.builder()
                .userId(UUID.randomUUID())
                .sesionVersion(0)
                .tokenHash(AuthService.hashTokenContinuidad("caducado"))
                .expiresAt(LocalDateTime.now().minusSeconds(1))
                .revocado(false)
                .build();
        when(refreshTokenRepository.findByTokenHashForUpdate(any())).thenReturn(Optional.of(continuidad));

        assertThatThrownBy(() -> service.redimirContinuidad("caducado"))
                .isInstanceOf(BadCredentialsException.class);
        assertThat(continuidad.isRevocado()).isFalse();
    }

    @Test
    void rechazaTokenYaConsumido() {
        RefreshToken continuidad = RefreshToken.builder()
                .userId(UUID.randomUUID())
                .sesionVersion(0)
                .tokenHash(AuthService.hashTokenContinuidad("usado"))
                .expiresAt(LocalDateTime.now().plusSeconds(30))
                .revocado(true)
                .build();
        when(refreshTokenRepository.findByTokenHashForUpdate(any())).thenReturn(Optional.of(continuidad));

        assertThatThrownBy(() -> service.redimirContinuidad("usado"))
                .isInstanceOf(BadCredentialsException.class);
    }

    private static User usuarioActivo() {
        return User.builder()
                .id(UUID.randomUUID())
                .nombre("Admin")
                .email("admin@policalum.test")
                .activo(true)
                .sesionVersion(0)
                .rol(Rol.builder().nombre(RolNombre.ROLE_ADMIN).build())
                .build();
    }
}
