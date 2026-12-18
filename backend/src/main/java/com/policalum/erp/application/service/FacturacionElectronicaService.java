package com.policalum.erp.application.service;

import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import com.policalum.erp.application.service.SunatFacturacionClient.Escenario;
import java.util.UUID;

public interface FacturacionElectronicaService {
    FacturacionElectronicaPanelDTO panel(String email, UUID sedeId);
    Comprobante emitir(String email, UUID ventaId, Escenario escenario);
    Comprobante consultar(String email, UUID id);
    Archivo evidencia(String email, UUID id, String formato);

    record Archivo(String nombre, String tipo, byte[] contenido) {}
}
