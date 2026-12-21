package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

import com.policalum.erp.application.dto.request.ColoresSitioDTO;
import org.junit.jupiter.api.Test;

class ContrasteCmsTest {

    private final ColoresSitioDTO.PaletaColorDTO valida = new ColoresSitioDTO.PaletaColorDTO(
            "#087EAE", "#F3F6FB", "#FFFFFF", "#122033", "#3C4D5C", "#B00020", "#102538");

    @Test
    void aceptaPaletasConContrasteLegible() {
        assertDoesNotThrow(() -> ContrasteCms.validar(valida));
    }

    @Test
    void rechazaTextoNormalConContrasteInferiorA4_5() {
        var ilegible = new ColoresSitioDTO.PaletaColorDTO(
                "#087EAE", "#FFFFFF", "#FFFFFF", "#F7F7F7", "#EEEEEE", "#B00020", "#102538");

        assertThatThrownBy(() -> ContrasteCms.validar(ilegible))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("4.5");
    }
}
