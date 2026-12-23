package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.domain.model.UbigeoCatalogo;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/ubigeos")
public class UbigeoController {
    @GetMapping
    public List<UbigeoCatalogo.Ubigeo> listar() {
        return UbigeoCatalogo.distritos();
    }
}
