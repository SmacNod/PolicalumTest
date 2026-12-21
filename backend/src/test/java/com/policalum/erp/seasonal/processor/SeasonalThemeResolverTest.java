package com.policalum.erp.seasonal.processor;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SeasonalThemeResolverTest {

    private final SeasonalThemeResolver resolver = new SeasonalThemeResolver();
    private final List<SeasonalEventDefinition> calendar = DefaultSeasonalCalendar.initial();

    @Test
    void activaNavidadDuranteTodoElRangoYRestituyeLaMarcaDespuesDel26() {
        assertEquals("navidad", resolver.resolve(LocalDate.of(2027, 12, 1), calendar).orElseThrow().id());
        assertEquals("navidad", resolver.resolve(LocalDate.of(2027, 12, 26), calendar).orElseThrow().id());
        assertTrue(resolver.resolve(LocalDate.of(2027, 12, 27), calendar).isEmpty());
    }

    @Test
    void activaAnoNuevoEnEl31DeDiciembreYEl1DeEnero() {
        assertEquals("ano-nuevo", resolver.resolve(LocalDate.of(2027, 12, 31), calendar).orElseThrow().id());
        assertEquals("ano-nuevo", resolver.resolve(LocalDate.of(2028, 1, 1), calendar).orElseThrow().id());
        assertTrue(resolver.resolve(LocalDate.of(2028, 1, 2), calendar).isEmpty());
    }

    @Test
    void calculaSemanaSantaComoJuevesSantoHastaDomingoDePascua() {
        assertEquals("semana-santa", resolver.resolve(LocalDate.of(2027, 3, 25), calendar).orElseThrow().id());
        assertEquals("semana-santa", resolver.resolve(LocalDate.of(2027, 3, 28), calendar).orElseThrow().id());
        assertTrue(resolver.resolve(LocalDate.of(2027, 3, 29), calendar).stream().noneMatch(e -> e.id().equals("semana-santa")));
    }

    @Test
    void calculaMadrePadreBlackFridayYCyberMondaySinFechasFijas() {
        assertEquals("dia-madre", resolver.resolve(LocalDate.of(2027, 5, 7), calendar).orElseThrow().id());
        assertEquals("dia-padre", resolver.resolve(LocalDate.of(2027, 6, 18), calendar).orElseThrow().id());
        assertEquals("black-friday", resolver.resolve(LocalDate.of(2027, 11, 26), calendar).orElseThrow().id());
        assertEquals("cyber-monday", resolver.resolve(LocalDate.of(2027, 11, 29), calendar).orElseThrow().id());
    }

    @Test
    void cancionCriollaTienePrioridadPublicaSobreHalloweenEl31DeOctubre() {
        assertEquals("cancion-criolla", resolver.resolve(LocalDate.of(2027, 10, 31), calendar).orElseThrow().id());
        assertEquals("halloween", resolver.resolve(LocalDate.of(2027, 10, 29), calendar).orElseThrow().id());
    }

    @Test
    void agostoYSeptiembreNoActivanCelebracionesPorDefecto() {
        assertTrue(resolver.resolve(LocalDate.of(2027, 8, 15), calendar).isEmpty());
        assertTrue(resolver.resolve(LocalDate.of(2027, 9, 23), calendar).isEmpty());
    }
}
