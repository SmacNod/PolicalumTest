package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.CmsEnlaceDTO;
import com.policalum.erp.application.dto.request.CmsFooterGrupoDTO;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

final class CmsContenido {

    private static final Set<String> RUTAS = Set.of(
            "/", "/proceso", "/materiales", "/catalogo", "/calculadora", "/aplicaciones",
            "/carrito", "/cotizar", "/servicios", "/portafolio", "/contacto", "/privacidad",
            "/terminos", "/envios", "/reclamaciones", "/nosotros", "/blog", "/garantia",
            "/faq", "/cookies", "/seguridad", "/cambios", "/seguimiento", "/cuenta"
    );

    private CmsContenido() {}

    static List<CmsEnlaceDTO> enlaces(List<CmsEnlaceDTO> entrada) {
        if (entrada == null) return List.of();
        return entrada.stream()
                .filter(item -> item != null && item.etiqueta() != null && !item.etiqueta().isBlank()
                        && RUTAS.contains(item.ruta()))
                .map(item -> new CmsEnlaceDTO(item.etiqueta().trim(), item.ruta(), item.orden(), item.visible() != null && item.visible()))
                .sorted(Comparator.comparing(CmsEnlaceDTO::orden).thenComparing(CmsEnlaceDTO::etiqueta))
                .limit(16)
                .toList();
    }

    static List<CmsFooterGrupoDTO> grupos(List<CmsFooterGrupoDTO> entrada) {
        if (entrada == null) return List.of();
        return entrada.stream()
                .filter(item -> item != null && item.titulo() != null && !item.titulo().isBlank())
                .map(item -> new CmsFooterGrupoDTO(item.titulo().trim(), item.orden(), enlaces(item.enlaces())))
                .filter(item -> !item.enlaces().isEmpty())
                .sorted(Comparator.comparing(CmsFooterGrupoDTO::orden).thenComparing(CmsFooterGrupoDTO::titulo))
                .limit(6)
                .toList();
    }

    static String csvRutas() {
        return RUTAS.stream().sorted().collect(Collectors.joining(", "));
    }
}
