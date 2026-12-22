package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.model.TemporadaRevision;
import jakarta.validation.ValidationException;
import com.policalum.erp.infrastructure.repository.TemporadaRevisionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;
import java.util.stream.Stream;
import static com.policalum.erp.application.service.serviceImpl.CalendarioTemporadas.*;

@Service
@RequiredArgsConstructor
public class TemporadaService {
    public enum Modo { AUTOMATICO, ESTANDAR, FORZAR, SIN_MOVIMIENTO }
    public record Control(Modo modo, String evento, Long vence) {}
    public record Entrada(long version, String tipo, String autor, long fecha) {}
    public record Calendario(List<Evento> eventos, long borrador, long publicacion, List<Tramo> tramos,
                             List<Entrada> historial, Control control, String activa, String activaErp, long servidor) {}
    public record Vista(String id, String nombre, String mensaje, Colores colores, Efecto efecto,
                        Map<Perfil, Integer> perfiles, String imagen, Long cuentaHasta, long fin, int diaAdviento, List<Puerta> puertas) {}
    public record Activa(String version, long servidor, Long proximoCambio, Vista tema, List<String> secundarios) {}

    private static final TypeReference<List<Evento>> TIPO = new TypeReference<>() {};
    private final TemporadaRevisionRepository revisiones;
    private final CmsPublicador publicador;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json = new ObjectMapper();
    private final Clock reloj = Clock.systemUTC();

    @Transactional(readOnly = true)
    public Calendario calendario(int anio) {
        exigir(anio >= 1900 && anio <= 2200, "Año fuera del calendario disponible.");
        var ultimaPublicacion = revisiones.findFirstByTipoOrderByIdDesc("PUBLICADO");
        var publicada = ultimaPublicacion.or(() -> revisiones.findFirstByTipoOrderByIdDesc("INICIAL"));
        var borrador = revisiones.findFirstByTipoOrderByIdDesc("BORRADOR")
                .filter(item -> item.getId() > ultimaPublicacion.map(TemporadaRevision::getId).orElse(0L));
        var eventos = eventos(borrador.or(() -> publicada));
        var tramos = new ArrayList<>(tramos(eventos, anio));
        tramos(eventos, anio - 1).stream().filter(t -> t.fin().getYear() == anio && t.inicio().getYear() < anio)
                .filter(t -> !tramos.contains(t)).forEach(tramos::add);
        tramos.sort(Comparator.comparing(Tramo::inicio));
        Instant ahora = reloj.instant();
        var control = control(ahora);
        Vista activa = resolver(eventos(publicada), control, ahora, false, 0).tema();
        Vista activaErp = resolver(eventos(publicada), control, ahora, true, 0).tema();
        return new Calendario(eventos, borrador.map(TemporadaRevision::getId).orElse(0L),
                publicada.map(TemporadaRevision::getId).orElse(0L), tramos,
                revisiones.findTop30ByTipoNotOrderByIdDesc("ESTADO").stream().map(this::entrada).toList(),
                control, activa == null ? null : activa.id(), activaErp == null ? null : activaErp.id(), ahora.toEpochMilli());
    }

    @Transactional
    public Entrada guardar(List<Evento> eventos) {
        validar(eventos);
        return entrada(registrar("BORRADOR", serializar(eventos)));
    }

    @Transactional
    public Entrada publicar(long version) {
        var origen = revisiones.findById(version).filter(r -> Set.of("BORRADOR", "PUBLICADO", "INICIAL").contains(r.getTipo()))
                .orElseThrow(() -> new ValidationException("La revisión de temporadas ya no está disponible."));
        validar(eventos(Optional.of(origen)));
        var item = registrar("PUBLICADO", origen.getContenido());
        publicador.publicar("temporadas");
        return entrada(item);
    }

    @Transactional
    public Entrada cambiarControl(Control control) {
        Instant ahora = reloj.instant();
        exigir(control != null && control.modo() != null, "Selecciona un control de activación.");
        if (control.modo() != Modo.AUTOMATICO) {
            exigir(control.vence() != null && control.vence() > ahora.toEpochMilli()
                    && control.vence() <= ahora.plus(Duration.ofDays(31)).toEpochMilli(), "El control debe vencer dentro de los próximos 31 días.");
            if (control.modo() == Modo.FORZAR) {
                exigir(eventos(publicada()).stream()
                        .anyMatch(e -> e.id().equals(control.evento()) && e.publicado()), "Selecciona una temporada publicada.");
            }
        }
        var item = registrar("CONTROL", serializar(control));
        publicador.publicar("temporadas");
        return entrada(item);
    }

    @Transactional(readOnly = true)
    public Activa activa(boolean erp) {
        Instant ahora = reloj.instant();
        var publicada = publicada();
        return resolver(eventos(publicada), control(ahora), ahora, erp, publicada.map(TemporadaRevision::getId).orElse(0L));
    }

    @Transactional
    public void registrarActivacion() {
        Instant ahora = reloj.instant();
        if (revisiones.findFirstByTipoOrderByIdDesc("INICIAL").isEmpty()) {
            jdbc.update("""
                    INSERT INTO cms_temporadas_revisiones(tipo, clave, contenido, autor, creado)
                    VALUES ('INICIAL', 'calendario-inicial-v1', ?, 'sistema', CURRENT_TIMESTAMP)
                    ON CONFLICT (clave) DO NOTHING
                    """, serializar(TemporadasIniciales.cargar()));
        }
        var publicada = publicada();
        var eventos = eventos(publicada);
        var control = control(ahora);
        var firma = serializar(List.of(identificador(resolver(eventos, control, ahora, false, 0)),
                identificador(resolver(eventos, control, ahora, true, 0))));
        int actualizado = jdbc.update("""
                INSERT INTO cms_temporadas_revisiones(tipo, clave, contenido, autor, creado)
                VALUES ('ESTADO', 'activacion-vigente', ?, 'sistema', CURRENT_TIMESTAMP)
                ON CONFLICT (clave) DO UPDATE SET contenido = EXCLUDED.contenido, creado = CURRENT_TIMESTAMP
                WHERE cms_temporadas_revisiones.contenido <> EXCLUDED.contenido
                """, firma);
        if (actualizado != 0) {
            revisiones.save(TemporadaRevision.builder().tipo("ACTIVACION").contenido(firma)
                    .autor("sistema").creado(ahora).build());
            publicador.publicar("temporadas");
        }
    }

    private static String identificador(Activa activa) {
        return activa.tema() == null ? "estandar" : activa.tema().id() + " · " + activa.tema().fin();
    }

    private Optional<TemporadaRevision> publicada() {
        return revisiones.findFirstByTipoOrderByIdDesc("PUBLICADO")
                .or(() -> revisiones.findFirstByTipoOrderByIdDesc("INICIAL"));
    }

    public static Activa resolver(List<Evento> eventos, Control control, Instant ahora, boolean erp, long version) {
        LocalDate hoy = ahora.atZone(LIMA).toLocalDate();
        var permitidos = eventos.stream().filter(Evento::publicado).filter(e -> habilitado(e, erp)).toList();
        List<Tramo> tramos = Stream.of(hoy.getYear() - 1, hoy.getYear(), hoy.getYear() + 1)
                .flatMap(a -> tramos(permitidos, a).stream()).distinct().toList();
        var activos = tramos.stream().filter(t -> t.contiene(hoy))
                .sorted(Comparator.comparing((Tramo t) -> t.evento().regla() == Regla.MANUAL).reversed()
                        .thenComparing(Comparator.<Tramo>comparingInt(t -> t.evento().prioridad()).reversed())
                        .thenComparing(t -> t.evento().id())).toList();
        Tramo elegido = activos.isEmpty() ? null : activos.get(0);
        Instant cambio = tramos.stream().flatMap(t -> Stream.of(t.apertura(), t.cierre()))
                .filter(t -> t.isAfter(ahora)).min(Instant::compareTo).orElse(null);
        boolean quieto = false;
        if (control != null && control.vence() != null && control.vence() > ahora.toEpochMilli()) {
            Instant vence = Instant.ofEpochMilli(control.vence());
            cambio = primero(cambio, vence);
            switch (control.modo()) {
                case ESTANDAR -> elegido = null;
                case SIN_MOVIMIENTO -> quieto = true;
                case FORZAR -> {
                    var forzada = permitidos.stream().filter(e -> e.id().equals(control.evento())).findFirst();
                    elegido = forzada.map(e -> new Tramo(e, hoy, vence.atZone(LIMA).toLocalDate())).orElse(elegido);
                }
                default -> {}
            }
        }
        Vista vista = null;
        List<String> secundarios = List.of();
        if (elegido != null) {
            Evento evento = elegido.evento();
            long fin = elegido.cierre().toEpochMilli();
            if (control != null && control.vence() != null && control.vence() > ahora.toEpochMilli()
                    && control.modo() == Modo.FORZAR && evento.id().equals(control.evento())) {
                fin = control.vence();
            }
            boolean adviento = evento.cuenta() == Cuenta.NAVIDAD && hoy.getMonth() == Month.DECEMBER;
            List<Puerta> puertas = List.of();
            if (!erp && adviento) {
                puertas = evento.puertas().stream().filter(p -> p.dia() <= hoy.getDayOfMonth())
                        .map(p -> new Puerta(p.dia(), p.mensaje(), p.ruta(),
                                p.vence() != null && !p.vence().isBlank() && !hoy.isAfter(LocalDate.parse(p.vence())) ? p.codigo() : "",
                                p.vence())).toList();
                cambio = primero(cambio, hoy.plusDays(1).atStartOfDay(LIMA).toInstant());
            }
            Long cuenta = switch (evento.cuenta()) {
                case NAVIDAD -> hoy.getMonth() == Month.DECEMBER
                        ? LocalDate.of(hoy.getYear(), 12, 25).atStartOfDay(LIMA).toInstant().toEpochMilli() : null;
                case ANIO_NUEVO -> LocalDate.of(elegido.fin().getYear(), 1, 1).atStartOfDay(LIMA).toInstant().toEpochMilli();
                case FIN -> fin;
                case NINGUNA -> null;
            };
            vista = new Vista(evento.id(), evento.nombre(), evento.mensaje(), evento.colores(), quieto ? null : evento.efecto(),
                    evento.perfiles(), erp ? "" : evento.imagen(), cuenta, fin, !erp && adviento ? hoy.getDayOfMonth() : 0, puertas);
            if (!erp) secundarios = activos.stream().map(Tramo::evento).filter(e -> e.secundario() && !e.id().equals(evento.id()))
                    .map(e -> e.mensaje().isBlank() ? e.nombre() : e.mensaje()).toList();
        }
        String etiqueta = version + "-" + (vista == null ? "estandar" : vista.id() + "-" + vista.fin() + "-" + quieto)
                + "-" + hoy.toEpochDay() + "-" + (cambio == null ? 0 : cambio.toEpochMilli());
        return new Activa(etiqueta, ahora.toEpochMilli(), cambio == null ? null : cambio.toEpochMilli(), vista, secundarios);
    }

    private static boolean habilitado(Evento evento, boolean erp) {
        return evento.perfiles().entrySet().stream()
                .anyMatch(p -> (p.getKey() == Perfil.ERP) == erp && p.getValue() > 0);
    }

    private static Instant primero(Instant actual, Instant nuevo) {
        return actual == null || nuevo.isBefore(actual) ? nuevo : actual;
    }

    private Control control(Instant ahora) {
        return revisiones.findFirstByTipoOrderByIdDesc("CONTROL").map(item -> {
            try { return json.readValue(item.getContenido(), Control.class); }
            catch (JsonProcessingException ex) { throw new IllegalStateException("Control temporal ilegible", ex); }
        }).filter(valor -> valor.vence() != null && valor.vence() > ahora.toEpochMilli()).orElse(null);
    }

    private List<Evento> eventos(Optional<TemporadaRevision> revision) {
        return revision.map(item -> {
            try { return json.readValue(item.getContenido(), TIPO); }
            catch (JsonProcessingException ex) { throw new IllegalStateException("Calendario de temporadas ilegible", ex); }
        }).orElseGet(TemporadasIniciales::cargar);
    }

    private TemporadaRevision registrar(String tipo, String contenido) {
        var autenticacion = SecurityContextHolder.getContext().getAuthentication();
        return revisiones.save(TemporadaRevision.builder().tipo(tipo).contenido(contenido)
                .autor(autenticacion == null ? "sistema" : autenticacion.getName()).creado(reloj.instant()).build());
    }

    private Entrada entrada(TemporadaRevision item) {
        return new Entrada(item.getId(), item.getTipo(), item.getAutor(), item.getCreado().toEpochMilli());
    }

    private String serializar(Object valor) {
        try { return json.writeValueAsString(valor); }
        catch (JsonProcessingException ex) { throw new IllegalStateException("No se pudo guardar temporadas", ex); }
    }

    static void validar(List<Evento> eventos) {
        exigir(eventos != null && eventos.size() <= 64, "El calendario admite hasta 64 temporadas.");
        Set<String> ids = new HashSet<>();
        for (Evento e : eventos) {
            exigir(e != null && e.id() != null && e.id().matches("[a-z0-9-]{1,40}") && ids.add(e.id()), "Los identificadores deben ser únicos y válidos.");
            exigir(texto(e.nombre(), 90) && !e.nombre().isBlank() && texto(e.mensaje(), 240), "Revisa el nombre y el anuncio.");
            exigir(e.regla() != null && e.estado() != null && e.efecto() != null && e.cuenta() != null && e.prioridad() >= 0 && e.prioridad() <= 999, "Revisa las reglas, prioridad y estado.");
            exigir(e.perfiles() != null && e.perfiles().size() == Perfil.values().length
                    && e.perfiles().values().stream().allMatch(p -> p != null && p >= 0 && p <= 100), "Configura los siete perfiles entre 0 y 100.");
            exigir(e.colores() != null && hex(e.colores().primario()) && hex(e.colores().secundario())
                    && hex(e.colores().acento()) && hex(e.colores().fondo()), "Usa colores hexadecimales de seis dígitos.");
            exigir(texto(e.imagen(), 500) && (e.imagen().isBlank() || e.imagen().matches("(?:/api/v1/public/medios\\?ruta=[a-zA-Z0-9/._-]+|https://res\\.cloudinary\\.com/[a-zA-Z0-9/._-]+)")
                    && !e.imagen().contains("..")), "Selecciona una imagen de la biblioteca del Gestor Web.");
            try {
                if (e.regla() == Regla.FIJA) {
                    MonthDay.parse("--" + e.desde());
                    MonthDay.parse("--" + e.hasta());
                }
                if (e.regla() == Regla.MANUAL) {
                    LocalDate desde = LocalDate.parse(e.desde());
                    LocalDate hasta = LocalDate.parse(e.hasta());
                    exigir(desde.getYear() >= 1900 && hasta.getYear() <= 2200 && !hasta.isBefore(desde)
                            && !hasta.isAfter(desde.plusYears(1)), "El intervalo manual debe durar como máximo un año.");
                }
                if (e.regla() == Regla.DIA_SEMANA) {
                    exigir(e.desde() != null
                            && e.desde().matches("(0[1-9]|1[0-2])-[1-5]-(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY)")
                            && e.hasta() != null && e.hasta().matches("0|[1-9]|[12][0-9]|30"), "Indica el mes, la ocurrencia y los días de anticipación.");
                }
                exigir(e.puertas() != null && e.puertas().size() <= 24, "El calendario admite 24 puertas.");
                Set<Integer> dias = new HashSet<>();
                for (Puerta p : e.puertas()) {
                    exigir(p != null && p.dia() >= 1 && p.dia() <= 24 && dias.add(p.dia())
                            && texto(p.mensaje(), 320) && texto(p.codigo(), 50) && texto(p.ruta(), 120)
                            && (p.ruta().isBlank() || p.ruta().matches("/(?:materiales|proceso|catalogo(?:/[a-zA-Z0-9-]+)?)")),
                            "Revisa el contenido y enlace de la puerta de Adviento.");
                    if (!p.codigo().isBlank()) exigir(p.vence() != null && !p.vence().isBlank(), "Indica cuándo vence el código publicado.");
                    if (p.vence() != null && !p.vence().isBlank()) LocalDate.parse(p.vence());
                }
            } catch (DateTimeException | NullPointerException ex) {
                throw new ValidationException("Revisa el formato de las fechas de " + e.nombre() + ".");
            }
        }
    }

    private static boolean texto(String valor, int max) { return valor != null && valor.length() <= max; }
    private static boolean hex(String valor) { return valor != null && valor.matches("#[0-9A-Fa-f]{6}"); }
    private static void exigir(boolean condicion, String mensaje) { if (!condicion) throw new ValidationException(mensaje); }
}
