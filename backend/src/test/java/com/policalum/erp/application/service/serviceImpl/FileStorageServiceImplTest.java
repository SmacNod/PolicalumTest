package com.policalum.erp.application.service.serviceImpl;

import static org.junit.jupiter.api.Assertions.*;

import com.policalum.erp.exception.FileStorageException;
import com.policalum.erp.infrastructure.config.FileStorageProperties;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

/**
 * Almacenamiento local de adjuntos. Usa una carpeta temporal real (@TempDir): sin BD ni Spring,
 * y cada test arranca con el directorio vacío.
 */
class FileStorageServiceImplTest {

    @TempDir Path raiz;
    Path base;
    FileStorageProperties props;
    FileStorageServiceImpl service;

    @BeforeEach
    void setUp() throws IOException {
        base = Files.createDirectories(raiz.resolve("uploads"));
        props = new FileStorageProperties();
        props.setBasePath(base.toString());
        props.setMaxFileSizeBytes(1024);
        service = new FileStorageServiceImpl(props);
    }

    private MockMultipartFile archivo(String nombre, int bytes) {
        return new MockMultipartFile("file", nombre, "application/pdf", new byte[bytes]);
    }

    private MockMultipartFile pdfValido(String nombre, int bytes) {
        byte[] contenido = new byte[Math.max(bytes, 5)];
        contenido[0] = '%'; contenido[1] = 'P'; contenido[2] = 'D'; contenido[3] = 'F'; contenido[4] = '-';
        return new MockMultipartFile("file", nombre, "application/pdf", contenido);
    }

    // ---------------------------------------------------------------- guardar

    @Test
    void guardar_valido_escribeEnSubcarpetaAnioMesConNombreUnico() throws IOException {
        byte[] contenido = "%PDF-1.7\ncontenido".getBytes(StandardCharsets.UTF_8);
        String ruta = service.guardar(new MockMultipartFile("file", "Factura F001.PDF", "application/pdf", contenido), "compras");

        LocalDate hoy = LocalDate.now();
        assertTrue(ruta.startsWith(String.format("compras/%04d/%02d/", hoy.getYear(), hoy.getMonthValue())));
        assertTrue(ruta.endsWith(".pdf"), "la extensión se normaliza a minúsculas");
        assertFalse(ruta.contains("Factura"), "no se usa el nombre original en disco");
        assertArrayEquals(contenido, Files.readAllBytes(base.resolve(ruta)));
    }

    @Test
    void guardar_dosVecesElMismoNombre_noSePisan() {
        String a = service.guardar(pdfValido("x.pdf", 10), "compras");
        String b = service.guardar(pdfValido("x.pdf", 10), "compras");

        assertNotEquals(a, b);
    }

    @Test
    void guardar_vacio_lanzaFileStorageException() {
        assertThrows(FileStorageException.class, () -> service.guardar(archivo("x.pdf", 0), "compras"));
    }

    @Test
    void guardar_nulo_lanzaFileStorageException() {
        assertThrows(FileStorageException.class, () -> service.guardar(null, "compras"));
    }

    @Test
    void guardar_excedeTamanoMaximo_lanzaFileStorageException() {
        assertThrows(FileStorageException.class, () -> service.guardar(archivo("x.pdf", 1025), "compras"));
    }

    @Test
    void guardar_enElLimiteDeTamano_seAcepta() {
        assertNotNull(service.guardar(pdfValido("x.pdf", 1024), "compras"));
    }

    @Test
    void guardar_extensionNoPermitida_lanzaFileStorageException() {
        FileStorageException ex = assertThrows(FileStorageException.class, () -> service.guardar(archivo("script.exe", 10), "compras"));
        assertTrue(ex.getMessage().contains(".exe"));
    }

    @Test
    void guardar_sinExtension_lanzaFileStorageException() {
        assertThrows(FileStorageException.class, () -> service.guardar(archivo("README", 10), "compras"));
    }

    @Test
    void guardar_archivoOcultoSinExtension_noSeTomaComoExtension() {
        assertThrows(FileStorageException.class, () -> service.guardar(archivo(".pdf", 10), "compras"));
    }

    @Test
    void guardar_subcarpetaConTraversal_lanzaFileStorageExceptionSinEscribirFuera() {
        assertThrows(FileStorageException.class, () -> service.guardar(archivo("x.pdf", 10), "../../fuera"));
        assertFalse(Files.exists(raiz.getParent().resolve("fuera")));
    }

    // ---------------------------------------------------------------- cargar

    @Test
    void cargar_existente_devuelveRecursoLegible() throws IOException {
        String ruta = service.guardar(pdfValido("a.pdf", 10), "compras");

        Resource r = service.cargar(ruta);

        assertTrue(r.exists());
        try (var entrada = r.getInputStream()) {
            assertTrue(new String(entrada.readAllBytes()).startsWith("%PDF-"));
        }
    }

    @Test
    void cargar_inexistente_lanzaFileStorageException() {
        assertThrows(FileStorageException.class, () -> service.cargar("compras/2026/01/no-existe.pdf"));
    }

    @Test
    void cargar_rutaConTraversal_lanzaFileStorageException() throws IOException {
        Files.writeString(raiz.resolve("secreto.txt"), "x");

        assertThrows(FileStorageException.class, () -> service.cargar("../secreto.txt"));
    }

    // ---------------------------------------------------------------- eliminar / existe

    @Test
    void eliminar_existente_borraYExisteDevuelveFalse() {
        String ruta = service.guardar(pdfValido("a.pdf", 10), "compras");
        assertTrue(service.existe(ruta));

        service.eliminar(ruta);

        assertFalse(service.existe(ruta));
    }

    @Test
    void eliminar_inexistente_noLanza() {
        assertDoesNotThrow(() -> service.eliminar("compras/nada.pdf"));
    }

    @Test
    void eliminar_rutaConTraversal_noBorraFueraDelAlmacenamiento() throws IOException {
        Path fuera = Files.writeString(raiz.resolve("no-borrar.txt"), "x");

        try {
            service.eliminar("../no-borrar.txt");
        } catch (FileStorageException esperado) {
            // también es aceptable rechazar la ruta
        }

        assertTrue(Files.exists(fuera));
    }

    @Test
    void guardarFijo_reemplazaElMismoNombreYDescartaLaOtraExtension() throws IOException {
        MockMultipartFile png = new MockMultipartFile("archivo", "C:\\Users\\Nancy\\logo.PNG", "image/png",
                new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A});
        assertEquals("empresa/logo.png", service.guardarFijo(png, "empresa/logo"));

        MockMultipartFile webp = new MockMultipartFile("archivo", "logo.webp", "image/webp",
                new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'});
        String segunda = service.guardarFijo(webp, "empresa/logo");
        service.descartarVariantes(segunda);

        assertEquals("empresa/logo.webp", segunda);
        assertTrue(Files.exists(base.resolve("empresa/logo.webp")));
        assertFalse(Files.exists(base.resolve("empresa/logo.png")));
        assertEquals(12, Files.size(base.resolve("empresa/logo.webp")));
    }

    @Test
    void guardar_pdfConContenidoNoPdf_lanzaFileStorageException() {
        MockMultipartFile falso = new MockMultipartFile("file", "factura.pdf", "application/pdf",
                "esto no es un pdf".getBytes(StandardCharsets.UTF_8));

        assertThrows(FileStorageException.class, () -> service.guardar(falso, "compras"));
    }

    @Test
    void guardar_mimeIncompatibleConContenido_lanzaFileStorageException() {
        MockMultipartFile falso = new MockMultipartFile("file", "factura.pdf", "image/png",
                "%PDF-1.7".getBytes(StandardCharsets.US_ASCII));

        assertThrows(FileStorageException.class, () -> service.guardar(falso, "compras"));
    }
}
