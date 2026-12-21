package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.ReglaCoberturaRequest;
import com.policalum.erp.domain.model.ProductoCobertura;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.ProductoCoberturaRepository;
import com.policalum.erp.infrastructure.repository.ProductoRepository;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ReglaCoberturaService {
    private final ProductoCoberturaRepository reglas;
    private final ProductoRepository productos;

    @Transactional
    public ProductoCobertura guardar(ReglaCoberturaRequest request) {
        var producto = productos.findById(request.productoId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
        ProductoCobertura regla = reglas.findByProductoId(request.productoId())
                .orElseGet(ProductoCobertura::new);
        regla.setProducto(producto);
        regla.setLargoMm(request.largoMm());
        regla.setAnchoMm(request.anchoMm());
        regla.setTraslapeMm(request.traslapeMm());
        regla.setMermaPorcentaje(request.mermaPorcentaje());
        regla.setOrientaciones(request.orientaciones());
        regla.setActivo(request.activo());
        return reglas.save(regla);
    }

    @Transactional(readOnly = true)
    public ProductoCobertura obtener(UUID productoId) {
        return reglas.findByProductoId(productoId)
                .orElseThrow(() -> new ResourceNotFoundException("Regla de cobertura no configurada"));
    }
}
