package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.ColoresSitioDTO.PaletaColorDTO;

final class ContrasteCms {

    private static final double TEXTO_NORMAL = 4.5;

    private ContrasteCms() {
    }

    static void validar(PaletaColorDTO paleta) {
        exigir(paleta.texto(), paleta.fondo(), "texto sobre fondo");
        exigir(paleta.texto(), paleta.tarjeta(), "texto sobre tarjeta");
        exigir(paleta.textoSuave(), paleta.fondo(), "texto secundario sobre fondo");
        exigir(paleta.textoSuave(), paleta.tarjeta(), "texto secundario sobre tarjeta");
        exigirTintaSobre(paleta.acento(), "acento");
        exigirTintaSobre(paleta.oferta(), "oferta");
        exigirTintaSobre(paleta.franja(), "franja");
    }

    private static void exigir(String texto, String fondo, String elemento) {
        if (ratio(texto, fondo) < TEXTO_NORMAL) {
            throw new IllegalArgumentException(
                    "La combinación de " + elemento + " no alcanza el contraste mínimo 4.5:1");
        }
    }

    private static void exigirTintaSobre(String fondo, String elemento) {
        if (Math.max(ratio("#000000", fondo), ratio("#FFFFFF", fondo)) < TEXTO_NORMAL) {
            throw new IllegalArgumentException(
                    "El color de " + elemento + " no admite texto legible con contraste mínimo 4.5:1");
        }
    }

    private static double ratio(String a, String b) {
        double primero = luminancia(a);
        double segundo = luminancia(b);
        return (Math.max(primero, segundo) + .05) / (Math.min(primero, segundo) + .05);
    }

    private static double luminancia(String color) {
        double rojo = canal(color.substring(1, 3));
        double verde = canal(color.substring(3, 5));
        double azul = canal(color.substring(5, 7));
        return .2126 * rojo + .7152 * verde + .0722 * azul;
    }

    private static double canal(String valor) {
        double srgb = Integer.parseInt(valor, 16) / 255d;
        return srgb <= .04045 ? srgb / 12.92 : Math.pow((srgb + .055) / 1.055, 2.4);
    }
}
