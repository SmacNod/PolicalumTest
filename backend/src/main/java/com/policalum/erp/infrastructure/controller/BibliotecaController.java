package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.service.VectorLocal;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.infrastructure.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/biblioteca")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') or (hasRole('MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication,'biblioteca','leer'))")
public class BibliotecaController {
    private final JdbcTemplate db;
    private final UserRepository usuarios;
    private final VectorLocal vector;
    public record Fragmento(@Min(1) int pagina,@NotBlank @Size(max=120) String seccion,@NotBlank @Size(max=2000) String contenido) {}
    public record Version(@NotBlank @Size(max=160) String titulo,@Min(1) int version,UUID sede,boolean trabajadores,
                          @NotNull LocalDate desde,LocalDate hasta,@NotEmpty @Size(max=50) List<@NotNull @Valid Fragmento> fragmentos) {}

    private User actual(Authentication a) {
        return usuarios.findByEmailAndActivoTrue(a.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
    }
    private User admin(Authentication a) {
        var u = actual(a);
        if (u.getRol().getNombre()!=RolNombre.ROLE_ADMIN) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return u;
    }

    @PostMapping @PreAuthorize("hasRole('ADMIN')") @Transactional
    public UUID guardar(@Valid @RequestBody Version v, Authentication a) {
        var u = admin(a);
        if (v.hasta()!=null && v.hasta().isBefore(v.desde())) throw new IllegalArgumentException("Vigencia incorrecta");
        UUID id = UUID.randomUUID();
        db.update("insert into ia_documento(id,titulo,version,sede_id,trabajadores,desde,hasta,autor) values(?,?,?,?,?,?,?,?)",
                id,v.titulo().trim(),v.version(),v.sede(),v.trabajadores(),v.desde(),v.hasta(),u.getId());
        for (var f:v.fragmentos()) db.update("insert into ia_fragmento(id,documento,pagina,seccion,contenido) values(?,?,?,?,?)",
                UUID.randomUUID(),id,f.pagina(),f.seccion(),f.contenido());
        return id;
    }

    @GetMapping("/gestion") @PreAuthorize("hasRole('ADMIN')")
    public Object gestion(Authentication a) {
        admin(a);
        return db.queryForList("select id,titulo,version,sede_id,trabajadores,desde,hasta,aprobado_en,retirado from ia_documento order by titulo,version desc limit 200");
    }

    @GetMapping("/gestion/{id}") @PreAuthorize("hasRole('ADMIN')")
    public Object previa(@PathVariable UUID id,Authentication a) {
        admin(a);
        return db.queryForList("select pagina,seccion,contenido from ia_fragmento where documento=? order by pagina,seccion",id);
    }

    @PostMapping("/{id}/aprobar") @PreAuthorize("hasRole('ADMIN')") @Transactional
    public void aprobar(@PathVariable UUID id,Authentication a) {
        var u = admin(a);
        if (db.update("update ia_documento set aprobado_en=now(), aprobado_por=? where id=? and aprobado_en is null and not retirado",u.getId(),id)!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
    }

    @PostMapping("/{id}/retirar") @PreAuthorize("hasRole('ADMIN')") @Transactional
    public void retirar(@PathVariable UUID id,Authentication a) {
        var u=admin(a);
        db.update("update ia_documento set retirado=true, retirado_por=?, retirado_en=now() where id=? and not retirado",u.getId(),id);
    }

    @PostMapping("/{id}/indexar") @PreAuthorize("hasRole('ADMIN')") @Transactional
    public void indexar(@PathVariable UUID id,Authentication a) {
        admin(a);
        if (!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from pg_extension where extname='vector')",Boolean.class)))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"pgvector no está disponible");
        var filas = db.queryForList("select id,contenido from ia_fragmento where documento=? order by id",id);
        if (filas.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var vectores = vector.calcular(filas.stream().map(r -> (String)r.get("contenido")).toList());
        for (int i=0;i<filas.size();i++) db.update("update ia_fragmento set modelo='embeddinggemma', embedding=cast(? as vector) where id=?",
                vectores.get(i),filas.get(i).get("id"));
    }

    // Una versión retirada nunca reactiva una anterior. La selección se hace antes de recuperar texto.
    static final String FUENTES = """
        with actuales as (
          select distinct on (titulo) * from ia_documento where aprobado_en is not null and desde<=current_date
          order by titulo, version desc
        ), permitidas as materialized (
          select d.id documento,d.titulo,d.version,f.id,f.pagina,f.seccion,f.contenido,f.indice
          from actuales d join ia_fragmento f on f.documento=d.id
          where not d.retirado and (d.hasta is null or d.hasta>=current_date)
          and (? or (d.trabajadores and (d.sede_id is null or d.sede_id=?)))
        )
        """;
    private static final String CAMPOS="p.documento,p.titulo,p.version,p.id,p.pagina,p.seccion,p.contenido";
    @GetMapping
    public List<Map<String,Object>> buscar(@RequestParam String q,@RequestParam(defaultValue="false") boolean semantica,Authentication a) {
        if (q.isBlank() || q.length()>200) throw new IllegalArgumentException("Consulta de 1 a 200 caracteres");
        var u = actual(a);
        boolean admin = u.getRol().getNombre()==RolNombre.ROLE_ADMIN;
        UUID sede = u.getSede()==null ? null : u.getSede().getId();
        if (!admin && sede==null) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (semantica && !Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from pg_extension where extname='vector')",Boolean.class)))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"pgvector no está disponible");
        if (semantica) return db.queryForList(FUENTES+"select "+CAMPOS+" "+"""
             from permitidas p join ia_fragmento f on f.id=p.id where f.modelo='embeddinggemma' and f.embedding is not null
             order by f.embedding <=> cast(? as vector) limit 5
            """,admin,sede,vector.calcular(List.of(q)).get(0));
        return db.queryForList(FUENTES+"select "+CAMPOS+" "+"""
             from permitidas p, websearch_to_tsquery('spanish',?) consulta
             where p.indice @@ consulta order by ts_rank(p.indice,consulta) desc,p.id limit 8
            """,admin,sede,q);
    }

    @GetMapping("/fuentes/{id}")
    public Object fuente(@PathVariable UUID id,Authentication a) {
        var u = actual(a);
        boolean admin = u.getRol().getNombre()==RolNombre.ROLE_ADMIN;
        UUID sede = u.getSede()==null ? null : u.getSede().getId();
        if (!admin && sede==null) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return db.queryForList(FUENTES+"select "+CAMPOS+" from permitidas p where p.id=?",admin,sede,id)
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
