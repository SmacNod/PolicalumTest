package com.policalum.erp.domain.model;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Catálogo INEI publicado por MINSA en Datos Abiertos (2025-09-17). */
public final class UbigeoCatalogo {
    public record Ubigeo(String codigo, String departamento, String provincia, String distrito) {}

    private static final List<Ubigeo> DISTRITOS = cargar();
    private static final Set<String> CODIGOS = DISTRITOS.stream()
            .map(Ubigeo::codigo).collect(Collectors.toUnmodifiableSet());

    private UbigeoCatalogo() {}

    public static List<Ubigeo> distritos() { return DISTRITOS; }

    public static boolean existe(String codigo) {
        return codigo != null && CODIGOS.contains(codigo);
    }

    private static List<Ubigeo> cargar() {
        try (var lector = new BufferedReader(new InputStreamReader(Objects.requireNonNull(
                UbigeoCatalogo.class.getResourceAsStream("/catalogos/ubigeos-inei.csv")), StandardCharsets.UTF_8))) {
            return lector.lines().skip(1).filter(linea -> !linea.isBlank()).map(linea -> {
                String[] campos = linea.split(";", -1);
                return new Ubigeo(campos[0], campos[1], campos[2], campos[3]);
            }).toList();
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo cargar el catálogo INEI", e);
        }
    }
}
