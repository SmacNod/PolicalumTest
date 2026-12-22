package com.policalum.erp.application.service.serviceImpl;

import java.util.List;
import java.util.Map;
import static com.policalum.erp.application.service.serviceImpl.CalendarioTemporadas.*;

final class TemporadasIniciales {
    private static final Map<Perfil, Integer> PERFILES = Map.of(
            Perfil.ERP, 15, Perfil.ESCRITORIO, 75, Perfil.TABLET, 45, Perfil.MOVIL, 30,
            Perfil.PWA, 25, Perfil.AMPLIA, 85, Perfil.TV, 35);

    private TemporadasIniciales() {}

    static List<Evento> cargar() {
        return List.of(
                evento("anio-nuevo", "Año Nuevo", "Un nuevo año para seguir construyendo juntos.", Regla.FIJA, "12-31", "01-01", 60, true, Efecto.LUZ, Cuenta.ANIO_NUEVO, "#E9BB63", "#EDDBA0"),
                evento("san-valentin", "San Valentín", "", Regla.FIJA, "02-13", "02-14", 40, true, Efecto.CORAZONES, Cuenta.NINGUNA, "#DE8FA4", "#86354C"),
                evento("dia-mujer", "Día Internacional de la Mujer", "Reconocemos el trabajo de las mujeres que diseñan, construyen y transforman nuestros espacios.", Regla.FIJA, "03-07", "03-08", 50, true, Efecto.LINEAS, Cuenta.NINGUNA, "#BA9CE5", "#695096"),
                evento("dia-agua", "Día Mundial del Agua", "", Regla.FIJA, "03-21", "03-22", 35, true, Efecto.ONDAS, Cuenta.NINGUNA, "#8ADAEC", "#227398"),
                evento("semana-santa", "Semana Santa", "", Regla.PASCUA, "", "", 30, true, Efecto.HOJAS, Cuenta.NINGUNA, "#D5DEB2", "#6F8060"),
                evento("dia-tierra", "Día de la Tierra", "", Regla.FIJA, "04-20", "04-22", 35, true, Efecto.HOJAS, Cuenta.NINGUNA, "#A9C68A", "#407251"),
                evento("dia-trabajo", "Día del Trabajo", "Reconocemos a quienes convierten planos, materiales e ideas en obras.", Regla.FIJA, "05-01", "05-01", 45, true, Efecto.LINEAS, Cuenta.NINGUNA, "#BCAB8E", "#315A78"),
                evento("dia-madre", "Día de la Madre", "", Regla.MADRE, "", "", 50, true, Efecto.FLORES, Cuenta.NINGUNA, "#E4B5B2", "#915064"),
                evento("dia-ambiente", "Día Mundial del Medio Ambiente", "", Regla.FIJA, "06-03", "06-05", 45, true, Efecto.HOJAS, Cuenta.NINGUNA, "#92C597", "#296D63"),
                evento("dia-padre", "Día del Padre", "", Regla.PADRE, "", "", 50, true, Efecto.LINEAS, Cuenta.NINGUNA, "#D6B58F", "#415C78"),
                evento("fiestas-patrias", "Fiestas Patrias", "Felices Fiestas Patrias, Perú.", Regla.FIJA, "07-26", "07-29", 75, true, Efecto.CINTA, Cuenta.NINGUNA, "#F09B96", "#AE3441"),
                evento("primavera", "Primavera", "", Regla.FIJA, "09-23", "09-25", 30, false, Efecto.FLORES, Cuenta.NINGUNA, "#99D2AC", "#416F72"),
                evento("arquitectura", "Día Mundial de la Arquitectura y del Hábitat", "Descubre cómo se montan las capas de una cubierta.", Regla.ARQUITECTURA, "", "", 65, true, Efecto.PLANO, Cuenta.NINGUNA, "#81DDF2", "#398BAE"),
                evento("halloween", "Halloween", "", Regla.FIJA, "10-28", "10-30", 40, true, Efecto.SOMBRAS, Cuenta.NINGUNA, "#E6AC63", "#945938"),
                evento("cancion-criolla", "Día de la Canción Criolla", "Celebramos la música y la cultura criolla del Perú.", Regla.FIJA, "10-30", "10-31", 80, true, Efecto.CRIOLLA, Cuenta.NINGUNA, "#E0A17A", "#843C50"),
                evento("black-friday-cyber", "Black Friday y Cyber Monday", "", Regla.CYBER, "", "", 60, true, Efecto.BARRIDO, Cuenta.FIN, "#D8BB8C", "#657687"),
                evento("navidad", "Navidad", "Felices fiestas de parte de Policalum.", Regla.FIJA, "12-01", "12-26", 55, true, Efecto.NIEVE, Cuenta.NAVIDAD, "#F2C680", "#AF4652"));
    }

    private static Evento evento(String id, String nombre, String mensaje, Regla regla, String desde, String hasta,
                                 int prioridad, boolean habilitada, Efecto efecto, Cuenta cuenta, String acento, String secundario) {
        return new Evento(id, nombre, mensaje, regla, desde, hasta, prioridad,
                habilitada ? Estado.PUBLICADO : Estado.DESACTIVADO, PERFILES,
                new Colores("#1FA2D6", secundario, acento, "#102538"), efecto, cuenta, false, "", List.of());
    }
}
