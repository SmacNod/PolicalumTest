package com.policalum.erp.domain.model;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class UbigeoCatalogoTest {
    @Test
    void incluyeTodosLosDistritosDeLaPublicacion() {
        var distritos = UbigeoCatalogo.distritos();
        assertEquals(1892, distritos.size());
        assertEquals(distritos.size(), distritos.stream().map(UbigeoCatalogo.Ubigeo::codigo).distinct().count());
        assertEquals(25, distritos.stream().map(UbigeoCatalogo.Ubigeo::departamento).distinct().count());
        assertTrue(distritos.stream().allMatch(d -> d.codigo().matches("[0-9]{6}")));
        assertTrue(UbigeoCatalogo.existe("010101"));
        assertTrue(UbigeoCatalogo.existe("130112"));
        assertTrue(UbigeoCatalogo.existe("160405"));
        assertFalse(UbigeoCatalogo.existe("999999"));
        assertFalse(UbigeoCatalogo.existe(null));
    }
}
