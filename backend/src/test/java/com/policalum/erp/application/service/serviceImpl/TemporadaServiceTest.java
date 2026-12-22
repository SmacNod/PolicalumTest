package com.policalum.erp.application.service.serviceImpl;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import java.time.*;
import java.util.*;
import static com.policalum.erp.application.service.serviceImpl.CalendarioTemporadas.*;
import static org.assertj.core.api.Assertions.*;

class TemporadaServiceTest {
    private final List<Evento> iniciales = TemporadasIniciales.cargar();

    @ParameterizedTest
    @CsvSource({
            "2027-02-13,san-valentin", "2027-03-08,dia-mujer", "2027-03-22,dia-agua",
            "2027-03-25,semana-santa", "2027-03-28,semana-santa", "2028-04-16,semana-santa",
            "2027-04-22,dia-tierra", "2027-05-01,dia-trabajo", "2027-05-07,dia-madre", "2027-05-09,dia-madre",
            "2027-06-05,dia-ambiente", "2027-06-18,dia-padre", "2027-06-20,dia-padre",
            "2027-07-28,fiestas-patrias", "2027-07-29,fiestas-patrias",
            "2027-10-01,arquitectura", "2027-10-04,arquitectura", "2027-10-29,halloween",
            "2027-10-30,cancion-criolla", "2027-10-31,cancion-criolla",
            "2027-11-24,black-friday-cyber", "2027-11-26,black-friday-cyber", "2027-11-29,black-friday-cyber",
            "2028-11-24,black-friday-cyber", "2028-11-27,black-friday-cyber"
    })
    void activaLaFechaPeruana(String dia, String id) {
        assertThat(estado(iniciales, null, dia + "T13:00:00-05:00", false).tema().id()).isEqualTo(id);
    }

    @ParameterizedTest
    @CsvSource({ "2027-08-08", "2027-09-23", "2027-10-08", "2027-11-30", "2027-12-27", "2028-01-02" })
    void conservaElTemaHabitualEnElIntervalo(String dia) {
        assertThat(estado(iniciales, null, dia + "T00:00:00-05:00", false).tema()).isNull();
    }

    @Test
    void respetaMedianocheDeLimaYElFinInclusivo() {
        assertThat(estado(iniciales, null, "2027-12-01T04:59:59Z", false).tema()).isNull();
        var navidad = estado(iniciales, null, "2027-12-01T05:00:00Z", false);
        assertThat(navidad.tema().id()).isEqualTo("navidad");
        assertThat(navidad.tema().cuentaHasta()).isEqualTo(Instant.parse("2027-12-25T05:00:00Z").toEpochMilli());
        assertThat(estado(iniciales, null, "2027-12-27T04:59:59Z", false).tema().id()).isEqualTo("navidad");
        assertThat(estado(iniciales, null, "2027-12-27T05:00:00Z", false).tema()).isNull();
        var anioNuevo = estado(iniciales, null, "2027-12-31T05:00:00Z", false).tema();
        assertThat(anioNuevo.id()).isEqualTo("anio-nuevo");
        assertThat(anioNuevo.cuentaHasta()).isEqualTo(Instant.parse("2028-01-01T05:00:00Z").toEpochMilli());
        assertThat(estado(iniciales, null, "2028-01-02T04:59:59Z", false).tema().id()).isEqualTo("anio-nuevo");
        assertThat(estado(iniciales, null, "2028-01-02T05:00:00Z", false).tema()).isNull();
    }

    @Test
    void priorizaCriollaEnLaMismaFechaYRespetaUnAnuncioSecundarioConfigurado() {
        Evento halloween = buscar("halloween");
        halloween = nuevo(halloween, Regla.FIJA, "10-30", "10-31", true, halloween.perfiles(), List.of());
        var vista = estado(List.of(halloween, buscar("cancion-criolla")), null, "2027-10-31T15:00:00Z", false);
        assertThat(vista.tema().id()).isEqualTo("cancion-criolla");
        assertThat(vista.secundarios()).containsExactly("Halloween");
    }

    @Test
    void conservaCampaniaManualYControlHastaSuVencimiento() {
        Evento manual = nuevo(buscar("dia-agua"), Regla.MANUAL, "2027-12-03", "2027-12-05", false,
                buscar("dia-agua").perfiles(), List.of());
        var eventos = List.of(buscar("navidad"), manual);
        assertThat(estado(eventos, null, "2027-12-04T13:00:00Z", false).tema().id()).isEqualTo("dia-agua");
        long vence = Instant.parse("2027-12-04T15:00:00Z").toEpochMilli();
        var forzar = new TemporadaService.Control(TemporadaService.Modo.FORZAR, "navidad", vence);
        assertThat(estado(eventos, forzar, "2027-12-04T14:59:59Z", false).tema().fin()).isEqualTo(vence);
        assertThat(estado(eventos, forzar, "2027-12-04T15:00:00Z", false).tema().id()).isEqualTo("dia-agua");
        var estandar = new TemporadaService.Control(TemporadaService.Modo.ESTANDAR, "", vence);
        assertThat(estado(eventos, estandar, "2027-12-04T13:00:00Z", false).tema()).isNull();
        var quieta = new TemporadaService.Control(TemporadaService.Modo.SIN_MOVIMIENTO, "", vence);
        assertThat(estado(eventos, quieta, "2027-12-04T13:00:00Z", false).tema().efecto()).isNull();
    }

    @Test
    void noDistribuyePuertasFuturasCodigosVencidosNiImagenesAlErp() {
        Evento navidad = buscar("navidad");
        var perfiles = new EnumMap<>(navidad.perfiles());
        perfiles.put(Perfil.ERP, 0);
        navidad = nuevo(navidad, navidad.regla(), navidad.desde(), navidad.hasta(), false, perfiles,
                List.of(new Puerta(3, "Un material", "/catalogo", "PUBLICADO", "2027-12-04"),
                        new Puerta(22, "Futuro", "", "OCULTO", "2027-12-25")));
        var estado = estado(List.of(navidad), null, "2027-12-08T12:00:00Z", false);
        assertThat(estado.tema().puertas()).containsExactly(new Puerta(3, "Un material", "/catalogo", "", "2027-12-04"));
        assertThat(estado.tema().diaAdviento()).isEqualTo(8);
        assertThat(estado(List.of(navidad), null, "2027-12-08T12:00:00Z", true).tema()).isNull();
        assertThat(estado(iniciales, null, "2027-12-08T12:00:00Z", true).tema().diaAdviento()).isZero();
    }

    @Test
    void validaLosEventosYSusIntervalosAntesDePublicar() {
        assertThatCode(() -> TemporadaService.validar(iniciales)).doesNotThrowAnyException();
        var navidad = buscar("navidad");
        assertThatThrownBy(() -> TemporadaService.validar(List.of(navidad, navidad)))
                .isInstanceOf(jakarta.validation.ValidationException.class);
        var invalida = nuevo(navidad, Regla.MANUAL, "2027-12-26", "2027-12-25", false, navidad.perfiles(), List.of());
        assertThatThrownBy(() -> TemporadaService.validar(List.of(invalida)))
                .isInstanceOf(jakarta.validation.ValidationException.class);
    }

    @Test
    void permiteUnaOcurrenciaPersonalizadaYSoloActivaSiExisteEnElMes() {
        var origen = buscar("dia-agua");
        var evento = nuevo(origen, Regla.DIA_SEMANA, "02-5-TUESDAY", "2", false, origen.perfiles(), List.of());
        assertThatCode(() -> TemporadaService.validar(List.of(evento))).doesNotThrowAnyException();
        assertThat(tramos(List.of(evento), 2027)).isEmpty();
        assertThat(tramos(List.of(evento), 2028)).singleElement().satisfies(tramo -> {
            assertThat(tramo.inicio()).isEqualTo(LocalDate.of(2028, 2, 27));
            assertThat(tramo.fin()).isEqualTo(LocalDate.of(2028, 2, 29));
        });
    }

    private Evento buscar(String id) { return iniciales.stream().filter(e -> e.id().equals(id)).findFirst().orElseThrow(); }

    private static Evento nuevo(Evento origen, Regla regla, String desde, String hasta, boolean secundario,
                                Map<Perfil, Integer> perfiles, List<Puerta> puertas) {
        return new Evento(origen.id(), origen.nombre(), origen.mensaje(), regla, desde, hasta, origen.prioridad(),
                Estado.PUBLICADO, perfiles, origen.colores(), origen.efecto(), origen.cuenta(), secundario, "", puertas);
    }

    private static TemporadaService.Activa estado(List<Evento> eventos, TemporadaService.Control control, String fecha, boolean erp) {
        return TemporadaService.resolver(eventos, control, OffsetDateTime.parse(fecha).toInstant(), erp, 1);
    }
}
