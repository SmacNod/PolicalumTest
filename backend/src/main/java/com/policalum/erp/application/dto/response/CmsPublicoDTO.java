package com.policalum.erp.application.dto.response;

import com.policalum.erp.application.dto.request.ColoresSitioDTO;
import com.policalum.erp.application.dto.request.DiaAtencionDTO;
import com.policalum.erp.application.dto.request.CmsEnlaceDTO;
import com.policalum.erp.application.dto.request.CmsFooterGrupoDTO;
import java.util.List;

public record CmsPublicoDTO(
        String primaryColor,
        String secondaryColor,
        int baseFontSize,
        String themeMode,
        String aviso,
        boolean avisoActivo,
        String banner,
        String resumen,
        String horarioSemana,
        String horarioSabado,
        String facebook,
        String instagram,
        String linkedin,
        String youtube,
        String correoSoporte,
        String textoPrivacidad,
        String textoTerminos,
        String textoGarantia,
        String textoFaq,
        String heroKicker,
        String heroTitulo,
        String heroTexto,
        String heroImagen,
        String heroCtaPrincipal,
        String heroRutaPrincipal,
        String heroCtaSecundaria,
        String heroRutaSecundaria,
        List<CmsEnlaceDTO> navegacion,
        List<CmsFooterGrupoDTO> footerGrupos,
        String seoTitulo,
        String seoDescripcion,
        String seoImagen,
        String materialesKicker,
        String materialesTitulo,
        String materialesTexto,
        List<MaterialPublicoDTO> materiales,
        AtencionPublicaDTO atencion,
        List<DiaAtencionDTO> dias,
        String avisoImagen,
        ColoresSitioDTO colores,
        String revision
) {
    /** Compatibilidad con consumidores y pruebas creados antes del CMS estructurado. */
    public CmsPublicoDTO(
            String primaryColor, String secondaryColor, int baseFontSize, String themeMode,
            String aviso, boolean avisoActivo, String banner, String resumen,
            String horarioSemana, String horarioSabado, String facebook, String instagram,
            String linkedin, String youtube, String correoSoporte, String textoPrivacidad,
            String textoTerminos, String textoGarantia, String textoFaq, String heroKicker,
            String heroTitulo, String heroTexto, String heroImagen, String materialesKicker,
            String materialesTitulo, String materialesTexto, List<MaterialPublicoDTO> materiales,
            AtencionPublicaDTO atencion, List<DiaAtencionDTO> dias, String avisoImagen,
            ColoresSitioDTO colores, String revision) {
        this(primaryColor, secondaryColor, baseFontSize, themeMode, aviso, avisoActivo, banner, resumen,
                horarioSemana, horarioSabado, facebook, instagram, linkedin, youtube, correoSoporte,
                textoPrivacidad, textoTerminos, textoGarantia, textoFaq, heroKicker, heroTitulo, heroTexto, heroImagen,
                null, null, null, null, List.of(), List.of(), null, null, null,
                materialesKicker, materialesTitulo, materialesTexto, materiales, atencion, dias, avisoImagen, colores, revision);
    }

    public CmsPublicoDTO conRevision(String valor) {
        return new CmsPublicoDTO(
                primaryColor, secondaryColor, baseFontSize, themeMode, aviso, avisoActivo, banner, resumen,
                horarioSemana, horarioSabado, facebook, instagram, linkedin, youtube, correoSoporte,
                textoPrivacidad, textoTerminos, textoGarantia, textoFaq, heroKicker, heroTitulo, heroTexto, heroImagen,
                heroCtaPrincipal, heroRutaPrincipal, heroCtaSecundaria, heroRutaSecundaria, navegacion, footerGrupos,
                seoTitulo, seoDescripcion, seoImagen,
                materialesKicker, materialesTitulo, materialesTexto, materiales, atencion, dias, avisoImagen,
                colores, valor);
    }
}
