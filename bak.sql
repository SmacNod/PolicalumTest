--
-- PostgreSQL database dump
--

-- Dumped from database version 16.14
-- Dumped by pg_dump version 17.5

-- Started on 2026-12-17 14:25:55

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 215 (class 1259 OID 16700)
-- Name: almacenes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.almacenes (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    descripcion text,
    nombre character varying(100) NOT NULL,
    sede_id uuid NOT NULL,
    created_at timestamp(6) without time zone
);


ALTER TABLE public.almacenes OWNER TO postgres;

--
-- TOC entry 216 (class 1259 OID 16707)
-- Name: audit_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log (
    id uuid NOT NULL,
    accion character varying(20) NOT NULL,
    created_at timestamp(6) without time zone,
    datos_json jsonb,
    registro_id uuid NOT NULL,
    tabla character varying(100) NOT NULL,
    user_agent text,
    user_id uuid,
    CONSTRAINT audit_log_accion_check CHECK (((accion)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying, 'LOGIN'::character varying, 'LOGOUT'::character varying, 'ACCESS'::character varying])::text[])))
);


ALTER TABLE public.audit_log OWNER TO postgres;

--
-- TOC entry 217 (class 1259 OID 16715)
-- Name: catalogo_fracciones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.catalogo_fracciones (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    factor_descuento_kardex numeric(5,4) NOT NULL,
    nombre_fraccion character varying(50) NOT NULL,
    precio_venta numeric(12,2) NOT NULL,
    producto_id uuid NOT NULL,
    en_oferta boolean,
    oferta_porcentaje numeric(5,2),
    precio_oferta numeric(12,2)
);


ALTER TABLE public.catalogo_fracciones OWNER TO postgres;

--
-- TOC entry 218 (class 1259 OID 16720)
-- Name: categorias; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categorias (
    id uuid NOT NULL,
    activa boolean NOT NULL,
    nombre character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    parent_id uuid
);


ALTER TABLE public.categorias OWNER TO postgres;

--
-- TOC entry 250 (class 1259 OID 51307)
-- Name: chat_lineas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_lineas (
    id uuid NOT NULL,
    autor character varying(12) NOT NULL,
    autor_nombre character varying(120),
    conversacion_id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    texto character varying(2000) NOT NULL,
    CONSTRAINT chat_lineas_autor_check CHECK (((autor)::text = ANY ((ARRAY['CLIENTE'::character varying, 'EQUIPO'::character varying])::text[])))
);


ALTER TABLE public.chat_lineas OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16725)
-- Name: clientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.clientes (
    id uuid NOT NULL,
    celular character varying(15),
    created_at timestamp(6) without time zone,
    direccion character varying(255),
    email character varying(150),
    nombre character varying(150) NOT NULL,
    numero_documento character varying(20),
    tipo_documento character varying(10),
    activo boolean DEFAULT true
);


ALTER TABLE public.clientes OWNER TO postgres;

--
-- TOC entry 251 (class 1259 OID 51316)
-- Name: cms_ajustes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cms_ajustes (
    id smallint NOT NULL,
    banner character varying(180),
    color_primario character varying(7) NOT NULL,
    color_secundario character varying(7) NOT NULL,
    colores_json text,
    correo_soporte character varying(150),
    facebook character varying(200),
    hero_kicker character varying(80),
    hero_texto character varying(400),
    hero_titulo character varying(180),
    horario_sabado character varying(80),
    horario_semana character varying(80),
    identidad_propia boolean,
    instagram character varying(200),
    linkedin character varying(200),
    materiales_json text,
    materiales_kicker character varying(80),
    materiales_texto character varying(400),
    materiales_titulo character varying(180),
    modo character varying(20) NOT NULL,
    origen_empresa text,
    resumen character varying(500),
    tamano_base integer NOT NULL,
    texto_faq text,
    texto_garantia text,
    texto_privacidad text,
    texto_terminos text,
    web_direccion character varying(300),
    web_email character varying(150),
    web_nombre character varying(150),
    web_razon_social character varying(200),
    web_ruc character varying(11),
    web_telefono character varying(20),
    web_ubigeo character varying(6),
    youtube character varying(200)
);


ALTER TABLE public.cms_ajustes OWNER TO postgres;

--
-- TOC entry 252 (class 1259 OID 51323)
-- Name: compra_adjuntos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.compra_adjuntos (
    id uuid NOT NULL,
    content_type character varying(100),
    created_at timestamp(6) without time zone,
    nombre_original character varying(255) NOT NULL,
    tamano_bytes bigint,
    tipo character varying(30) NOT NULL,
    url_archivo character varying(500) NOT NULL,
    compra_id uuid NOT NULL,
    subido_por uuid NOT NULL
);


ALTER TABLE public.compra_adjuntos OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16732)
-- Name: compras; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.compras (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado_pago character varying(30) NOT NULL,
    estado_recepcion character varying(30) NOT NULL,
    numero_factura_proveedor character varying(50),
    observaciones text,
    subtotal_neto numeric(12,2) NOT NULL,
    total numeric(12,2),
    total_igv numeric(12,2) NOT NULL,
    proveedor_id uuid NOT NULL,
    sede_id uuid NOT NULL,
    user_id uuid NOT NULL,
    estado_compra character varying(20) NOT NULL,
    fecha_anulacion timestamp(6) without time zone,
    fecha_emision date NOT NULL,
    fecha_vencimiento_pago date,
    moneda character varying(5) NOT NULL,
    motivo_anulacion text,
    numero_orden_compra character varying(20),
    updated_at timestamp(6) without time zone,
    anulado_por uuid,
    CONSTRAINT compras_estado_compra_check CHECK (((estado_compra)::text = ANY ((ARRAY['BORRADOR'::character varying, 'RECIBIDA'::character varying, 'ANULADA'::character varying])::text[]))),
    CONSTRAINT compras_estado_pago_check CHECK (((estado_pago)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PAGADO_PARCIAL'::character varying, 'PAGADO'::character varying])::text[]))),
    CONSTRAINT compras_estado_recepcion_check CHECK (((estado_recepcion)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'RECIBIDO_PARCIAL'::character varying, 'RECIBIDO'::character varying])::text[]))),
    CONSTRAINT compras_moneda_check CHECK (((moneda)::text = ANY ((ARRAY['PEN'::character varying, 'USD'::character varying, 'EUR'::character varying])::text[])))
);


ALTER TABLE public.compras OWNER TO postgres;

--
-- TOC entry 253 (class 1259 OID 51332)
-- Name: concepto_cotizacion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.concepto_cotizacion (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    nombre character varying(80) NOT NULL,
    orden integer NOT NULL,
    tipo character varying(20) NOT NULL,
    valor numeric(12,2) NOT NULL,
    CONSTRAINT concepto_cotizacion_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['MONTO'::character varying, 'PORCENTAJE'::character varying])::text[])))
);


ALTER TABLE public.concepto_cotizacion OWNER TO postgres;

--
-- TOC entry 254 (class 1259 OID 51338)
-- Name: configuracion_empresa; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_empresa (
    id bigint NOT NULL,
    direccion_fiscal character varying(300),
    email character varying(150),
    logo_url character varying(500),
    nombre_comercial character varying(150) NOT NULL,
    razon_social character varying(200),
    ruc character varying(11),
    telefono character varying(20),
    ubigeo character varying(6),
    updated_at timestamp(6) without time zone,
    actualizado_por uuid
);


ALTER TABLE public.configuracion_empresa OWNER TO postgres;

--
-- TOC entry 255 (class 1259 OID 51345)
-- Name: configuracion_finanzas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_finanzas (
    id bigint NOT NULL,
    meses_historicos_proyeccion integer NOT NULL,
    meses_proyeccion_default integer NOT NULL,
    meses_proyeccion_max integer NOT NULL,
    updated_at timestamp(6) without time zone,
    actualizado_por uuid
);


ALTER TABLE public.configuracion_finanzas OWNER TO postgres;

--
-- TOC entry 256 (class 1259 OID 51350)
-- Name: configuracion_inventario; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_inventario (
    id bigint NOT NULL,
    min_caracteres_justificacion integer NOT NULL,
    umbral_justificacion_ajuste numeric(12,2) NOT NULL,
    updated_at timestamp(6) without time zone,
    actualizado_por uuid
);


ALTER TABLE public.configuracion_inventario OWNER TO postgres;

--
-- TOC entry 257 (class 1259 OID 51355)
-- Name: configuracion_reportes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_reportes (
    id bigint NOT NULL,
    max_filas_exportacion integer NOT NULL,
    updated_at timestamp(6) without time zone,
    actualizado_por uuid
);


ALTER TABLE public.configuracion_reportes OWNER TO postgres;

--
-- TOC entry 258 (class 1259 OID 51360)
-- Name: configuracion_rrhh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_rrhh (
    id bigint NOT NULL,
    dias_laborables jsonb,
    politica_division character varying(20) NOT NULL,
    tratamiento_ausencias character varying(30) NOT NULL,
    updated_at timestamp(6) without time zone,
    actualizado_por uuid,
    CONSTRAINT configuracion_rrhh_politica_division_check CHECK (((politica_division)::text = ANY ((ARRAY['DIAS_30'::character varying, 'DIAS_CALENDARIO'::character varying, 'DIAS_LABORABLES'::character varying])::text[]))),
    CONSTRAINT configuracion_rrhh_tratamiento_ausencias_check CHECK (((tratamiento_ausencias)::text = ANY ((ARRAY['NO_AFECTA'::character varying, 'DESCUENTO_DIAS_SIN_MARCACION'::character varying])::text[])))
);


ALTER TABLE public.configuracion_rrhh OWNER TO postgres;

--
-- TOC entry 259 (class 1259 OID 51369)
-- Name: configuracion_ventas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.configuracion_ventas (
    id bigint NOT NULL,
    preforma_minutos_default integer NOT NULL,
    preforma_minutos_max integer NOT NULL,
    preforma_minutos_min integer NOT NULL,
    updated_at timestamp(6) without time zone,
    vigencia_cotizacion_dias integer NOT NULL,
    actualizado_por uuid
);


ALTER TABLE public.configuracion_ventas OWNER TO postgres;

--
-- TOC entry 260 (class 1259 OID 51374)
-- Name: conversaciones_web; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.conversaciones_web (
    id uuid NOT NULL,
    archivado boolean,
    clave character varying(36) NOT NULL,
    cliente_escribe_hasta timestamp(6) without time zone,
    cliente_id uuid,
    correo character varying(150) NOT NULL,
    created_at timestamp(6) without time zone,
    dispositivo character varying(40),
    empresa character varying(150),
    equipo_escribe_hasta timestamp(6) without time zone,
    estado character varying(20),
    marcado_no_leido boolean,
    no_leidos_cliente integer NOT NULL,
    no_leidos_equipo integer NOT NULL,
    nombre character varying(120) NOT NULL,
    telefono character varying(20),
    ultimo_mensaje_at timestamp(6) without time zone,
    ultimo_texto character varying(180)
);


ALTER TABLE public.conversaciones_web OWNER TO postgres;

--
-- TOC entry 261 (class 1259 OID 51381)
-- Name: correlativos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.correlativos (
    clave character varying(40) NOT NULL,
    ultimo bigint NOT NULL,
    updated_at timestamp(6) without time zone
);


ALTER TABLE public.correlativos OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16741)
-- Name: cotizaciones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cotizaciones (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(30) NOT NULL,
    fecha_vigencia date NOT NULL,
    observaciones text,
    total numeric(12,2),
    cliente_id uuid,
    sede_id uuid NOT NULL,
    user_id uuid NOT NULL,
    venta_id uuid,
    canal character varying(20),
    cantidad_piezas numeric(12,4),
    contacto_correo character varying(150),
    contacto_razon_social character varying(200),
    contacto_ruc character varying(11),
    contacto_telefono character varying(20),
    distrito character varying(80),
    modificada boolean NOT NULL,
    movilidad_monto numeric(12,2),
    nota_cambio text,
    otros_detalle text,
    otros_monto numeric(12,2),
    subtotal_materiales numeric(12,2),
    utilidad_monto numeric(12,2),
    utilidad_porcentaje numeric(6,2),
    CONSTRAINT cotizaciones_canal_check CHECK (((canal)::text = ANY ((ARRAY['INTERNO'::character varying, 'WEB'::character varying])::text[]))),
    CONSTRAINT cotizaciones_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'EMITIDA'::character varying, 'ACEPTADA'::character varying, 'RECHAZADA'::character varying, 'NO_COMPRADO'::character varying, 'VENCIDA'::character varying, 'CONVERTIDA'::character varying])::text[])))
);


ALTER TABLE public.cotizaciones OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 16749)
-- Name: detalle_compra; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_compra (
    id uuid NOT NULL,
    igv_linea numeric(12,2) NOT NULL,
    porcentaje_igv numeric(5,2),
    precio_unitario_con_igv numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    valor_unitario_neto numeric(12,4) NOT NULL,
    almacen_id uuid NOT NULL,
    compra_id uuid NOT NULL,
    producto_id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    cantidad_recibida numeric(12,4),
    fraccion_id uuid,
    factor_historico numeric(5,4),
    presentacion_historica character varying(50)
);


ALTER TABLE public.detalle_compra OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16754)
-- Name: detalle_cotizacion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_cotizacion (
    id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    igv_linea numeric(12,2) NOT NULL,
    porcentaje_igv numeric(5,2),
    precio_unitario_con_igv numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    valor_unitario_neto numeric(12,4) NOT NULL,
    cotizacion_id uuid NOT NULL,
    fraccion_id uuid,
    producto_id uuid,
    servicio_id uuid
);


ALTER TABLE public.detalle_cotizacion OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 16759)
-- Name: detalle_devolucion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_devolucion (
    id uuid NOT NULL,
    cantidad_devuelta numeric(12,4) NOT NULL,
    estado_producto character varying(20) NOT NULL,
    observacion text,
    precio_unitario_ref numeric(12,2) NOT NULL,
    detalle_venta_id uuid NOT NULL,
    devolucion_id uuid NOT NULL,
    fraccion_id uuid,
    producto_id uuid,
    cantidad_stock numeric(12,4),
    subtotal numeric(12,2),
    almacen_id uuid,
    CONSTRAINT detalle_devolucion_estado_producto_check CHECK (((estado_producto)::text = ANY ((ARRAY['BUENO'::character varying, 'DAÑADO'::character varying, 'USADO'::character varying])::text[])))
);


ALTER TABLE public.detalle_devolucion OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 16767)
-- Name: detalle_preforma; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_preforma (
    id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    igv_linea numeric(12,2) NOT NULL,
    nota_cambio text,
    porcentaje_igv numeric(5,2),
    precio_unitario_con_igv numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    valor_unitario_neto numeric(12,4) NOT NULL,
    fraccion_id uuid,
    preforma_id uuid NOT NULL,
    producto_id uuid,
    servicio_id uuid
);


ALTER TABLE public.detalle_preforma OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 16774)
-- Name: detalle_venta; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_venta (
    id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    igv_linea numeric(12,2) NOT NULL,
    porcentaje_igv numeric(5,2),
    precio_unitario_con_igv numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    valor_unitario_neto numeric(12,4) NOT NULL,
    fraccion_id uuid,
    producto_id uuid,
    servicio_id uuid,
    venta_id uuid NOT NULL,
    factor_historico numeric(5,4),
    presentacion_historica character varying(50)
);


ALTER TABLE public.detalle_venta OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 16779)
-- Name: devoluciones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.devoluciones (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(20) NOT NULL,
    fecha_resolucion timestamp(6) without time zone,
    fecha_solicitud timestamp(6) without time zone,
    motivo text NOT NULL,
    observacion_admin text,
    aprobado_por uuid,
    cliente_id uuid,
    sede_id uuid NOT NULL,
    solicitado_por uuid NOT NULL,
    venta_id uuid NOT NULL,
    codigo character varying(20),
    monto_total numeric(12,2),
    CONSTRAINT devoluciones_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'APROBADA'::character varying, 'RECHAZADA'::character varying])::text[])))
);


ALTER TABLE public.devoluciones OWNER TO postgres;

--
-- TOC entry 262 (class 1259 OID 51387)
-- Name: finanzas_cuenta_metodos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_cuenta_metodos (
    cuenta_id uuid NOT NULL,
    metodo_pago character varying(20) NOT NULL,
    CONSTRAINT finanzas_cuenta_metodos_metodo_pago_check CHECK (((metodo_pago)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'YAPE'::character varying, 'PLIN'::character varying, 'SIP_AGORA'::character varying, 'TARJETA'::character varying, 'TRANSFERENCIA'::character varying])::text[])))
);


ALTER TABLE public.finanzas_cuenta_metodos OWNER TO postgres;

--
-- TOC entry 263 (class 1259 OID 51393)
-- Name: finanzas_cuentas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_cuentas (
    id uuid NOT NULL,
    activa boolean NOT NULL,
    created_at timestamp(6) without time zone,
    entidad character varying(100),
    nombre character varying(100) NOT NULL,
    tipo character varying(20) NOT NULL,
    ultimos_digitos character varying(6),
    updated_at timestamp(6) without time zone,
    creado_por uuid,
    sede_id uuid,
    CONSTRAINT finanzas_cuentas_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'BANCO'::character varying, 'BILLETERA_DIGITAL'::character varying])::text[])))
);


ALTER TABLE public.finanzas_cuentas OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 16787)
-- Name: finanzas_cuentas_por_pagar; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_cuentas_por_pagar (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    descripcion text NOT NULL,
    estado character varying(30) NOT NULL,
    fecha_pago timestamp(6) without time zone,
    fecha_vencimiento date,
    metodo_pago character varying(30),
    monto_pagado numeric(12,2),
    monto_total numeric(12,2) NOT NULL,
    referencia_id uuid,
    tipo_referencia character varying(20) NOT NULL,
    pagado_por uuid,
    sede_id uuid NOT NULL,
    compra_id uuid,
    proveedor_id uuid,
    CONSTRAINT finanzas_cuentas_por_pagar_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PAGADO_PARCIAL'::character varying, 'PAGADO'::character varying])::text[]))),
    CONSTRAINT finanzas_cuentas_por_pagar_tipo_referencia_check CHECK (((tipo_referencia)::text = ANY ((ARRAY['COMPRA'::character varying, 'PLANILLA'::character varying, 'SERVICIO'::character varying, 'OTRO'::character varying])::text[])))
);


ALTER TABLE public.finanzas_cuentas_por_pagar OWNER TO postgres;

--
-- TOC entry 264 (class 1259 OID 51399)
-- Name: finanzas_pagos_cxp; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_pagos_cxp (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    fecha_pago timestamp(6) without time zone NOT NULL,
    metodo_pago character varying(20) NOT NULL,
    monto numeric(12,2) NOT NULL,
    observaciones text,
    referencia character varying(100),
    cuenta_por_pagar_id uuid NOT NULL,
    registrado_por uuid,
    CONSTRAINT finanzas_pagos_cxp_metodo_pago_check CHECK (((metodo_pago)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'YAPE'::character varying, 'PLIN'::character varying, 'SIP_AGORA'::character varying, 'TARJETA'::character varying, 'TRANSFERENCIA'::character varying])::text[])))
);


ALTER TABLE public.finanzas_pagos_cxp OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 16796)
-- Name: finanzas_retiros_socio; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_retiros_socio (
    id uuid NOT NULL,
    descripcion text,
    fecha_retiro timestamp(6) without time zone,
    monto_retirado numeric(12,2) NOT NULL,
    origen_fondos character varying(30) NOT NULL,
    admin_id uuid NOT NULL,
    sede_id uuid NOT NULL,
    turno_caja_id uuid,
    created_at timestamp(6) without time zone,
    estado character varying(20),
    fecha_anulacion timestamp(6) without time zone,
    impacto_caja_revertido boolean,
    motivo_anulacion text,
    anulado_por uuid,
    CONSTRAINT finanzas_retiros_socio_estado_check CHECK (((estado)::text = ANY ((ARRAY['REGISTRADO'::character varying, 'ANULADO'::character varying])::text[]))),
    CONSTRAINT finanzas_retiros_socio_origen_fondos_check CHECK (((origen_fondos)::text = ANY ((ARRAY['CAJA_FISICA'::character varying, 'CUENTA_BANCARIA'::character varying])::text[])))
);


ALTER TABLE public.finanzas_retiros_socio OWNER TO postgres;

--
-- TOC entry 265 (class 1259 OID 51408)
-- Name: finanzas_saldos_cuenta; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.finanzas_saldos_cuenta (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    fecha_corte timestamp(6) without time zone NOT NULL,
    observacion character varying(500),
    saldo numeric(12,2) NOT NULL,
    cuenta_id uuid NOT NULL,
    registrado_por uuid
);


ALTER TABLE public.finanzas_saldos_cuenta OWNER TO postgres;

--
-- TOC entry 266 (class 1259 OID 51415)
-- Name: gastos_empresariales; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gastos_empresariales (
    id uuid NOT NULL,
    anulado boolean NOT NULL,
    created_at timestamp(6) without time zone,
    descripcion character varying(255),
    fecha date NOT NULL,
    monto numeric(12,2) NOT NULL,
    tipo character varying(20) NOT NULL,
    user_id uuid,
    sede_id uuid,
    CONSTRAINT gastos_empresariales_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['ALQUILER'::character varying, 'AGUA'::character varying, 'LUZ'::character varying, 'PERSONAL'::character varying, 'OTRO'::character varying])::text[])))
);


ALTER TABLE public.gastos_empresariales OWNER TO postgres;

--
-- TOC entry 267 (class 1259 OID 51421)
-- Name: horario_operativo; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.horario_operativo (
    id smallint NOT NULL,
    activo boolean NOT NULL,
    aviso_imagen character varying(300),
    horario_json text,
    mensaje character varying(180) NOT NULL
);


ALTER TABLE public.horario_operativo OWNER TO postgres;

--
-- TOC entry 286 (class 1259 OID 76551)
-- Name: ia_documento; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ia_documento (
    id uuid NOT NULL,
    titulo character varying(160) NOT NULL,
    version integer NOT NULL,
    sede_id uuid,
    trabajadores boolean DEFAULT false NOT NULL,
    desde date NOT NULL,
    hasta date,
    autor uuid NOT NULL,
    aprobado_por uuid,
    aprobado_en timestamp with time zone,
    retirado boolean DEFAULT false NOT NULL,
    retirado_por uuid,
    retirado_en timestamp with time zone,
    CONSTRAINT ia_documento_check CHECK (((hasta IS NULL) OR (hasta >= desde))),
    CONSTRAINT ia_documento_version_check CHECK ((version > 0))
);


ALTER TABLE public.ia_documento OWNER TO postgres;

--
-- TOC entry 287 (class 1259 OID 76577)
-- Name: ia_fragmento; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ia_fragmento (
    id uuid NOT NULL,
    documento uuid NOT NULL,
    pagina integer NOT NULL,
    seccion character varying(120) NOT NULL,
    contenido text NOT NULL,
    indice tsvector GENERATED ALWAYS AS (to_tsvector('spanish'::regconfig, (((seccion)::text || ' '::text) || contenido))) STORED
);


ALTER TABLE public.ia_fragmento OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 16804)
-- Name: kardex_movimientos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kardex_movimientos (
    id uuid NOT NULL,
    cantidad_movida numeric(12,4) NOT NULL,
    created_at timestamp(6) without time zone,
    observacion text,
    referencia_id uuid,
    stock_resultante numeric(12,4) NOT NULL,
    tipo_movimiento character varying(10) NOT NULL,
    tipo_referencia character varying(20) NOT NULL,
    almacen_id uuid NOT NULL,
    producto_id uuid NOT NULL,
    user_id uuid NOT NULL,
    costo_unitario numeric(12,4),
    precio_venta numeric(12,2),
    factor_historico numeric(5,4),
    presentacion_historica character varying(50),
    detalle_origen_id uuid,
    fraccion_historica_id uuid,
    cantidad_comercial numeric(12,4),
    CONSTRAINT kardex_movimientos_tipo_movimiento_check CHECK (((tipo_movimiento)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SALIDA'::character varying])::text[]))),
    CONSTRAINT kardex_movimientos_tipo_referencia_check CHECK (((tipo_referencia)::text = ANY ((ARRAY['VENTA'::character varying, 'COMPRA'::character varying, 'AJUSTE'::character varying, 'MERMA'::character varying, 'TRANSFERENCIA'::character varying, 'DEVOLUCION'::character varying])::text[])))
);


ALTER TABLE public.kardex_movimientos OWNER TO postgres;

--
-- TOC entry 285 (class 1259 OID 76534)
-- Name: lecturas_aviso; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lecturas_aviso (
    id uuid NOT NULL,
    aviso_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    leida_at timestamp without time zone NOT NULL,
    archivada boolean NOT NULL
);


ALTER TABLE public.lecturas_aviso OWNER TO postgres;

--
-- TOC entry 268 (class 1259 OID 51428)
-- Name: mensajes_web; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mensajes_web (
    id uuid NOT NULL,
    archivado boolean,
    asunto character varying(120) NOT NULL,
    bien character varying(160),
    correo character varying(150) NOT NULL,
    created_at timestamp(6) without time zone,
    direccion character varying(200),
    documento_numero character varying(20),
    documento_tipo character varying(20),
    empresa character varying(150),
    estado character varying(20) NOT NULL,
    gestionado_at timestamp(6) without time zone,
    leido boolean,
    mensaje character varying(2000) NOT NULL,
    monto character varying(40),
    nombre character varying(120) NOT NULL,
    nota_gestion character varying(500),
    pedido character varying(1000),
    telefono character varying(20),
    tipo_mensaje character varying(20),
    CONSTRAINT mensajes_web_estado_check CHECK (((estado)::text = ANY ((ARRAY['NUEVO'::character varying, 'GESTIONADO'::character varying])::text[])))
);


ALTER TABLE public.mensajes_web OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 16813)
-- Name: movilidades; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.movilidades (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    created_at timestamp(6) without time zone,
    marca character varying(50),
    modelo character varying(50),
    placa character varying(10) NOT NULL,
    tipo character varying(30) NOT NULL,
    conductor_id uuid,
    sede_id uuid NOT NULL
);


ALTER TABLE public.movilidades OWNER TO postgres;

--
-- TOC entry 269 (class 1259 OID 51436)
-- Name: movimientos_caja_chica; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.movimientos_caja_chica (
    id uuid NOT NULL,
    concepto character varying(20) NOT NULL,
    created_at timestamp(6) without time zone,
    detalle character varying(255),
    monto numeric(12,2) NOT NULL,
    tipo character varying(12) NOT NULL,
    turno_id uuid NOT NULL,
    user_id uuid NOT NULL,
    CONSTRAINT movimientos_caja_chica_concepto_check CHECK (((concepto)::text = ANY ((ARRAY['TRANSPORTE'::character varying, 'SUMINISTRO'::character varying, 'OFICINA'::character varying, 'OTRO'::character varying])::text[]))),
    CONSTRAINT movimientos_caja_chica_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['INGRESO'::character varying, 'EGRESO'::character varying])::text[])))
);


ALTER TABLE public.movimientos_caja_chica OWNER TO postgres;

--
-- TOC entry 270 (class 1259 OID 51443)
-- Name: notificaciones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notificaciones (
    id uuid NOT NULL,
    clave character varying(160) NOT NULL,
    created_at timestamp(6) without time zone,
    detalle character varying(400) NOT NULL,
    eliminada boolean NOT NULL,
    leida boolean NOT NULL,
    leida_at timestamp(6) without time zone,
    ruta character varying(240) NOT NULL,
    tipo character varying(40) NOT NULL,
    titulo character varying(160) NOT NULL,
    sede_id uuid
);


ALTER TABLE public.notificaciones OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 16818)
-- Name: ordenes_despacho; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ordenes_despacho (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    direccion_entrega character varying(255) NOT NULL,
    estado character varying(30) NOT NULL,
    fecha_entrega timestamp(6) without time zone,
    fecha_programada date,
    observaciones text,
    referencia_entrega character varying(255),
    url_evidencia_entrega character varying(255),
    movilidad_id uuid,
    responsable_id uuid,
    sede_id uuid NOT NULL,
    venta_id uuid NOT NULL,
    codigo_seguimiento character varying(20),
    contacto_nombre character varying(150),
    contacto_telefono character varying(20),
    evidencia_content_type character varying(100),
    evidencia_nombre_original character varying(255),
    fecha_asignacion timestamp(6) without time zone,
    fecha_salida timestamp(6) without time zone,
    intentos_fallidos integer,
    latitud_entrega numeric(9,6),
    longitud_entrega numeric(9,6),
    motivo_fallo text,
    recibido_por_documento character varying(15),
    recibido_por_nombre character varying(150),
    updated_at timestamp(6) without time zone,
    creado_por uuid,
    CONSTRAINT ordenes_despacho_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'EN_CAMINO'::character varying, 'ENTREGADO'::character varying, 'FALLIDO'::character varying])::text[])))
);


ALTER TABLE public.ordenes_despacho OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 16826)
-- Name: pagos_venta; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pagos_venta (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    metodo_pago character varying(30) NOT NULL,
    monto numeric(12,2) NOT NULL,
    referencia character varying(100),
    venta_id uuid NOT NULL,
    CONSTRAINT pagos_venta_metodo_pago_check CHECK (((metodo_pago)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'YAPE'::character varying, 'PLIN'::character varying, 'SIP_AGORA'::character varying, 'TARJETA'::character varying, 'TRANSFERENCIA'::character varying])::text[])))
);


ALTER TABLE public.pagos_venta OWNER TO postgres;

--
-- TOC entry 271 (class 1259 OID 51450)
-- Name: parametro_cotizacion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parametro_cotizacion (
    id bigint NOT NULL,
    utilidad_porcentaje numeric(6,2) NOT NULL
);


ALTER TABLE public.parametro_cotizacion OWNER TO postgres;

--
-- TOC entry 289 (class 1259 OID 76609)
-- Name: pieza; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pieza (
    id uuid NOT NULL,
    stock_id uuid NOT NULL,
    padre uuid,
    largo numeric(14,4) NOT NULL,
    ancho numeric(14,4) NOT NULL,
    factor numeric(5,4) NOT NULL,
    estado character varying(20) NOT NULL,
    detalle uuid,
    referencia uuid,
    CONSTRAINT pieza_ancho_check CHECK ((ancho > (0)::numeric)),
    CONSTRAINT pieza_factor_check CHECK (((factor > (0)::numeric) AND (factor <= (1)::numeric))),
    CONSTRAINT pieza_largo_check CHECK ((largo > (0)::numeric))
);


ALTER TABLE public.pieza OWNER TO postgres;

--
-- TOC entry 290 (class 1259 OID 76628)
-- Name: pieza_evento; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pieza_evento (
    id uuid NOT NULL,
    pieza_id uuid NOT NULL,
    operacion uuid NOT NULL,
    movimiento uuid,
    autor uuid NOT NULL,
    tipo character varying(30) NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.pieza_evento OWNER TO postgres;

--
-- TOC entry 288 (class 1259 OID 76597)
-- Name: pieza_formato; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pieza_formato (
    stock_id uuid NOT NULL,
    largo numeric(14,4) NOT NULL,
    ancho numeric(14,4) NOT NULL,
    unidad character varying(5) NOT NULL,
    CONSTRAINT pieza_formato_ancho_check CHECK ((ancho > (0)::numeric)),
    CONSTRAINT pieza_formato_largo_check CHECK ((largo > (0)::numeric))
);


ALTER TABLE public.pieza_formato OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 16832)
-- Name: preformas_venta; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.preformas_venta (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(20) NOT NULL,
    fecha_expiracion timestamp(6) without time zone,
    observaciones text,
    subtotal_neto_estimado numeric(12,2) NOT NULL,
    total_estimado numeric(12,2) NOT NULL,
    total_igv_estimado numeric(12,2) NOT NULL,
    cliente_id uuid,
    cotizacion_id uuid,
    sede_id uuid NOT NULL,
    turno_caja_id uuid,
    user_id uuid NOT NULL,
    venta_id uuid,
    codigo character varying(20),
    fecha_cancelacion timestamp(6) without time zone,
    fecha_confirmacion timestamp(6) without time zone,
    motivo_cancelacion text,
    updated_at timestamp(6) without time zone,
    cancelado_por uuid,
    confirmado_por uuid,
    CONSTRAINT preformas_venta_estado_check CHECK (((estado)::text = ANY ((ARRAY['ABIERTA'::character varying, 'CONFIRMADA'::character varying, 'CANCELADA'::character varying, 'EXPIRADA'::character varying])::text[])))
);


ALTER TABLE public.preformas_venta OWNER TO postgres;

--
-- TOC entry 235 (class 1259 OID 16840)
-- Name: productos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.productos (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    codigo_sku character varying(50),
    created_at timestamp(6) without time zone,
    descripcion text,
    es_fraccionable boolean NOT NULL,
    incluye_igv boolean,
    nombre character varying(255) NOT NULL,
    precio_compra numeric(12,2) NOT NULL,
    precio_venta_base numeric(12,2) NOT NULL,
    tipo character varying(20) NOT NULL,
    tipo_afectacion character varying(10),
    unidad character varying(20),
    categoria_id uuid,
    proveedor_id uuid,
    codigo_proveedor character varying(50),
    destacado boolean,
    disponible_venta boolean,
    imagen character varying(500),
    oferta boolean,
    oferta_desde date,
    oferta_hasta date,
    oferta_manual boolean,
    oferta_porcentaje numeric(5,2),
    permite_stock_negativo boolean,
    precio_mayorista numeric(12,2),
    precio_oferta numeric(12,2),
    tiempo_reposicion_dias integer,
    visible_catalogo boolean,
    CONSTRAINT productos_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['FISICO'::character varying, 'SERVICIO'::character varying])::text[])))
);


ALTER TABLE public.productos OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 16848)
-- Name: proveedores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proveedores (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    celular character varying(15),
    email character varying(150),
    nombre_razon character varying(255) NOT NULL,
    numero_documento character varying(15) NOT NULL,
    tipo_documento character varying(10) NOT NULL,
    banco character varying(100),
    condiciones_pago character varying(20),
    created_at timestamp(6) without time zone,
    cuenta_bancaria character varying(50),
    dias_credito integer,
    direccion character varying(255)
);


ALTER TABLE public.proveedores OWNER TO postgres;

--
-- TOC entry 272 (class 1259 OID 51457)
-- Name: proyectos_portafolio; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proyectos_portafolio (
    id uuid NOT NULL,
    anio character varying(4),
    cliente character varying(160),
    created_at timestamp(6) without time zone,
    dash_url character varying(500),
    descripcion character varying(800) NOT NULL,
    etiquetas_json text,
    hls_url character varying(500),
    imagen_url character varying(500),
    imagenes_json text,
    lugar character varying(80),
    orden integer NOT NULL,
    publicado boolean NOT NULL,
    referencia character varying(160),
    servicio character varying(60),
    titulo character varying(160) NOT NULL,
    video_url character varying(500)
);


ALTER TABLE public.proyectos_portafolio OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 16853)
-- Name: reembolsos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reembolsos (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(20) NOT NULL,
    fecha_procesado timestamp(6) without time zone,
    metodo_reembolso character varying(30) NOT NULL,
    monto_total_reembolso numeric(12,2) NOT NULL,
    observaciones text,
    referencia character varying(100),
    cliente_id uuid,
    devolucion_id uuid NOT NULL,
    procesado_por uuid,
    venta_id uuid NOT NULL,
    monto_maximo numeric(12,2),
    motivo_ajuste text,
    creado_por uuid,
    turno_caja_id uuid,
    CONSTRAINT reembolsos_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PROCESADO'::character varying])::text[]))),
    CONSTRAINT reembolsos_metodo_reembolso_check CHECK (((metodo_reembolso)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'YAPE'::character varying, 'PLIN'::character varying, 'TARJETA'::character varying, 'TRANSFERENCIA'::character varying])::text[])))
);


ALTER TABLE public.reembolsos OWNER TO postgres;

--
-- TOC entry 273 (class 1259 OID 51464)
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.refresh_tokens (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    expires_at timestamp(6) without time zone NOT NULL,
    revocado boolean NOT NULL,
    sesion_version integer NOT NULL,
    token_hash character varying(64) NOT NULL,
    user_id uuid NOT NULL
);


ALTER TABLE public.refresh_tokens OWNER TO postgres;

--
-- TOC entry 248 (class 1259 OID 17921)
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    nombre character varying(50) NOT NULL,
    permisos_json jsonb,
    CONSTRAINT roles_nombre_check CHECK (((nombre)::text = ANY ((ARRAY['ROLE_ADMIN'::character varying, 'ROLE_MULTIFUNCIONAL'::character varying])::text[])))
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 16870)
-- Name: rrhh_asistencia; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_asistencia (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(20) NOT NULL,
    hora_entrada time(0) without time zone,
    hora_salida time(0) without time zone,
    horas_trabajadas numeric(5,2),
    turno_caja_id uuid,
    turno_trabajo_id uuid,
    user_id uuid NOT NULL,
    dispositivo_info character varying(100),
    fecha_hora timestamp(6) without time zone NOT NULL,
    tipo_marcacion character varying(20) NOT NULL,
    fecha date,
    CONSTRAINT rrhh_asistencia_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PRESENTE'::character varying, 'TARDANZA'::character varying, 'AUSENTE'::character varying])::text[]))),
    CONSTRAINT rrhh_asistencia_tipo_marcacion_check CHECK (((tipo_marcacion)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SALIDA'::character varying, 'INICIO_RECESO'::character varying, 'FIN_RECESO'::character varying])::text[])))
);


ALTER TABLE public.rrhh_asistencia OWNER TO postgres;

--
-- TOC entry 249 (class 1259 OID 18029)
-- Name: rrhh_asistencias; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_asistencias (
    id uuid NOT NULL,
    dispositivo_info character varying(100),
    estado character varying(20),
    fecha_hora timestamp(6) without time zone NOT NULL,
    tipo_marcacion character varying(20) NOT NULL,
    turno_caja_id uuid,
    user_id uuid NOT NULL,
    CONSTRAINT rrhh_asistencias_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PRESENTE'::character varying, 'TARDANZA'::character varying, 'AUSENTE'::character varying])::text[]))),
    CONSTRAINT rrhh_asistencias_tipo_marcacion_check CHECK (((tipo_marcacion)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SALIDA'::character varying, 'INICIO_RECESO'::character varying, 'FIN_RECESO'::character varying])::text[])))
);


ALTER TABLE public.rrhh_asistencias OWNER TO postgres;

--
-- TOC entry 274 (class 1259 OID 51469)
-- Name: rrhh_comisiones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_comisiones (
    id uuid NOT NULL,
    cantidad_ventas bigint NOT NULL,
    created_at timestamp(6) without time zone,
    estado character varying(20) NOT NULL,
    fecha_aprobacion timestamp(6) without time zone,
    monto_comision numeric(12,2) NOT NULL,
    periodo character varying(7) NOT NULL,
    porcentaje_comision numeric(5,2) NOT NULL,
    total_ventas_netas numeric(12,2) NOT NULL,
    updated_at timestamp(6) without time zone,
    aprobado_por uuid,
    sede_id uuid NOT NULL,
    user_id uuid NOT NULL,
    CONSTRAINT rrhh_comisiones_estado_check CHECK (((estado)::text = ANY ((ARRAY['CALCULADA'::character varying, 'APROBADA'::character varying, 'LIQUIDADA'::character varying])::text[])))
);


ALTER TABLE public.rrhh_comisiones OWNER TO postgres;

--
-- TOC entry 275 (class 1259 OID 51475)
-- Name: rrhh_historial_salarial; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_historial_salarial (
    id uuid NOT NULL,
    comision_anterior numeric(5,2),
    comision_nuevo numeric(5,2) NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    dia_cobro_anterior integer,
    dia_cobro_nuevo integer,
    motivo character varying(255),
    sueldo_anterior numeric(12,2),
    sueldo_nuevo numeric(12,2) NOT NULL,
    tipo_contrato_anterior character varying(50),
    tipo_contrato_nuevo character varying(50),
    vigencia_desde date NOT NULL,
    legajo_id uuid NOT NULL,
    registrado_por uuid
);


ALTER TABLE public.rrhh_historial_salarial OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 16876)
-- Name: rrhh_legajo_digital; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_legajo_digital (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    created_at timestamp(6) without time zone,
    documentos_json jsonb,
    fecha_ingreso date NOT NULL,
    porcentaje_comision numeric(5,2),
    sueldo_base numeric(12,2) NOT NULL,
    tipo_contrato character varying(50),
    user_id uuid NOT NULL,
    dia_cobro integer,
    dias_laborables jsonb,
    politica_division character varying(20),
    sistema_pension character varying(20),
    tasa_pension numeric(5,2),
    tratamiento_ausencias character varying(30),
    CONSTRAINT rrhh_legajo_digital_politica_division_check CHECK (((politica_division)::text = ANY ((ARRAY['DIAS_30'::character varying, 'DIAS_CALENDARIO'::character varying, 'DIAS_LABORABLES'::character varying])::text[]))),
    CONSTRAINT rrhh_legajo_digital_sistema_pension_check CHECK (((sistema_pension)::text = ANY ((ARRAY['ONP'::character varying, 'AFP'::character varying, 'NINGUNO'::character varying])::text[]))),
    CONSTRAINT rrhh_legajo_digital_tratamiento_ausencias_check CHECK (((tratamiento_ausencias)::text = ANY ((ARRAY['NO_AFECTA'::character varying, 'DESCUENTO_DIAS_SIN_MARCACION'::character varying])::text[])))
);


ALTER TABLE public.rrhh_legajo_digital OWNER TO postgres;

--
-- TOC entry 276 (class 1259 OID 51483)
-- Name: rrhh_legajo_documentos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_legajo_documentos (
    id uuid NOT NULL,
    content_type character varying(100),
    created_at timestamp(6) without time zone,
    descripcion character varying(255),
    nombre_original character varying(255) NOT NULL,
    ruta_archivo character varying(500) NOT NULL,
    tamano_bytes bigint,
    tipo character varying(40) NOT NULL,
    legajo_id uuid NOT NULL,
    subido_por uuid NOT NULL,
    CONSTRAINT rrhh_legajo_documentos_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['CONTRATO'::character varying, 'DNI'::character varying, 'CV'::character varying, 'CERTIFICADO_ESTUDIOS'::character varying, 'CERTIFICADO_TRABAJO'::character varying, 'ANTECEDENTES_POLICIALES'::character varying, 'OTRO'::character varying])::text[])))
);


ALTER TABLE public.rrhh_legajo_documentos OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 16883)
-- Name: rrhh_nominas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_nominas (
    id uuid NOT NULL,
    created_at timestamp(6) without time zone,
    descuentos numeric(12,2),
    estado character varying(30) NOT NULL,
    fecha_aprobacion timestamp(6) without time zone,
    periodo character varying(20) NOT NULL,
    sueldo_base_calculado numeric(12,2) NOT NULL,
    total_comisiones numeric(12,2),
    total_neto numeric(12,2) NOT NULL,
    aprobado_por uuid,
    user_id uuid NOT NULL,
    descuento_pension numeric(12,2),
    dias_computados integer,
    divisor_remuneracion integer,
    fecha_pago timestamp(6) without time zone,
    metodo_pago character varying(30),
    observaciones text,
    otros_descuentos numeric(12,2),
    politica_division character varying(20),
    porcentaje_comision numeric(5,2),
    referencia_pago character varying(100),
    sistema_pension character varying(20),
    tasa_pension numeric(5,2),
    tipo_contrato character varying(50),
    ventas_base_comision numeric(12,2),
    comision_id uuid,
    generado_por uuid,
    pagado_por uuid,
    sede_id uuid,
    CONSTRAINT rrhh_nominas_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'APROBADA'::character varying, 'PAGADA'::character varying])::text[]))),
    CONSTRAINT rrhh_nominas_metodo_pago_check CHECK (((metodo_pago)::text = ANY ((ARRAY['EFECTIVO'::character varying, 'YAPE'::character varying, 'PLIN'::character varying, 'SIP_AGORA'::character varying, 'TARJETA'::character varying, 'TRANSFERENCIA'::character varying])::text[]))),
    CONSTRAINT rrhh_nominas_politica_division_check CHECK (((politica_division)::text = ANY ((ARRAY['DIAS_30'::character varying, 'DIAS_CALENDARIO'::character varying, 'DIAS_LABORABLES'::character varying])::text[]))),
    CONSTRAINT rrhh_nominas_sistema_pension_check CHECK (((sistema_pension)::text = ANY ((ARRAY['ONP'::character varying, 'AFP'::character varying, 'NINGUNO'::character varying])::text[])))
);


ALTER TABLE public.rrhh_nominas OWNER TO postgres;

--
-- TOC entry 277 (class 1259 OID 51496)
-- Name: rrhh_regimen_remuneracion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_regimen_remuneracion (
    id uuid NOT NULL,
    base_reparto character varying(20) NOT NULL,
    comision_habilitada boolean NOT NULL,
    created_at timestamp(6) without time zone,
    porcentaje_reparto numeric(5,2) NOT NULL,
    reparto_habilitado boolean NOT NULL,
    sueldo_habilitado boolean NOT NULL,
    tope_reparto_mensual numeric(12,2),
    updated_at timestamp(6) without time zone,
    user_id uuid NOT NULL,
    CONSTRAINT rrhh_regimen_remuneracion_base_reparto_check CHECK (((base_reparto)::text = ANY ((ARRAY['UTILIDAD_NETA'::character varying, 'VENTAS_NETAS'::character varying, 'MARGEN_BRUTO'::character varying])::text[])))
);


ALTER TABLE public.rrhh_regimen_remuneracion OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 16889)
-- Name: rrhh_turnos_trabajo; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rrhh_turnos_trabajo (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    created_at timestamp(6) without time zone,
    dias_semana jsonb NOT NULL,
    hora_fin time(6) without time zone NOT NULL,
    hora_inicio time(6) without time zone NOT NULL,
    nombre_turno character varying(50) NOT NULL,
    sede_id uuid NOT NULL,
    user_id uuid NOT NULL,
    tolerancia_minutos integer
);


ALTER TABLE public.rrhh_turnos_trabajo OWNER TO postgres;

--
-- TOC entry 242 (class 1259 OID 16896)
-- Name: sedes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sedes (
    id uuid NOT NULL,
    activa boolean NOT NULL,
    celular_sede character varying(20),
    ciudad character varying(100),
    created_at timestamp(6) without time zone,
    direccion character varying(255),
    moneda character varying(10),
    nombre character varying(100) NOT NULL,
    pais character varying(100),
    dias_laborables jsonb,
    imagen character varying(500),
    latitud double precision,
    longitud double precision,
    politica_division character varying(20),
    tratamiento_ausencias character varying(30),
    CONSTRAINT sedes_politica_division_check CHECK (((politica_division)::text = ANY ((ARRAY['DIAS_30'::character varying, 'DIAS_CALENDARIO'::character varying, 'DIAS_LABORABLES'::character varying])::text[]))),
    CONSTRAINT sedes_tratamiento_ausencias_check CHECK (((tratamiento_ausencias)::text = ANY ((ARRAY['NO_AFECTA'::character varying, 'DESCUENTO_DIAS_SIN_MARCACION'::character varying])::text[])))
);


ALTER TABLE public.sedes OWNER TO postgres;

--
-- TOC entry 278 (class 1259 OID 51504)
-- Name: series_comprobante; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.series_comprobante (
    id uuid NOT NULL,
    activa boolean NOT NULL,
    created_at timestamp(6) without time zone,
    serie character varying(4) NOT NULL,
    tipo_comprobante character varying(20) NOT NULL,
    ultimo_correlativo integer,
    updated_at timestamp(6) without time zone,
    actualizado_por uuid,
    sede_id uuid NOT NULL,
    CONSTRAINT series_comprobante_tipo_comprobante_check CHECK (((tipo_comprobante)::text = ANY ((ARRAY['BOLETA'::character varying, 'FACTURA'::character varying, 'TICKET'::character varying])::text[])))
);


ALTER TABLE public.series_comprobante OWNER TO postgres;

--
-- TOC entry 279 (class 1259 OID 51510)
-- Name: servicio_colaboradores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.servicio_colaboradores (
    id uuid NOT NULL,
    costo numeric(12,2),
    estado_liquidacion character varying(20),
    nombre_externo character varying(150),
    participacion character varying(20) NOT NULL,
    tipo_colaborador character varying(20) NOT NULL,
    servicio_id uuid NOT NULL,
    user_id uuid
);


ALTER TABLE public.servicio_colaboradores OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 16903)
-- Name: servicios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.servicios (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    created_at timestamp(6) without time zone,
    descripcion text,
    nombre character varying(150) NOT NULL,
    precio numeric(12,2) NOT NULL
);


ALTER TABLE public.servicios OWNER TO postgres;

--
-- TOC entry 244 (class 1259 OID 16910)
-- Name: stock; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stock (
    id uuid NOT NULL,
    cantidad numeric(12,4),
    stock_minimo numeric(12,4),
    updated_at timestamp(6) without time zone,
    almacen_id uuid NOT NULL,
    producto_id uuid NOT NULL,
    punto_reposicion numeric(12,4),
    stock_maximo numeric(12,4),
    control_piezas boolean
);


ALTER TABLE public.stock OWNER TO postgres;

--
-- TOC entry 280 (class 1259 OID 51515)
-- Name: stock_ajustes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stock_ajustes (
    id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    codigo character varying(20) NOT NULL,
    costo_unitario numeric(12,4) NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    justificacion text,
    motivo character varying(255) NOT NULL,
    stock_anterior numeric(12,4) NOT NULL,
    stock_resultante numeric(12,4) NOT NULL,
    tipo_movimiento character varying(10) NOT NULL,
    valor numeric(12,2) NOT NULL,
    almacen_id uuid NOT NULL,
    kardex_movimiento_id uuid,
    producto_id uuid NOT NULL,
    user_id uuid NOT NULL,
    CONSTRAINT stock_ajustes_tipo_movimiento_check CHECK (((tipo_movimiento)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SALIDA'::character varying])::text[])))
);


ALTER TABLE public.stock_ajustes OWNER TO postgres;

--
-- TOC entry 281 (class 1259 OID 51523)
-- Name: stock_transferencias; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stock_transferencias (
    id uuid NOT NULL,
    cantidad numeric(12,4) NOT NULL,
    codigo character varying(20) NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    entre_sedes boolean NOT NULL,
    motivo character varying(255),
    referencia_documento character varying(100),
    almacen_destino_id uuid NOT NULL,
    almacen_origen_id uuid NOT NULL,
    movimiento_entrada_id uuid,
    movimiento_salida_id uuid,
    producto_id uuid NOT NULL,
    user_id uuid NOT NULL
);


ALTER TABLE public.stock_transferencias OWNER TO postgres;

--
-- TOC entry 282 (class 1259 OID 51528)
-- Name: suscripciones_push; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suscripciones_push (
    id uuid NOT NULL,
    auth character varying(200) NOT NULL,
    created_at timestamp(6) without time zone,
    dispositivo character varying(80),
    endpoint character varying(500) NOT NULL,
    p256dh character varying(200) NOT NULL,
    usuario_id uuid NOT NULL
);


ALTER TABLE public.suscripciones_push OWNER TO postgres;

--
-- TOC entry 283 (class 1259 OID 51535)
-- Name: tarifa_movilidad; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tarifa_movilidad (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    distrito character varying(80) NOT NULL,
    precio_base numeric(12,2) NOT NULL,
    precio_unidad_extra numeric(12,2) NOT NULL,
    unidades_incluidas integer NOT NULL
);


ALTER TABLE public.tarifa_movilidad OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 16915)
-- Name: turnos_caja; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.turnos_caja (
    id uuid NOT NULL,
    estado character varying(20) NOT NULL,
    fecha_apertura timestamp(6) without time zone,
    fecha_cierre timestamp(6) without time zone,
    monto_final_declarado numeric(12,2),
    monto_inicial numeric(12,2) NOT NULL,
    observaciones text,
    sede_id uuid NOT NULL,
    user_id uuid NOT NULL,
    total_reembolsos numeric(12,2),
    total_retiros_socios numeric(12,2),
    CONSTRAINT turnos_caja_estado_check CHECK (((estado)::text = ANY ((ARRAY['ABIERTO'::character varying, 'CERRADO'::character varying])::text[])))
);


ALTER TABLE public.turnos_caja OWNER TO postgres;

--
-- TOC entry 246 (class 1259 OID 16923)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    activo boolean NOT NULL,
    apellido character varying(100) NOT NULL,
    celular character varying(15),
    created_at timestamp(6) without time zone,
    email character varying(150) NOT NULL,
    nombre character varying(100) NOT NULL,
    nombre_usuario character varying(50) NOT NULL,
    password_hash character varying(255) NOT NULL,
    ultimo_login timestamp(6) without time zone,
    role_id uuid NOT NULL,
    sede_id uuid NOT NULL,
    totp_enabled boolean,
    totp_secret character varying(100),
    biografia character varying(500),
    documento character varying(15),
    foto text,
    sesion_version integer,
    ultimo_ip character varying(45)
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 284 (class 1259 OID 51540)
-- Name: vapid_claves; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vapid_claves (
    id smallint NOT NULL,
    privada character varying(200) NOT NULL,
    publica character varying(200) NOT NULL
);


ALTER TABLE public.vapid_claves OWNER TO postgres;

--
-- TOC entry 247 (class 1259 OID 16930)
-- Name: ventas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ventas (
    id uuid NOT NULL,
    canal_venta character varying(10),
    cotizacion_id uuid,
    created_at timestamp(6) without time zone,
    estado character varying(30) NOT NULL,
    estado_sunat character varying(30),
    hash_cpe character varying(255),
    mensaje_sunat text,
    preforma_id uuid,
    referencia_pedido_online character varying(100),
    serie_correlativo character varying(50),
    subtotal_neto numeric(12,2) NOT NULL,
    tipo_comprobante character varying(20) NOT NULL,
    total numeric(12,2) NOT NULL,
    total_igv numeric(12,2) NOT NULL,
    cliente_id uuid,
    sede_id uuid NOT NULL,
    turno_caja_id uuid,
    user_id uuid NOT NULL,
    ticket_registro character varying(20),
    CONSTRAINT ventas_canal_venta_check CHECK (((canal_venta)::text = ANY ((ARRAY['LOCAL'::character varying, 'ONLINE'::character varying])::text[]))),
    CONSTRAINT ventas_estado_check CHECK (((estado)::text = ANY ((ARRAY['COMPLETADA'::character varying, 'ANULADA'::character varying])::text[]))),
    CONSTRAINT ventas_estado_sunat_check CHECK (((estado_sunat)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'ACEPTADO'::character varying, 'RECHAZADO'::character varying, 'ANULADO'::character varying])::text[]))),
    CONSTRAINT ventas_tipo_comprobante_check CHECK (((tipo_comprobante)::text = ANY ((ARRAY['BOLETA'::character varying, 'FACTURA'::character varying, 'TICKET'::character varying])::text[])))
);


ALTER TABLE public.ventas OWNER TO postgres;

--
-- TOC entry 5723 (class 0 OID 16700)
-- Dependencies: 215
-- Data for Name: almacenes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.almacenes (id, activo, descripcion, nombre, sede_id, created_at) FROM stdin;
c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	t	Almacén de Sede Central Policalum. Sin stock hasta el primer ingreso.	Almacén principal	2c0d98ec-1680-4662-a9af-e66d23e44345	2026-11-12 12:43:36.516581
\.


--
-- TOC entry 5724 (class 0 OID 16707)
-- Dependencies: 216
-- Data for Name: audit_log; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_log (id, accion, created_at, datos_json, registro_id, tabla, user_agent, user_id) FROM stdin;
86a54c83-664a-4a0c-a742-21dbbbcd823c	INSERT	2026-11-12 12:43:36.743893	{"evento": "VALORES_DE_FABRICA"}	4ae7b0db-3aa3-383c-b001-73feeed816e5	configuracion_empresa	SISTEMA	\N
313de32a-01f9-4ab6-a0e1-3211a2835dd5	INSERT	2026-11-12 12:43:36.75741	{"evento": "VALORES_DE_FABRICA"}	88aa21a0-0df3-3dcd-8ff7-dc963ee95fce	configuracion_ventas	SISTEMA	\N
d0c8f3a3-48d7-4542-a289-1b3ee0d05833	INSERT	2026-11-12 12:43:36.761919	{"evento": "VALORES_DE_FABRICA"}	98a6cef7-e73e-3049-959f-a82e78bbb11b	configuracion_inventario	SISTEMA	\N
a92f2e46-b3d2-4e35-b414-96cefc535254	INSERT	2026-11-12 12:43:36.764922	{"evento": "VALORES_DE_FABRICA"}	3389baf0-6da1-37aa-9b53-332a6ba16b14	configuracion_finanzas	SISTEMA	\N
e1a886b5-1d2a-43a3-95bd-893511b680bf	INSERT	2026-11-12 12:43:36.76792	{"evento": "VALORES_DE_FABRICA"}	462575f6-e2a4-397a-be1b-ed8ace2f65d9	configuracion_reportes	SISTEMA	\N
c25e789a-bfc6-493e-9384-270ed7d4168a	INSERT	2026-11-12 12:43:36.774095	{"evento": "VALORES_DE_FABRICA"}	31657f49-9c59-3fcf-9893-265cc24c695c	configuracion_rrhh	SISTEMA	\N
120339ea-8e76-415a-a934-48b3c36497c6	INSERT	2026-11-12 12:43:36.779601	{"evento": "VALORES_DE_FABRICA"}	ba41367f-6324-32ef-876f-99bb994476b8	series_comprobante	SISTEMA	\N
1145ecae-3439-4db4-8385-5f34c9635b9e	INSERT	2026-11-12 12:43:36.787603	{"evento": "VALORES_DE_FABRICA"}	ba41367f-6324-32ef-876f-99bb994476b8	series_comprobante	SISTEMA	\N
4d3d1842-7764-4ba6-9472-bbc1a54f5092	INSERT	2026-11-12 12:43:36.791117	{"evento": "VALORES_DE_FABRICA"}	ba41367f-6324-32ef-876f-99bb994476b8	series_comprobante	SISTEMA	\N
16ea489c-364a-4d23-84b6-3e52ab2d27bb	INSERT	2026-11-12 13:34:02.610511	{"total": 30.00, "estado": "EMITIDA"}	e63373a2-7c4c-4a13-87d4-5d15507cf919	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
1eba7955-8c19-4b9b-887f-120ea4883821	INSERT	2026-11-12 13:34:17.14289	{"total": 30.00, "estado": "EMITIDA"}	60e91e02-8b56-4118-88c3-b51e3ff511e3	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
8d8f244b-07c5-42c7-9cc8-77d495e6d155	UPDATE	2026-11-12 13:43:33.137994	{"operacion": "aceptacion"}	e63373a2-7c4c-4a13-87d4-5d15507cf919	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
987570c8-a197-4206-a5cd-3279a965ccaa	INSERT	2026-11-12 13:48:29.765097	{"codigo": "PRE-2026-000001", "estado": "ABIERTA", "operacion": "CREACION", "totalEstimado": 27.40}	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
9124c5a7-389d-486e-9f59-84c97580fb62	INSERT	2026-11-12 13:48:50.185815	{"total": 134.25, "estado": "EMITIDA"}	383832f5-b9af-4882-8f61-f8b7652f08e6	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
d14c27a0-0e3c-427a-813e-f441fbc07466	UPDATE	2026-11-12 13:48:56.366159	{"operacion": "aceptacion"}	383832f5-b9af-4882-8f61-f8b7652f08e6	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
cec26bdf-3407-49f1-99d6-bd73e8dc8522	INSERT	2026-11-12 13:57:30.51931	{"codigo": "PRE-2026-000002", "estado": "ABIERTA", "operacion": "CREACION", "totalEstimado": 36.00}	129133be-1c9d-4f34-aa22-c33833ce5a28	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
e6645e30-d026-4b79-a796-252315deae06	INSERT	2026-11-12 13:57:32.51174	{"codigo": "PRE-2026-000003", "estado": "ABIERTA", "operacion": "CREACION", "totalEstimado": 36.00}	d1ad4573-e9ff-471e-a551-86a6ac9f1ec6	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
0d89ceed-bbf2-44d2-b60a-0007d87c848d	UPDATE	2026-11-12 13:57:54.425487	{"codigo": "PRE-2026-000001", "estado": "CONFIRMADA", "ventaId": "a1a274bb-9e6b-4132-9647-8745915d5025", "operacion": "CONFIRMACION", "ventaSerie": "B001-00000003", "totalEstimado": 27.40}	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
3ef12369-9f4d-4616-a9ae-94060f0f6cdd	UPDATE	2026-11-12 14:00:09.685306	{"codigo": "PRE-2026-000002", "estado": "CANCELADA", "motivo": "gaa", "operacion": "CANCELACION", "totalEstimado": 36.00}	129133be-1c9d-4f34-aa22-c33833ce5a28	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
aaa8faa3-de3a-42d1-88d8-9363d0d0e644	INSERT	2026-11-12 14:04:26.06734	{"total": 252.00, "estado": "EMITIDA"}	fd5d4c0e-c080-4999-9183-1c02e33adbce	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
8f19f3de-8ed6-4bb5-ae07-335b9b0a19be	INSERT	2026-11-12 14:04:52.503835	{"total": 310.50, "estado": "EMITIDA"}	71623cef-3329-4efa-8d3f-6d8085d4037a	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
2bf4dbe5-6dec-411d-8954-9b9e4fb6c931	UPDATE	2026-11-12 14:06:59.141227	{"total": 310.50, "operacion": "actualizacion"}	71623cef-3329-4efa-8d3f-6d8085d4037a	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
d0b02920-9ff7-409c-bf6c-507c1d91894e	UPDATE	2026-11-12 14:07:12.048487	{"operacion": "aceptacion"}	71623cef-3329-4efa-8d3f-6d8085d4037a	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
bc8b5279-b5f2-4b36-9adf-95b7f6d88a4f	INSERT	2026-11-12 14:08:02.81624	{"codigo": "DEV-2026-000001", "estado": "PENDIENTE", "lineas": 3, "ventaId": "a1a274bb-9e6b-4132-9647-8745915d5025", "operacion": "SOLICITUD", "montoTotal": 27.40}	75cfb56e-b1c1-434b-b72b-81669941a52a	devoluciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
9191b146-15fb-452b-90b4-6377ee48ec12	UPDATE	2026-11-12 14:09:47.666151	{"ventaId": "8e50fe27-120c-462a-9fe2-06fd42f51b37", "operacion": "conversion", "ventaSerie": "B001-00000004"}	e63373a2-7c4c-4a13-87d4-5d15507cf919	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
2f046ce0-a6c6-43d0-88cc-e7690386f80a	INSERT	2026-11-12 14:30:18.434635	{"codigo": "DESP-2026-000001", "estado": "PENDIENTE", "ventaId": "d5ca9411-2f8a-4264-bd2f-aac271474ade", "operacion": "CREACION"}	83768821-6c63-47f7-a604-793e3994d83b	ordenes_despacho	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	5898d74b-4f98-489f-a4b4-59d70eff3145
8dc8d055-cc7c-4b28-8d7a-a0de71e11a71	INSERT	2026-11-12 15:28:26.337807	{"codigo": "PRE-2026-000004", "estado": "ABIERTA", "operacion": "CREACION", "totalEstimado": 60.00}	545e961e-f272-4646-946e-767f2f00c6ba	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
ed0428d6-fa27-44db-b3a5-c9a2a369bb4b	UPDATE	2026-11-12 15:28:40.325746	{"codigo": "PRE-2026-000004", "estado": "CONFIRMADA", "ventaId": "e03b7ef5-3cd9-4f4a-9cea-86213912f223", "operacion": "CONFIRMACION", "ventaSerie": "B001-00000008", "totalEstimado": 60.00}	545e961e-f272-4646-946e-767f2f00c6ba	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
b5334924-c95c-4dc9-ad76-a101513f7fa3	INSERT	2026-11-12 15:29:46.977736	{"codigo": "PRE-2026-000005", "estado": "ABIERTA", "operacion": "CREACION", "totalEstimado": 13.40}	45e4bd7f-2f04-41a4-83d2-d567168dfb48	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
d4478dcd-9f1b-484a-881c-399b3d1cd380	UPDATE	2026-11-12 15:30:44.237715	{"codigo": "DEV-2026-000001", "estado": "APROBADA", "ventaId": "a1a274bb-9e6b-4132-9647-8745915d5025", "operacion": "APROBACION", "montoTotal": 27.40, "unidadesMerma": 3.0000, "unidadesReingresadas": 0}	75cfb56e-b1c1-434b-b72b-81669941a52a	devoluciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
b05b9470-d76a-4359-9add-8aae347ddc33	INSERT	2026-11-12 15:30:53.102377	{"monto": 10.00, "estado": "PENDIENTE", "metodo": "EFECTIVO", "operacion": "REGISTRO", "devolucionId": "75cfb56e-b1c1-434b-b72b-81669941a52a", "motivoAjuste": "gaa"}	f7889dc7-803f-4721-bc5d-bff393445858	reembolsos	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
201ac4fb-213e-4ccd-b6ba-b370763f8243	UPDATE	2026-11-12 15:30:10.750832	{"codigo": "PRE-2026-000005", "estado": "CONFIRMADA", "ventaId": "2ba6491a-af25-4b63-ac82-1839d804e610", "operacion": "CONFIRMACION", "ventaSerie": "B001-00000009", "totalEstimado": 13.40}	45e4bd7f-2f04-41a4-83d2-d567168dfb48	preformas_venta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
667456a5-8e83-4c48-b73f-e14dd4d06f55	UPDATE	2026-11-12 15:30:57.193469	{"monto": 10.00, "estado": "PROCESADO", "metodo": "EFECTIVO", "operacion": "PROCESADO", "turnoCajaId": "6dceb522-0876-4da0-957f-fa869eb61e72", "devolucionId": "75cfb56e-b1c1-434b-b72b-81669941a52a"}	f7889dc7-803f-4721-bc5d-bff393445858	reembolsos	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
ea15de80-7052-4b2d-8cf7-c054a5144e2c	UPDATE	2026-11-12 15:34:42.268397	{"ventaId": "07ffe1a9-5679-4606-93bc-af92e19b51dc", "operacion": "conversion", "ventaSerie": "B001-00000011"}	383832f5-b9af-4882-8f61-f8b7652f08e6	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
8d2767f7-f037-43e4-ad5d-2da67ab48001	UPDATE	2026-11-12 15:35:06.701339	{"operacion": "aceptacion"}	60e91e02-8b56-4118-88c3-b51e3ff511e3	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
6bc26c70-1c83-46ab-9c14-29a38c5230ab	UPDATE	2026-11-12 15:35:31.703444	{"ventaId": "422fb183-8383-4d4e-8b38-1f241d5421c1", "operacion": "conversion", "ventaSerie": "B001-00000012"}	60e91e02-8b56-4118-88c3-b51e3ff511e3	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
7de6f382-033b-49b0-b27e-07ec81f67ee0	UPDATE	2026-11-12 15:35:54.801963	{"total": 252.00, "operacion": "actualizacion"}	fd5d4c0e-c080-4999-9183-1c02e33adbce	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
4b45bbb9-e0ba-49a7-9dd5-af73e7106798	UPDATE	2026-11-12 15:36:09.258841	{"operacion": "aceptacion"}	fd5d4c0e-c080-4999-9183-1c02e33adbce	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
aca62db4-4808-4c6e-8ef7-3f67ccde4b74	INSERT	2026-11-12 15:39:10.513407	{"total": 50.50, "proveedorId": "fa26dbe2-7a15-434d-a909-12be7bb276ad", "numeroOrdenCompra": "OC-2026-0001"}	5b88f536-fc45-4fe8-81d7-9067d799515f	compras	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
44c77106-796f-40e4-82a7-33b461ac2874	UPDATE	2026-11-12 15:39:10.546059	{"cxpId": "abca8fc9-f31b-4f36-a377-8f928c0b51ff", "accion": "RECEPCION", "numeroOrdenCompra": "OC-2026-0001"}	5b88f536-fc45-4fe8-81d7-9067d799515f	compras	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
76b6b7b9-a440-4b1e-9589-1bb5de391816	UPDATE	2026-11-12 15:39:38.611665	{"monto": 50.5, "accion": "PAGO", "metodoPago": "EFECTIVO", "referencia": "rt", "nuevoEstado": "PAGADO"}	abca8fc9-f31b-4f36-a377-8f928c0b51ff	finanzas_cuentas_por_pagar	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
cf8195fe-b3d8-4c11-8707-6f217d3466d2	INSERT	2026-11-12 15:40:27.973138	{"activo": true, "diaCobro": 15, "empleadoId": "596db326-dc36-4f96-bdab-460a780546fa", "sueldoBase": 1500, "tasaPension": 10, "fechaIngreso": "2025-05-13", "tipoContrato": "PLANILLA", "sistemaPension": "ONP", "porcentajeComision": 10}	2825a566-fa6e-47fb-9b99-bf4475be43e5	rrhh_legajo_digital	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.146.0 Chrome/150.0.7871.250 Electron/43.8.6 Safari/537.36	633d5b17-75d0-4e6e-acb0-2cfddef072f3
8106d867-1701-47d1-a890-11f21951de39	INSERT	2026-12-08 14:03:22.741483	{"total": 71.60, "estado": "EMITIDA"}	e716397a-fe6d-4141-8397-fd40aa66542f	cotizaciones	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 OPR/141.0.0.0	5898d74b-4f98-489f-a4b4-59d70eff3145
\.


--
-- TOC entry 5725 (class 0 OID 16715)
-- Dependencies: 217
-- Data for Name: catalogo_fracciones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.catalogo_fracciones (id, activo, factor_descuento_kardex, nombre_fraccion, precio_venta, producto_id, en_oferta, oferta_porcentaje, precio_oferta) FROM stdin;
8eee6f54-43e2-4cd4-954b-3a87af3553db	t	1.0000	Plancha Completa	89.00	77035af2-541d-4b99-b80c-e2c54c0f6b0a	\N	\N	\N
c7ab07dd-28d8-4c67-830f-1f8136915c5c	t	0.7500	3/4 Plancha	66.75	77035af2-541d-4b99-b80c-e2c54c0f6b0a	\N	\N	\N
b5ece5c7-3f75-4de9-92d1-10394cfebb5f	t	0.5000	Media Plancha (1/2)	44.50	77035af2-541d-4b99-b80c-e2c54c0f6b0a	\N	\N	\N
3937a7d7-8c81-470b-a263-f9f7958ede9c	t	0.2500	1/4 Plancha	22.25	77035af2-541d-4b99-b80c-e2c54c0f6b0a	\N	\N	\N
02093678-41c4-479a-b91b-5707bf1d0c93	t	1.0000	Plancha Completa	120.00	645ff1cd-cdbe-419c-8198-c9795ee86d0c	\N	\N	\N
9ecb1943-e4c2-4648-b564-b36c733c152d	t	0.7500	3/4 Plancha	90.00	645ff1cd-cdbe-419c-8198-c9795ee86d0c	\N	\N	\N
c4bc612a-b320-412f-a8d3-846af001bf25	t	0.5000	Media Plancha (1/2)	60.00	645ff1cd-cdbe-419c-8198-c9795ee86d0c	\N	\N	\N
361de44a-ca33-410e-8b0d-d25038b9c5f5	t	0.2500	1/4 Plancha	30.00	645ff1cd-cdbe-419c-8198-c9795ee86d0c	\N	\N	\N
78b12278-dd89-4f6c-b0b1-80f3f7a05789	t	1.0000	Plancha Completa	149.00	336f43fb-1b4e-410f-9f73-a7a91bc69069	\N	\N	\N
92ecd219-1a86-4f7b-8142-f42983a114e1	t	0.7500	3/4 Plancha	111.75	336f43fb-1b4e-410f-9f73-a7a91bc69069	\N	\N	\N
5e15bad7-23c7-4c4e-8ac7-b87056f95eef	t	0.5000	Media Plancha (1/2)	74.50	336f43fb-1b4e-410f-9f73-a7a91bc69069	\N	\N	\N
cf59f83a-7938-4907-85b2-4e3157a0e1bb	t	0.2500	1/4 Plancha	37.25	336f43fb-1b4e-410f-9f73-a7a91bc69069	\N	\N	\N
ce4fca21-69d9-491e-8916-8ce7c95b575e	t	1.0000	Plancha Completa	179.00	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	\N	\N
cfd4f08e-7855-48bb-a05f-a7f476384c48	t	0.7500	3/4 Plancha	134.25	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	\N	\N
8ccb3e3b-674d-47df-8889-eff09eae9c80	t	0.5000	Media Plancha (1/2)	89.50	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	\N	\N
2b8a37db-cc02-4aed-a6a4-69c4c86a9036	t	0.2500	1/4 Plancha	44.75	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	\N	\N
caf3980a-8379-43b8-abce-2d80cfd2215d	t	1.0000	Plancha Completa	110.00	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	\N	\N	\N
9c9d03f6-2ab3-41f7-b497-4e735bdd9911	t	0.7500	3/4 Plancha	82.50	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	\N	\N	\N
a4fcbb2f-aaad-4683-be27-3017f1eb0627	t	0.5000	Media Plancha (1/2)	55.00	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	\N	\N	\N
c4a94ecb-9ea7-4c5d-9357-492c8b988e7a	t	0.2500	1/4 Plancha	27.50	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	\N	\N	\N
6a04c9a4-1415-4915-9122-5c1835775102	t	1.0000	Plancha Completa	135.00	f340bded-bb28-4316-a387-7f362d63ac79	\N	\N	\N
b7862b88-08c8-4374-98e9-4e3ee840dc35	t	0.7500	3/4 Plancha	101.25	f340bded-bb28-4316-a387-7f362d63ac79	\N	\N	\N
4cbf6e20-e426-484f-9191-24990dfc304f	t	0.5000	Media Plancha (1/2)	67.50	f340bded-bb28-4316-a387-7f362d63ac79	\N	\N	\N
ecc04319-4539-43dc-954f-fdb8f0b76312	t	0.2500	1/4 Plancha	33.75	f340bded-bb28-4316-a387-7f362d63ac79	\N	\N	\N
b243d603-61ea-4b7c-8caa-de66cc512ebd	t	1.0000	Plancha Completa	168.00	e00b3023-37cf-4852-b51a-6a132a244201	\N	\N	\N
5fa8274a-1dc5-400c-b754-78306aa23cb9	t	0.7500	3/4 Plancha	126.00	e00b3023-37cf-4852-b51a-6a132a244201	\N	\N	\N
bcce6102-0ebb-4049-86b2-1738a351fbb9	t	0.5000	Media Plancha (1/2)	84.00	e00b3023-37cf-4852-b51a-6a132a244201	\N	\N	\N
e82153da-dcfc-4e34-bd63-b4a9695c3d43	t	0.2500	1/4 Plancha	42.00	e00b3023-37cf-4852-b51a-6a132a244201	\N	\N	\N
19ff24d4-ec9c-48e8-a7b7-644edf2e9be7	t	0.2500	1/4 Plancha	10.00	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	\N	\N
117f05ec-0122-46c0-a08e-e3ea6978469d	t	0.5000	Media Plancha (1/2)	18.00	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	\N	\N
433f7b62-88c1-4e50-bea6-74d79cd0b491	t	0.7500	3/4 Plancha	27.00	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	\N	\N
fe7122b6-ee88-4312-be0e-6f03bc35254a	t	1.0000	Plancha Completa	36.00	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	\N	\N
\.


--
-- TOC entry 5726 (class 0 OID 16720)
-- Dependencies: 218
-- Data for Name: categorias; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categorias (id, activa, nombre, slug, parent_id) FROM stdin;
e0de46dc-c5ab-4b14-9a00-49dee7032909	t	Policarbonatos	policarbonatos	\N
1a0395e0-26cd-4918-8c14-95743f75b795	t	Perfiles	perfiles	\N
cc092763-4c50-4a43-a757-32a43a449723	t	Accesorios	accesorios	\N
37e8aad0-5847-44a0-9baf-1ff99df502ba	t	Juguetes	juguetes	\N
fb9efc25-ad6b-437b-981b-c72175aabdff	t	Juguetes2	juguetes2	37e8aad0-5847-44a0-9baf-1ff99df502ba
\.


--
-- TOC entry 5758 (class 0 OID 51307)
-- Dependencies: 250
-- Data for Name: chat_lineas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chat_lineas (id, autor, autor_nombre, conversacion_id, created_at, texto) FROM stdin;
\.


--
-- TOC entry 5727 (class 0 OID 16725)
-- Dependencies: 219
-- Data for Name: clientes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.clientes (id, celular, created_at, direccion, email, nombre, numero_documento, tipo_documento, activo) FROM stdin;
bb30be48-accc-491c-b344-eb463e77f915	945869958	2026-11-12 13:11:46.183831	Su casa Upao 11	john@gmail.com	John Doe	12345678	DNI	t
\.


--
-- TOC entry 5759 (class 0 OID 51316)
-- Dependencies: 251
-- Data for Name: cms_ajustes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cms_ajustes (id, banner, color_primario, color_secundario, colores_json, correo_soporte, facebook, hero_kicker, hero_texto, hero_titulo, horario_sabado, horario_semana, identidad_propia, instagram, linkedin, materiales_json, materiales_kicker, materiales_texto, materiales_titulo, modo, origen_empresa, resumen, tamano_base, texto_faq, texto_garantia, texto_privacidad, texto_terminos, web_direccion, web_email, web_nombre, web_razon_social, web_ruc, web_telefono, web_ubigeo, youtube) FROM stdin;
\.


--
-- TOC entry 5760 (class 0 OID 51323)
-- Dependencies: 252
-- Data for Name: compra_adjuntos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.compra_adjuntos (id, content_type, created_at, nombre_original, tamano_bytes, tipo, url_archivo, compra_id, subido_por) FROM stdin;
\.


--
-- TOC entry 5728 (class 0 OID 16732)
-- Dependencies: 220
-- Data for Name: compras; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.compras (id, created_at, estado_pago, estado_recepcion, numero_factura_proveedor, observaciones, subtotal_neto, total, total_igv, proveedor_id, sede_id, user_id, estado_compra, fecha_anulacion, fecha_emision, fecha_vencimiento_pago, moneda, motivo_anulacion, numero_orden_compra, updated_at, anulado_por) FROM stdin;
5b88f536-fc45-4fe8-81d7-9067d799515f	2026-11-12 15:39:10.502354	PAGADO	RECIBIDO	factura	observacion	42.80	50.50	7.70	fa26dbe2-7a15-434d-a909-12be7bb276ad	2c0d98ec-1680-4662-a9af-e66d23e44345	633d5b17-75d0-4e6e-acb0-2cfddef072f3	RECIBIDA	\N	2026-11-12	2026-11-17	PEN	\N	OC-2026-0001	2026-11-12 15:39:10.543057	\N
\.


--
-- TOC entry 5761 (class 0 OID 51332)
-- Dependencies: 253
-- Data for Name: concepto_cotizacion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.concepto_cotizacion (id, activo, nombre, orden, tipo, valor) FROM stdin;
\.


--
-- TOC entry 5762 (class 0 OID 51338)
-- Dependencies: 254
-- Data for Name: configuracion_empresa; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_empresa (id, direccion_fiscal, email, logo_url, nombre_comercial, razon_social, ruc, telefono, ubigeo, updated_at, actualizado_por) FROM stdin;
1	\N	\N	\N	POLICALUM	\N	\N	\N	\N	2026-11-12 12:43:36.741896	\N
\.


--
-- TOC entry 5763 (class 0 OID 51345)
-- Dependencies: 255
-- Data for Name: configuracion_finanzas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_finanzas (id, meses_historicos_proyeccion, meses_proyeccion_default, meses_proyeccion_max, updated_at, actualizado_por) FROM stdin;
1	3	3	12	2026-11-12 12:43:36.764922	\N
\.


--
-- TOC entry 5764 (class 0 OID 51350)
-- Dependencies: 256
-- Data for Name: configuracion_inventario; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_inventario (id, min_caracteres_justificacion, umbral_justificacion_ajuste, updated_at, actualizado_por) FROM stdin;
1	30	500.00	2026-11-12 12:43:36.760921	\N
\.


--
-- TOC entry 5765 (class 0 OID 51355)
-- Dependencies: 257
-- Data for Name: configuracion_reportes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_reportes (id, max_filas_exportacion, updated_at, actualizado_por) FROM stdin;
1	50000	2026-11-12 12:43:36.76792	\N
\.


--
-- TOC entry 5766 (class 0 OID 51360)
-- Dependencies: 258
-- Data for Name: configuracion_rrhh; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_rrhh (id, dias_laborables, politica_division, tratamiento_ausencias, updated_at, actualizado_por) FROM stdin;
1	["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES"]	DIAS_30	NO_AFECTA	2026-11-12 12:43:36.772093	\N
\.


--
-- TOC entry 5767 (class 0 OID 51369)
-- Dependencies: 259
-- Data for Name: configuracion_ventas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.configuracion_ventas (id, preforma_minutos_default, preforma_minutos_max, preforma_minutos_min, updated_at, vigencia_cotizacion_dias, actualizado_por) FROM stdin;
1	120	4320	5	2026-11-12 12:43:36.75741	15	\N
\.


--
-- TOC entry 5768 (class 0 OID 51374)
-- Dependencies: 260
-- Data for Name: conversaciones_web; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.conversaciones_web (id, archivado, clave, cliente_escribe_hasta, cliente_id, correo, created_at, dispositivo, empresa, equipo_escribe_hasta, estado, marcado_no_leido, no_leidos_cliente, no_leidos_equipo, nombre, telefono, ultimo_mensaje_at, ultimo_texto) FROM stdin;
\.


--
-- TOC entry 5769 (class 0 OID 51381)
-- Dependencies: 261
-- Data for Name: correlativos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.correlativos (clave, ultimo, updated_at) FROM stdin;
DEV-2026	1	2026-11-12 14:08:02.824838
DESP-2026	1	2026-11-12 14:30:18.437636
PRE-2026	5	2026-11-12 15:29:46.979746
\.


--
-- TOC entry 5729 (class 0 OID 16741)
-- Dependencies: 221
-- Data for Name: cotizaciones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cotizaciones (id, created_at, estado, fecha_vigencia, observaciones, total, cliente_id, sede_id, user_id, venta_id, canal, cantidad_piezas, contacto_correo, contacto_razon_social, contacto_ruc, contacto_telefono, distrito, modificada, movilidad_monto, nota_cambio, otros_detalle, otros_monto, subtotal_materiales, utilidad_monto, utilidad_porcentaje) FROM stdin;
71623cef-3329-4efa-8d3f-6d8085d4037a	2026-11-12 14:04:52.50083	ACEPTADA	2026-11-27	\N	310.50	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	\N	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
e63373a2-7c4c-4a13-87d4-5d15507cf919	2026-11-12 13:34:02.593048	CONVERTIDA	2026-11-27	\N	30.00	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	8e50fe27-120c-462a-9fe2-06fd42f51b37	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
383832f5-b9af-4882-8f61-f8b7652f08e6	2026-11-12 13:48:50.177304	CONVERTIDA	2026-11-27	\N	134.25	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	07ffe1a9-5679-4606-93bc-af92e19b51dc	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
60e91e02-8b56-4118-88c3-b51e3ff511e3	2026-11-12 13:34:17.140892	CONVERTIDA	2026-11-27	\N	30.00	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	422fb183-8383-4d4e-8b38-1f241d5421c1	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
fd5d4c0e-c080-4999-9183-1c02e33adbce	2026-11-12 14:04:26.060756	ACEPTADA	2026-11-27	observacion	252.00	bb30be48-accc-491c-b344-eb463e77f915	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	\N	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
e716397a-fe6d-4141-8397-fd40aa66542f	2026-12-08 14:03:22.719123	EMITIDA	2026-12-23	\N	71.60	bb30be48-accc-491c-b344-eb463e77f915	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	\N	INTERNO	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
\.


--
-- TOC entry 5730 (class 0 OID 16749)
-- Dependencies: 222
-- Data for Name: detalle_compra; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_compra (id, igv_linea, porcentaje_igv, precio_unitario_con_igv, subtotal, valor_unitario_neto, almacen_id, compra_id, producto_id, cantidad, cantidad_recibida, fraccion_id, factor_historico, presentacion_historica) FROM stdin;
1e513bf6-b6ba-4834-b69e-a9176d49631b	7.70	18.00	50.50	50.50	42.7966	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	5b88f536-fc45-4fe8-81d7-9067d799515f	20e751d6-fcd1-4ec8-9128-f225f486dfcb	1.0000	1.0000	\N	\N	\N
\.


--
-- TOC entry 5731 (class 0 OID 16754)
-- Dependencies: 223
-- Data for Name: detalle_cotizacion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_cotizacion (id, cantidad, igv_linea, porcentaje_igv, precio_unitario_con_igv, subtotal, valor_unitario_neto, cotizacion_id, fraccion_id, producto_id, servicio_id) FROM stdin;
9d039678-f196-4331-86be-b6adc9dd157d	1.0000	2.44	18.00	16.00	16.00	13.5593	e63373a2-7c4c-4a13-87d4-5d15507cf919	\N	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N
81c89226-3304-4324-9f99-3435dfa3427d	1.0000	2.14	18.00	14.00	14.00	11.8644	e63373a2-7c4c-4a13-87d4-5d15507cf919	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N
ce765397-7a2e-4066-a648-b8f2b87a1851	1.0000	2.44	18.00	16.00	16.00	13.5593	60e91e02-8b56-4118-88c3-b51e3ff511e3	\N	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N
01fcf761-f47f-405f-aa6a-ab5831947fa1	1.0000	2.14	18.00	14.00	14.00	11.8644	60e91e02-8b56-4118-88c3-b51e3ff511e3	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N
b61c88be-6c85-4c40-af1c-02f367697d16	1.0000	20.48	18.00	134.25	134.25	113.7712	383832f5-b9af-4882-8f61-f8b7652f08e6	cfd4f08e-7855-48bb-a05f-a7f476384c48	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N
6137cbeb-518c-4e45-a712-c05e74df3ee9	1242.0000	47.36	18.00	0.25	310.50	263.1356	71623cef-3329-4efa-8d3f-6d8085d4037a	\N	8832148f-d6b8-4807-b813-852409ad1d19	\N
14c83573-f537-4503-ae7b-4edd6fa95e59	2.0000	38.44	18.00	126.00	252.00	213.5593	fd5d4c0e-c080-4999-9183-1c02e33adbce	5fa8274a-1dc5-400c-b754-78306aa23cb9	e00b3023-37cf-4852-b51a-6a132a244201	\N
69343bbe-f1ec-4e60-9f80-6bfd33dc332a	4.0000	0.24	18.00	0.40	1.60	1.3559	e716397a-fe6d-4141-8397-fd40aa66542f	\N	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N
628d4e0b-ef81-493d-a161-7c561b396292	5.0000	10.68	18.00	14.00	70.00	59.3220	e716397a-fe6d-4141-8397-fd40aa66542f	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N
\.


--
-- TOC entry 5732 (class 0 OID 16759)
-- Dependencies: 224
-- Data for Name: detalle_devolucion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_devolucion (id, cantidad_devuelta, estado_producto, observacion, precio_unitario_ref, detalle_venta_id, devolucion_id, fraccion_id, producto_id, cantidad_stock, subtotal, almacen_id) FROM stdin;
03660fd8-cda3-4155-8704-26403e05faf3	1.0000	USADO	gaa	14.00	82c2715c-edee-4251-8952-21801bde76bc	75cfb56e-b1c1-434b-b72b-81669941a52a	\N	26904a15-ebf7-4e59-a10a-200127d66494	1.0000	14.00	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b
6c559948-14fd-4948-8fa2-e89fffad0768	1.0000	USADO	feo	13.00	73fbe181-7db9-4d2f-a4df-67528810597f	75cfb56e-b1c1-434b-b72b-81669941a52a	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	1.0000	13.00	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b
c0041749-3526-4602-b2b9-9b8688970834	1.0000	DAÑADO	estaba roto o cochino	0.40	f1711d86-c3ee-4eeb-8381-157e8aa7edf2	75cfb56e-b1c1-434b-b72b-81669941a52a	\N	4f66e612-c058-4fa7-b00d-27e4fa42b086	1.0000	0.40	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b
\.


--
-- TOC entry 5733 (class 0 OID 16767)
-- Dependencies: 225
-- Data for Name: detalle_preforma; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_preforma (id, cantidad, igv_linea, nota_cambio, porcentaje_igv, precio_unitario_con_igv, subtotal, valor_unitario_neto, fraccion_id, preforma_id, producto_id, servicio_id) FROM stdin;
2df7aa8d-5a3c-4ee0-86b7-9e82ca17079b	1.0000	0.06	\N	18.00	0.40	0.40	0.3390	\N	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N
31ddf625-4d5b-4b12-9b0d-cffe21caea68	1.0000	1.98	\N	18.00	13.00	13.00	11.0169	\N	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	b5d60258-43f7-4adc-a9c1-2babb4994275	\N
00f3eb1c-aae4-44b1-9663-89c78b38f31b	1.0000	2.14	\N	18.00	14.00	14.00	11.8644	\N	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	26904a15-ebf7-4e59-a10a-200127d66494	\N
3b7e8f04-6be6-45f5-a5b0-b05f1fa5dc1a	1.0000	5.49	\N	18.00	36.00	36.00	30.5085	\N	129133be-1c9d-4f34-aa22-c33833ce5a28	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N
cc32e8d1-19d6-4fd4-bad7-842f6da503e3	1.0000	5.49	\N	18.00	36.00	36.00	30.5085	\N	d1ad4573-e9ff-471e-a551-86a6ac9f1ec6	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N
bc142453-1748-43ed-9720-9b6d07ba8f7d	1.0000	5.49	\N	18.00	36.00	36.00	30.5085	\N	545e961e-f272-4646-946e-767f2f00c6ba	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N
3dc05c42-3ee5-446f-80dd-83f101d0c174	1.0000	3.66	\N	18.00	24.00	24.00	20.3390	\N	545e961e-f272-4646-946e-767f2f00c6ba	47efdd42-cb59-4eab-8303-3681610da183	\N
f7ee3ea2-90f2-4b35-85ef-4bf6fa33ecc5	1.0000	0.06	\N	18.00	0.40	0.40	0.3390	\N	45e4bd7f-2f04-41a4-83d2-d567168dfb48	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N
66e92185-604b-485c-89c2-172ba9618dd6	1.0000	1.98	\N	18.00	13.00	13.00	11.0169	\N	45e4bd7f-2f04-41a4-83d2-d567168dfb48	b5d60258-43f7-4adc-a9c1-2babb4994275	\N
\.


--
-- TOC entry 5734 (class 0 OID 16774)
-- Dependencies: 226
-- Data for Name: detalle_venta; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_venta (id, cantidad, igv_linea, porcentaje_igv, precio_unitario_con_igv, subtotal, valor_unitario_neto, fraccion_id, producto_id, servicio_id, venta_id, factor_historico, presentacion_historica) FROM stdin;
78411bc0-2997-4eb4-9487-04eaf96b5f89	1.0000	5.49	18.00	36.00	36.00	30.5085	\N	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	d5ca9411-2f8a-4264-bd2f-aac271474ade	\N	\N
eedc7f9c-c7f5-4bdd-a5e8-a350d509e6ac	1.0000	1.98	18.00	13.00	13.00	11.0169	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	9698587e-e648-40e9-b234-6dde4215323a	\N	\N
f1711d86-c3ee-4eeb-8381-157e8aa7edf2	1.0000	0.06	18.00	0.40	0.40	0.3390	\N	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N	a1a274bb-9e6b-4132-9647-8745915d5025	\N	\N
73fbe181-7db9-4d2f-a4df-67528810597f	1.0000	1.98	18.00	13.00	13.00	11.0169	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	a1a274bb-9e6b-4132-9647-8745915d5025	\N	\N
82c2715c-edee-4251-8952-21801bde76bc	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	a1a274bb-9e6b-4132-9647-8745915d5025	\N	\N
b92212a4-99f6-43ce-96e3-2a7b8d5ae990	1.0000	2.44	18.00	16.00	16.00	13.5593	\N	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N	8e50fe27-120c-462a-9fe2-06fd42f51b37	\N	\N
85118668-20d8-42e3-a76a-db7759d6e7fc	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	8e50fe27-120c-462a-9fe2-06fd42f51b37	\N	\N
3cb04237-de35-4495-94bb-7936a5507df0	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	a77b2e84-6897-4b19-8d31-06eabdc498f9	\N	\N
38806083-8e31-4e45-9a68-085d20278769	1.0000	2.44	18.00	16.00	16.00	13.5593	\N	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N	ebc99bea-eb30-4be1-8358-90d899d9502a	\N	\N
b9d3e241-c57a-49bd-a7ef-cfd447e040d6	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	ebc99bea-eb30-4be1-8358-90d899d9502a	\N	\N
c59a9529-7437-425a-8259-4c506d952818	1.0000	1.98	18.00	13.00	13.00	11.0169	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	ebc99bea-eb30-4be1-8358-90d899d9502a	\N	\N
59cefc69-6a9e-47b5-bcb8-db47d1547680	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e	\N	\N
0a15089e-e5d8-4aae-912e-aee0e24994a9	1.0000	1.98	18.00	13.00	13.00	11.0169	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e	\N	\N
0098a772-82d8-4838-be55-4fe83ac676f5	1.0000	5.49	18.00	36.00	36.00	30.5085	\N	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	e03b7ef5-3cd9-4f4a-9cea-86213912f223	\N	\N
470979e6-4694-431e-b991-973c06db7ba8	1.0000	3.66	18.00	24.00	24.00	20.3390	\N	47efdd42-cb59-4eab-8303-3681610da183	\N	e03b7ef5-3cd9-4f4a-9cea-86213912f223	\N	\N
a657c83c-873b-4311-aa7f-1ce655608797	1.0000	0.06	18.00	0.40	0.40	0.3390	\N	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N	2ba6491a-af25-4b63-ac82-1839d804e610	\N	\N
eef891ad-7460-4407-8f55-ff0e4ad178be	1.0000	1.98	18.00	13.00	13.00	11.0169	\N	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	2ba6491a-af25-4b63-ac82-1839d804e610	\N	\N
caf445dc-66df-4e5d-9397-3b490fcd50be	1.0000	10.30	18.00	67.50	67.50	57.2034	4cbf6e20-e426-484f-9191-24990dfc304f	f340bded-bb28-4316-a387-7f362d63ac79	\N	de33232a-ff35-44b6-8fc9-a0add2576f7c	\N	\N
054cd6fe-5259-40f2-924b-4fd547f10358	1.0000	20.48	18.00	134.25	134.25	113.7712	cfd4f08e-7855-48bb-a05f-a7f476384c48	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	07ffe1a9-5679-4606-93bc-af92e19b51dc	\N	\N
ec12b889-cb19-4734-b78c-911764fbd1ae	1.0000	2.44	18.00	16.00	16.00	13.5593	\N	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N	422fb183-8383-4d4e-8b38-1f241d5421c1	\N	\N
4974f9a6-3e9c-40ff-afbe-17adf2377fca	1.0000	2.14	18.00	14.00	14.00	11.8644	\N	26904a15-ebf7-4e59-a10a-200127d66494	\N	422fb183-8383-4d4e-8b38-1f241d5421c1	\N	\N
\.


--
-- TOC entry 5735 (class 0 OID 16779)
-- Dependencies: 227
-- Data for Name: devoluciones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.devoluciones (id, created_at, estado, fecha_resolucion, fecha_solicitud, motivo, observacion_admin, aprobado_por, cliente_id, sede_id, solicitado_por, venta_id, codigo, monto_total) FROM stdin;
75cfb56e-b1c1-434b-b72b-81669941a52a	2026-11-12 14:08:02.813245	APROBADA	2026-11-12 15:30:44.236577	2026-11-12 14:08:02.813245	Estaba feo	si p ta feo	633d5b17-75d0-4e6e-acb0-2cfddef072f3	bb30be48-accc-491c-b344-eb463e77f915	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	a1a274bb-9e6b-4132-9647-8745915d5025	DEV-2026-000001	27.40
\.


--
-- TOC entry 5770 (class 0 OID 51387)
-- Dependencies: 262
-- Data for Name: finanzas_cuenta_metodos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_cuenta_metodos (cuenta_id, metodo_pago) FROM stdin;
\.


--
-- TOC entry 5771 (class 0 OID 51393)
-- Dependencies: 263
-- Data for Name: finanzas_cuentas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_cuentas (id, activa, created_at, entidad, nombre, tipo, ultimos_digitos, updated_at, creado_por, sede_id) FROM stdin;
\.


--
-- TOC entry 5736 (class 0 OID 16787)
-- Dependencies: 228
-- Data for Name: finanzas_cuentas_por_pagar; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_cuentas_por_pagar (id, created_at, descripcion, estado, fecha_pago, fecha_vencimiento, metodo_pago, monto_pagado, monto_total, referencia_id, tipo_referencia, pagado_por, sede_id, compra_id, proveedor_id) FROM stdin;
abca8fc9-f31b-4f36-a377-8f928c0b51ff	2026-11-12 15:39:10.543057	Compra OC-2026-0001 - Razon prueba	PAGADO	2026-11-12 15:39:38.608664	2026-11-17	EFECTIVO	50.50	50.50	5b88f536-fc45-4fe8-81d7-9067d799515f	COMPRA	633d5b17-75d0-4e6e-acb0-2cfddef072f3	2c0d98ec-1680-4662-a9af-e66d23e44345	5b88f536-fc45-4fe8-81d7-9067d799515f	fa26dbe2-7a15-434d-a909-12be7bb276ad
\.


--
-- TOC entry 5772 (class 0 OID 51399)
-- Dependencies: 264
-- Data for Name: finanzas_pagos_cxp; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_pagos_cxp (id, created_at, fecha_pago, metodo_pago, monto, observaciones, referencia, cuenta_por_pagar_id, registrado_por) FROM stdin;
086fc29c-caea-48f3-b4ce-99db95764792	2026-11-12 15:39:38.610666	2026-11-12 15:39:38.609666	EFECTIVO	50.50	fdasdsf	rt	abca8fc9-f31b-4f36-a377-8f928c0b51ff	633d5b17-75d0-4e6e-acb0-2cfddef072f3
\.


--
-- TOC entry 5737 (class 0 OID 16796)
-- Dependencies: 229
-- Data for Name: finanzas_retiros_socio; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_retiros_socio (id, descripcion, fecha_retiro, monto_retirado, origen_fondos, admin_id, sede_id, turno_caja_id, created_at, estado, fecha_anulacion, impacto_caja_revertido, motivo_anulacion, anulado_por) FROM stdin;
\.


--
-- TOC entry 5773 (class 0 OID 51408)
-- Dependencies: 265
-- Data for Name: finanzas_saldos_cuenta; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.finanzas_saldos_cuenta (id, created_at, fecha_corte, observacion, saldo, cuenta_id, registrado_por) FROM stdin;
\.


--
-- TOC entry 5774 (class 0 OID 51415)
-- Dependencies: 266
-- Data for Name: gastos_empresariales; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.gastos_empresariales (id, anulado, created_at, descripcion, fecha, monto, tipo, user_id, sede_id) FROM stdin;
\.


--
-- TOC entry 5775 (class 0 OID 51421)
-- Dependencies: 267
-- Data for Name: horario_operativo; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.horario_operativo (id, activo, aviso_imagen, horario_json, mensaje) FROM stdin;
\.


--
-- TOC entry 5794 (class 0 OID 76551)
-- Dependencies: 286
-- Data for Name: ia_documento; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ia_documento (id, titulo, version, sede_id, trabajadores, desde, hasta, autor, aprobado_por, aprobado_en, retirado, retirado_por, retirado_en) FROM stdin;
\.


--
-- TOC entry 5795 (class 0 OID 76577)
-- Dependencies: 287
-- Data for Name: ia_fragmento; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ia_fragmento (id, documento, pagina, seccion, contenido) FROM stdin;
\.


--
-- TOC entry 5738 (class 0 OID 16804)
-- Dependencies: 230
-- Data for Name: kardex_movimientos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.kardex_movimientos (id, cantidad_movida, created_at, observacion, referencia_id, stock_resultante, tipo_movimiento, tipo_referencia, almacen_id, producto_id, user_id, costo_unitario, precio_venta, factor_historico, presentacion_historica, detalle_origen_id, fraccion_historica_id, cantidad_comercial) FROM stdin;
e71cd49c-e5b4-45d6-9165-f4712aae4c41	24.0000	2026-11-12 12:43:36.566455	Stock inicial del catálogo. SKU PC-4	\N	24.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	77035af2-541d-4b99-b80c-e2c54c0f6b0a	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	45.0000	89.00	\N	\N	\N	\N	\N
23bb463e-a1c2-49a5-a3c8-36a3c05c5531	18.0000	2026-11-12 12:43:36.580987	Stock inicial del catálogo. SKU PC-6	\N	18.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	645ff1cd-cdbe-419c-8198-c9795ee86d0c	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	62.0000	120.00	\N	\N	\N	\N	\N
8a5b2ee2-bb75-433f-9e20-ab7089678080	12.0000	2026-11-12 12:43:36.591185	Stock inicial del catálogo. SKU PC-8	\N	12.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	336f43fb-1b4e-410f-9f73-a7a91bc69069	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	78.0000	149.00	\N	\N	\N	\N	\N
a668bad2-0072-4f10-936b-a3897188273f	10.0000	2026-11-12 12:43:36.6017	Stock inicial del catálogo. SKU PC-10	\N	10.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	95.0000	179.00	\N	\N	\N	\N	\N
5f723eab-8a13-4962-881c-bea0b174ff56	8.0000	2026-11-12 12:43:36.613209	Stock inicial del catálogo. SKU PCS-2	\N	8.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	55.0000	110.00	\N	\N	\N	\N	\N
736e0c7d-c155-4cef-9aa7-33d413123492	8.0000	2026-11-12 12:43:36.623976	Stock inicial del catálogo. SKU PCS-3	\N	8.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	f340bded-bb28-4316-a387-7f362d63ac79	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	70.0000	135.00	\N	\N	\N	\N	\N
e5e866cd-9bb2-430d-9359-514be180226a	6.0000	2026-11-12 12:43:36.633499	Stock inicial del catálogo. SKU PCS-4	\N	6.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	e00b3023-37cf-4852-b51a-6a132a244201	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	88.0000	168.00	\N	\N	\N	\N	\N
01b01f6b-6d11-4ca6-bacf-6b000fb55738	40.0000	2026-11-12 12:43:36.642018	Stock inicial del catálogo. SKU PF-H	\N	40.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4225a1ba-04de-4ba9-a284-b7d9e0808caa	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	8.0000	16.00	\N	\N	\N	\N	\N
9286f9ba-dfe3-4dc7-8e83-5aa2e607be3c	40.0000	2026-11-12 12:43:36.650525	Stock inicial del catálogo. SKU PF-U	\N	40.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	7.0000	14.00	\N	\N	\N	\N	\N
447f24d8-0b8d-456f-ad26-2d9bea676784	30.0000	2026-11-12 12:43:36.65904	Stock inicial del catálogo. SKU PF-R	\N	30.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	6.5000	13.00	\N	\N	\N	\N	\N
25c00a5a-c6c0-4a5d-bfdb-f157b85d6591	20.0000	2026-11-12 12:43:36.666047	Stock inicial del catálogo. SKU PF-ANG	\N	20.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	538f0611-1565-41e8-8a5f-567f19beff5f	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	9.0000	18.00	\N	\N	\N	\N	\N
2301c3d5-4887-4823-8ba7-f7645744fcad	100.0000	2026-11-12 12:43:36.672561	Stock inicial del catálogo. SKU PF-CLIP	\N	100.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	5eda86f4-68a0-4d94-815d-1c904d218a06	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	1.5000	3.50	\N	\N	\N	\N	\N
b4c502cd-6253-4692-8abc-308d130d67ea	500.0000	2026-11-12 12:43:36.680072	Stock inicial del catálogo. SKU AC-TOR	\N	500.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	0.1500	0.40	\N	\N	\N	\N	\N
3be9be35-5b43-40f4-9daa-e066db8f6f5c	500.0000	2026-11-12 12:43:36.687073	Stock inicial del catálogo. SKU AC-ARAN	\N	500.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	8832148f-d6b8-4807-b813-852409ad1d19	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	0.0800	0.25	\N	\N	\N	\N	\N
6eb1f959-2dd8-4ebd-b7ca-474db77464c5	36.0000	2026-11-12 12:43:36.695196	Stock inicial del catálogo. SKU AC-SIL	\N	36.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	47efdd42-cb59-4eab-8303-3681610da183	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	12.0000	24.00	\N	\N	\N	\N	\N
3716c6c3-44f7-4df6-93a6-37912deafc2c	20.0000	2026-11-12 12:43:36.701677	Stock inicial del catálogo. SKU AC-CINT	\N	20.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	20e751d6-fcd1-4ec8-9128-f225f486dfcb	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	18.0000	36.00	\N	\N	\N	\N	\N
9b40d16c-7a88-4cd4-90a7-88d6aa58e065	50.0000	2026-11-12 12:43:36.707675	Stock inicial del catálogo. SKU AC-TAPA	\N	50.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4a189978-7643-4e29-8284-7f4d4991ac4d	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	4.0000	9.00	\N	\N	\N	\N	\N
d98ecf5c-d12d-431c-8c79-370e7bc93d39	40.0000	2026-11-12 12:43:36.713185	Stock inicial del catálogo. SKU AC-ESC	\N	40.0000	ENTRADA	AJUSTE	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	d20e9b11-6b13-4364-98c5-72935374b1ea	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	3.5000	8.00	\N	\N	\N	\N	\N
35bf4d55-f293-4f2b-a6db-d8d769ecbe15	1.0000	2026-11-12 13:47:57.95301	Salida automática por venta B001-00000001	d5ca9411-2f8a-4264-bd2f-aac271474ade	19.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	20e751d6-fcd1-4ec8-9128-f225f486dfcb	5898d74b-4f98-489f-a4b4-59d70eff3145	18.0000	36.00	\N	\N	\N	\N	\N
2975ff17-68b4-4de7-a54e-27d5233dc739	1.0000	2026-11-12 13:49:48.841813	Salida automática por venta B001-00000002	9698587e-e648-40e9-b234-6dde4215323a	29.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	5898d74b-4f98-489f-a4b4-59d70eff3145	6.5000	13.00	\N	\N	\N	\N	\N
747e5512-61d3-4ff0-a7df-2da50979cbb6	1.0000	2026-11-12 13:57:54.407472	Salida automática por venta B001-00000003	a1a274bb-9e6b-4132-9647-8745915d5025	499.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	5898d74b-4f98-489f-a4b4-59d70eff3145	0.1500	0.40	\N	\N	\N	\N	\N
66a8c11c-ad1f-4ccd-b9c2-2cde573d6bb8	1.0000	2026-11-12 13:57:54.412984	Salida automática por venta B001-00000003	a1a274bb-9e6b-4132-9647-8745915d5025	28.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	5898d74b-4f98-489f-a4b4-59d70eff3145	6.5000	13.00	\N	\N	\N	\N	\N
43295245-55f2-464f-8b2a-077b0b0f0110	1.0000	2026-11-12 13:57:54.41598	Salida automática por venta B001-00000003	a1a274bb-9e6b-4132-9647-8745915d5025	39.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	5898d74b-4f98-489f-a4b4-59d70eff3145	7.0000	14.00	\N	\N	\N	\N	\N
107d9250-6ccb-4b26-9f3a-f0d55ee3fde0	1.0000	2026-11-12 14:09:47.658887	Salida automática por venta B001-00000004	8e50fe27-120c-462a-9fe2-06fd42f51b37	39.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4225a1ba-04de-4ba9-a284-b7d9e0808caa	5898d74b-4f98-489f-a4b4-59d70eff3145	8.0000	16.00	\N	\N	\N	\N	\N
2940ba83-946b-4ca7-9b50-40c3d93f8b34	1.0000	2026-11-12 14:09:47.664151	Salida automática por venta B001-00000004	8e50fe27-120c-462a-9fe2-06fd42f51b37	38.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	5898d74b-4f98-489f-a4b4-59d70eff3145	7.0000	14.00	\N	\N	\N	\N	\N
798082cd-a4e0-420f-b21d-b6dac12f5e67	1.0000	2026-11-12 14:12:37.064971	Salida automática por venta B001-00000005	a77b2e84-6897-4b19-8d31-06eabdc498f9	37.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	5898d74b-4f98-489f-a4b4-59d70eff3145	7.0000	14.00	\N	\N	\N	\N	\N
948d04aa-0fe6-4561-baef-21865ab1516f	1.0000	2026-11-12 14:51:52.395263	Salida automática por venta B001-00000006	ebc99bea-eb30-4be1-8358-90d899d9502a	38.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4225a1ba-04de-4ba9-a284-b7d9e0808caa	633d5b17-75d0-4e6e-acb0-2cfddef072f3	8.0000	16.00	\N	\N	\N	\N	\N
34ee80a5-8bc9-4a0b-9cf4-65ea18b996a3	1.0000	2026-11-12 14:51:52.400263	Salida automática por venta B001-00000006	ebc99bea-eb30-4be1-8358-90d899d9502a	36.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	633d5b17-75d0-4e6e-acb0-2cfddef072f3	7.0000	14.00	\N	\N	\N	\N	\N
49fc58dd-140e-46a1-87ed-59ac66f8d1f1	1.0000	2026-11-12 14:51:52.402768	Salida automática por venta B001-00000006	ebc99bea-eb30-4be1-8358-90d899d9502a	27.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6.5000	13.00	\N	\N	\N	\N	\N
06c64343-70a9-4499-a6b9-acdacb9291c4	1.0000	2026-11-12 15:28:14.075358	Salida automática por venta B001-00000007	9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e	35.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	633d5b17-75d0-4e6e-acb0-2cfddef072f3	7.0000	14.00	\N	\N	\N	\N	\N
7602dcaa-a9c7-4d3c-ab02-17ed2bd947fb	1.0000	2026-11-12 15:28:14.081357	Salida automática por venta B001-00000007	9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e	26.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6.5000	13.00	\N	\N	\N	\N	\N
104b737e-9614-4f9f-a377-cdaeee3c5c2d	1.0000	2026-11-12 15:28:40.317741	Salida automática por venta B001-00000008	e03b7ef5-3cd9-4f4a-9cea-86213912f223	18.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	20e751d6-fcd1-4ec8-9128-f225f486dfcb	633d5b17-75d0-4e6e-acb0-2cfddef072f3	18.0000	36.00	\N	\N	\N	\N	\N
da26f9fc-80c1-4ee6-80ec-0272a33f740c	1.0000	2026-11-12 15:28:40.323746	Salida automática por venta B001-00000008	e03b7ef5-3cd9-4f4a-9cea-86213912f223	35.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	47efdd42-cb59-4eab-8303-3681610da183	633d5b17-75d0-4e6e-acb0-2cfddef072f3	12.0000	24.00	\N	\N	\N	\N	\N
6e0e078c-2061-4b66-aa97-581c3dc6dcab	1.0000	2026-11-12 15:30:10.74532	Salida automática por venta B001-00000009	2ba6491a-af25-4b63-ac82-1839d804e610	498.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	633d5b17-75d0-4e6e-acb0-2cfddef072f3	0.1500	0.40	\N	\N	\N	\N	\N
564a660b-c494-4a9a-ad9c-c99d48db8f13	1.0000	2026-11-12 15:30:10.749831	Salida automática por venta B001-00000009	2ba6491a-af25-4b63-ac82-1839d804e610	25.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6.5000	13.00	\N	\N	\N	\N	\N
96438e73-5a45-4b63-986f-7bd928ba7936	1.0000	2026-11-12 15:30:44.224558	Devolución DEV-2026-000001 (USADO) de venta B001-00000003	75cfb56e-b1c1-434b-b72b-81669941a52a	36.0000	ENTRADA	DEVOLUCION	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	633d5b17-75d0-4e6e-acb0-2cfddef072f3	7.0000	14.00	\N	\N	\N	\N	\N
25a89eee-b754-4ad9-b077-58cd34cd7f6b	1.0000	2026-11-12 15:30:44.228068	Merma por devolución DEV-2026-000001: producto USADO	75cfb56e-b1c1-434b-b72b-81669941a52a	35.0000	SALIDA	MERMA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	633d5b17-75d0-4e6e-acb0-2cfddef072f3	7.0000	14.00	\N	\N	\N	\N	\N
a5675e09-e5c8-4ca3-ae20-cb9555c79dff	1.0000	2026-11-12 15:30:44.230071	Devolución DEV-2026-000001 (USADO) de venta B001-00000003	75cfb56e-b1c1-434b-b72b-81669941a52a	26.0000	ENTRADA	DEVOLUCION	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6.5000	13.00	\N	\N	\N	\N	\N
c8a5c152-f685-4be1-ac50-f9b6a32167ca	1.0000	2026-11-12 15:30:44.232069	Merma por devolución DEV-2026-000001: producto USADO	75cfb56e-b1c1-434b-b72b-81669941a52a	25.0000	SALIDA	MERMA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6.5000	13.00	\N	\N	\N	\N	\N
89f22541-88d6-4ce8-bcbb-db54a14d7774	1.0000	2026-11-12 15:30:44.234572	Devolución DEV-2026-000001 (DAÑADO) de venta B001-00000003	75cfb56e-b1c1-434b-b72b-81669941a52a	499.0000	ENTRADA	DEVOLUCION	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	633d5b17-75d0-4e6e-acb0-2cfddef072f3	0.1500	0.40	\N	\N	\N	\N	\N
9ab68dd3-f0c1-4ae7-9535-63071f995754	1.0000	2026-11-12 15:30:44.236577	Merma por devolución DEV-2026-000001: producto DAÑADO	75cfb56e-b1c1-434b-b72b-81669941a52a	498.0000	SALIDA	MERMA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	633d5b17-75d0-4e6e-acb0-2cfddef072f3	0.1500	0.40	\N	\N	\N	\N	\N
16bff22b-f57f-49e7-982e-3e409bbaf12b	0.5000	2026-11-12 15:32:02.345755	Salida automática por venta B001-00000010	de33232a-ff35-44b6-8fc9-a0add2576f7c	7.5000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	f340bded-bb28-4316-a387-7f362d63ac79	633d5b17-75d0-4e6e-acb0-2cfddef072f3	70.0000	135.00	\N	\N	\N	\N	\N
cfda335f-f3d8-4656-b2e2-c9a8c059755d	0.7500	2026-11-12 15:34:42.267398	Salida automática por venta B001-00000011	07ffe1a9-5679-4606-93bc-af92e19b51dc	9.2500	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	633d5b17-75d0-4e6e-acb0-2cfddef072f3	95.0000	179.00	\N	\N	\N	\N	\N
bf2bd806-2061-4d8f-9c29-42dfbfe11f31	1.0000	2026-11-12 15:35:31.69875	Salida automática por venta B001-00000012	422fb183-8383-4d4e-8b38-1f241d5421c1	37.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4225a1ba-04de-4ba9-a284-b7d9e0808caa	633d5b17-75d0-4e6e-acb0-2cfddef072f3	8.0000	16.00	\N	\N	\N	\N	\N
4068a407-b4b7-4197-9018-72cb79d16950	1.0000	2026-11-12 15:35:31.702439	Salida automática por venta B001-00000012	422fb183-8383-4d4e-8b38-1f241d5421c1	34.0000	SALIDA	VENTA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	633d5b17-75d0-4e6e-acb0-2cfddef072f3	7.0000	14.00	\N	\N	\N	\N	\N
ebac8303-507d-476b-a12b-159f93e1d64b	1.0000	2026-11-12 15:39:10.540545	Entrada por compra OC-2026-0001	5b88f536-fc45-4fe8-81d7-9067d799515f	19.0000	ENTRADA	COMPRA	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	20e751d6-fcd1-4ec8-9128-f225f486dfcb	633d5b17-75d0-4e6e-acb0-2cfddef072f3	18.0000	36.00	\N	\N	\N	\N	\N
\.


--
-- TOC entry 5793 (class 0 OID 76534)
-- Dependencies: 285
-- Data for Name: lecturas_aviso; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lecturas_aviso (id, aviso_id, usuario_id, leida_at, archivada) FROM stdin;
\.


--
-- TOC entry 5776 (class 0 OID 51428)
-- Dependencies: 268
-- Data for Name: mensajes_web; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.mensajes_web (id, archivado, asunto, bien, correo, created_at, direccion, documento_numero, documento_tipo, empresa, estado, gestionado_at, leido, mensaje, monto, nombre, nota_gestion, pedido, telefono, tipo_mensaje) FROM stdin;
\.


--
-- TOC entry 5739 (class 0 OID 16813)
-- Dependencies: 231
-- Data for Name: movilidades; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.movilidades (id, activo, created_at, marca, modelo, placa, tipo, conductor_id, sede_id) FROM stdin;
\.


--
-- TOC entry 5777 (class 0 OID 51436)
-- Dependencies: 269
-- Data for Name: movimientos_caja_chica; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.movimientos_caja_chica (id, concepto, created_at, detalle, monto, tipo, turno_id, user_id) FROM stdin;
\.


--
-- TOC entry 5778 (class 0 OID 51443)
-- Dependencies: 270
-- Data for Name: notificaciones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notificaciones (id, clave, created_at, detalle, eliminada, leida, leida_at, ruta, tipo, titulo, sede_id) FROM stdin;
\.


--
-- TOC entry 5740 (class 0 OID 16818)
-- Dependencies: 232
-- Data for Name: ordenes_despacho; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ordenes_despacho (id, created_at, direccion_entrega, estado, fecha_entrega, fecha_programada, observaciones, referencia_entrega, url_evidencia_entrega, movilidad_id, responsable_id, sede_id, venta_id, codigo_seguimiento, contacto_nombre, contacto_telefono, evidencia_content_type, evidencia_nombre_original, fecha_asignacion, fecha_salida, intentos_fallidos, latitud_entrega, longitud_entrega, motivo_fallo, recibido_por_documento, recibido_por_nombre, updated_at, creado_por) FROM stdin;
83768821-6c63-47f7-a604-793e3994d83b	2026-11-12 14:30:18.433634	gaa	PENDIENTE	\N	2026-11-12	ggaaaa	ggaa	\N	\N	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	d5ca9411-2f8a-4264-bd2f-aac271474ade	DESP-2026-000001	gaa	945361152	\N	\N	\N	\N	0	\N	\N	\N	\N	\N	2026-11-12 14:30:18.433634	5898d74b-4f98-489f-a4b4-59d70eff3145
\.


--
-- TOC entry 5741 (class 0 OID 16826)
-- Dependencies: 233
-- Data for Name: pagos_venta; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pagos_venta (id, created_at, metodo_pago, monto, referencia, venta_id) FROM stdin;
77d9fe71-7569-45bd-a537-dda15267babe	2026-11-12 13:47:57.95301	EFECTIVO	36.00	\N	d5ca9411-2f8a-4264-bd2f-aac271474ade
7b8f8ce8-6e49-430a-9920-a7990a48c692	2026-11-12 13:49:48.841813	SIP_AGORA	13.00	123	9698587e-e648-40e9-b234-6dde4215323a
6c90a539-1261-47bb-9f16-109b992b1d13	2026-11-12 13:57:54.41598	EFECTIVO	27.40	\N	a1a274bb-9e6b-4132-9647-8745915d5025
84eaeeaa-d531-4e98-90d9-10892661285e	2026-11-12 14:09:47.664151	EFECTIVO	30.00	\N	8e50fe27-120c-462a-9fe2-06fd42f51b37
d76c8175-e8e2-4f95-8d22-607503196bd6	2026-11-12 14:12:37.064971	EFECTIVO	14.00	\N	a77b2e84-6897-4b19-8d31-06eabdc498f9
ea2bbea0-1db4-4d1e-b21c-0cc2497d9eef	2026-11-12 14:51:52.402768	EFECTIVO	43.00	\N	ebc99bea-eb30-4be1-8358-90d899d9502a
d65b31df-9adc-40b8-8f71-0a0f8e7fd9d1	2026-11-12 15:28:14.081357	EFECTIVO	27.00	\N	9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e
7826eb2a-2eb3-48a4-b2e9-97172af976a2	2026-11-12 15:28:40.323746	EFECTIVO	60.00	\N	e03b7ef5-3cd9-4f4a-9cea-86213912f223
c16326f8-2542-4727-9a16-208b7c3b05d2	2026-11-12 15:30:10.749831	EFECTIVO	13.40	\N	2ba6491a-af25-4b63-ac82-1839d804e610
ec00a56b-99af-4546-ad2e-552607beafcd	2026-11-12 15:32:02.346754	EFECTIVO	67.50	fa	de33232a-ff35-44b6-8fc9-a0add2576f7c
6207c324-93a4-456e-a80b-a9eb58056c23	2026-11-12 15:34:42.267398	EFECTIVO	134.25	\N	07ffe1a9-5679-4606-93bc-af92e19b51dc
adbbd930-3c8d-495e-92e7-f71eba284819	2026-11-12 15:35:31.702439	EFECTIVO	30.00	\N	422fb183-8383-4d4e-8b38-1f241d5421c1
\.


--
-- TOC entry 5779 (class 0 OID 51450)
-- Dependencies: 271
-- Data for Name: parametro_cotizacion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parametro_cotizacion (id, utilidad_porcentaje) FROM stdin;
1	0.00
\.


--
-- TOC entry 5797 (class 0 OID 76609)
-- Dependencies: 289
-- Data for Name: pieza; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pieza (id, stock_id, padre, largo, ancho, factor, estado, detalle, referencia) FROM stdin;
\.


--
-- TOC entry 5798 (class 0 OID 76628)
-- Dependencies: 290
-- Data for Name: pieza_evento; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pieza_evento (id, pieza_id, operacion, movimiento, autor, tipo, fecha) FROM stdin;
\.


--
-- TOC entry 5796 (class 0 OID 76597)
-- Dependencies: 288
-- Data for Name: pieza_formato; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pieza_formato (stock_id, largo, ancho, unidad) FROM stdin;
\.


--
-- TOC entry 5742 (class 0 OID 16832)
-- Dependencies: 234
-- Data for Name: preformas_venta; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.preformas_venta (id, created_at, estado, fecha_expiracion, observaciones, subtotal_neto_estimado, total_estimado, total_igv_estimado, cliente_id, cotizacion_id, sede_id, turno_caja_id, user_id, venta_id, codigo, fecha_cancelacion, fecha_confirmacion, motivo_cancelacion, updated_at, cancelado_por, confirmado_por) FROM stdin;
12ff9bc4-bfa9-46b0-997f-dad5a8384f77	2026-11-12 13:48:29.763097	CONFIRMADA	2026-11-12 14:48:29.762098	\N	23.22	27.40	4.18	bb30be48-accc-491c-b344-eb463e77f915	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	4969ad24-ac95-477f-8fdb-619d6f0ab0af	5898d74b-4f98-489f-a4b4-59d70eff3145	a1a274bb-9e6b-4132-9647-8745915d5025	PRE-2026-000001	\N	2026-11-12 13:57:54.41698	\N	2026-11-12 13:57:54.428991	\N	5898d74b-4f98-489f-a4b4-59d70eff3145
129133be-1c9d-4f34-aa22-c33833ce5a28	2026-11-12 13:57:30.517805	CANCELADA	2026-11-12 14:57:30.517805	\N	30.51	36.00	5.49	\N	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	\N	PRE-2026-000002	2026-11-12 14:00:09.683343	\N	gaa	2026-11-12 14:00:09.688504	5898d74b-4f98-489f-a4b4-59d70eff3145	\N
d1ad4573-e9ff-471e-a551-86a6ac9f1ec6	2026-11-12 13:57:32.51074	EXPIRADA	2026-11-12 14:57:32.51074	\N	30.51	36.00	5.49	\N	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	\N	PRE-2026-000003	\N	\N	\N	2026-11-12 15:02:02.522701	\N	\N
545e961e-f272-4646-946e-767f2f00c6ba	2026-11-12 15:28:26.335808	CONFIRMADA	2026-11-12 16:28:26.335808	\N	50.85	60.00	9.15	\N	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	e03b7ef5-3cd9-4f4a-9cea-86213912f223	PRE-2026-000004	\N	2026-11-12 15:28:40.324749	\N	2026-11-12 15:28:40.328809	\N	633d5b17-75d0-4e6e-acb0-2cfddef072f3
45e4bd7f-2f04-41a4-83d2-d567168dfb48	2026-11-12 15:29:46.976231	CONFIRMADA	2026-11-12 16:29:46.976231	\N	11.36	13.40	2.04	\N	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	2ba6491a-af25-4b63-ac82-1839d804e610	PRE-2026-000005	\N	2026-11-12 15:30:10.749831	\N	2026-11-12 15:30:10.754343	\N	633d5b17-75d0-4e6e-acb0-2cfddef072f3
\.


--
-- TOC entry 5743 (class 0 OID 16840)
-- Dependencies: 235
-- Data for Name: productos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.productos (id, activo, codigo_sku, created_at, descripcion, es_fraccionable, incluye_igv, nombre, precio_compra, precio_venta_base, tipo, tipo_afectacion, unidad, categoria_id, proveedor_id, codigo_proveedor, destacado, disponible_venta, imagen, oferta, oferta_desde, oferta_hasta, oferta_manual, oferta_porcentaje, permite_stock_negativo, precio_mayorista, precio_oferta, tiempo_reposicion_dias, visible_catalogo) FROM stdin;
77035af2-541d-4b99-b80c-e2c54c0f6b0a	t	PC-4	2026-11-12 12:43:36.547426	Plancha alveolar de 4 mm para techos ligeros.	t	t	Policarbonato alveolar 4 mm	45.00	89.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
645ff1cd-cdbe-419c-8198-c9795ee86d0c	t	PC-6	2026-11-12 12:43:36.577476	Plancha alveolar de 6 mm, el corte habitual de obra.	t	t	Policarbonato alveolar 6 mm	62.00	120.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
336f43fb-1b4e-410f-9f73-a7a91bc69069	t	PC-8	2026-11-12 12:43:36.588992	Plancha alveolar de 8 mm para cubiertas.	t	t	Policarbonato alveolar 8 mm	78.00	149.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	t	PC-10	2026-11-12 12:43:36.598183	Plancha alveolar de 10 mm.	t	t	Policarbonato alveolar 10 mm	95.00	179.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	t	PCS-2	2026-11-12 12:43:36.610208	Lámina sólida de 2 mm.	t	t	Policarbonato sólido 2 mm	55.00	110.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
f340bded-bb28-4316-a387-7f362d63ac79	t	PCS-3	2026-11-12 12:43:36.620972	Lámina sólida de 3 mm.	t	t	Policarbonato sólido 3 mm	70.00	135.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
e00b3023-37cf-4852-b51a-6a132a244201	t	PCS-4	2026-11-12 12:43:36.6315	Lámina sólida de 4 mm.	t	t	Policarbonato sólido 4 mm	88.00	168.00	FISICO	10	PLANCHA	e0de46dc-c5ab-4b14-9a00-49dee7032909	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
4225a1ba-04de-4ba9-a284-b7d9e0808caa	t	PF-H	2026-11-12 12:43:36.640012	Perfil H para unir planchas.	f	t	Perfil H de unión	8.00	16.00	FISICO	10	BARRA	1a0395e0-26cd-4918-8c14-95743f75b795	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
26904a15-ebf7-4e59-a10a-200127d66494	t	PF-U	2026-11-12 12:43:36.649017	Perfil U para el canto de la plancha.	f	t	Perfil U de cierre	7.00	14.00	FISICO	10	BARRA	1a0395e0-26cd-4918-8c14-95743f75b795	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
b5d60258-43f7-4adc-a9c1-2babb4994275	t	PF-R	2026-11-12 12:43:36.656531	Remate de aluminio para el borde.	f	t	Perfil de remate	6.50	13.00	FISICO	10	BARRA	1a0395e0-26cd-4918-8c14-95743f75b795	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
538f0611-1565-41e8-8a5f-567f19beff5f	t	PF-ANG	2026-11-12 12:43:36.665047	Ángulo de aluminio para esquinas.	f	t	Perfil angular	9.00	18.00	FISICO	10	BARRA	1a0395e0-26cd-4918-8c14-95743f75b795	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
5eda86f4-68a0-4d94-815d-1c904d218a06	t	PF-CLIP	2026-11-12 12:43:36.671563	Clip para sujetar la plancha al perfil.	f	t	Clip de fijación	1.50	3.50	FISICO	10	UNID	1a0395e0-26cd-4918-8c14-95743f75b795	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
4f66e612-c058-4fa7-b00d-27e4fa42b086	t	AC-TOR	2026-11-12 12:43:36.679068	Tornillo con punta para estructura metálica.	f	t	Tornillo autoperforante	0.15	0.40	FISICO	10	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
47efdd42-cb59-4eab-8303-3681610da183	t	AC-SIL	2026-11-12 12:43:36.693196	Cartucho de silicona neutra para policarbonato.	f	t	Silicona neutra	12.00	24.00	FISICO	10	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
4a189978-7643-4e29-8284-7f4d4991ac4d	t	AC-TAPA	2026-11-12 12:43:36.706676	Tapa de cierre para perfil.	f	t	Tapa de policarbonato	4.00	9.00	FISICO	10	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
d20e9b11-6b13-4364-98c5-72935374b1ea	t	AC-ESC	2026-11-12 12:43:36.712187	Escuadra para armar marcos.	f	t	Escuadra de aluminio	3.50	8.00	FISICO	10	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	t	\N	f	\N	\N	f	\N	f	\N	\N	\N	t
8832148f-d6b8-4807-b813-852409ad1d19	f	AC-ARAN	2026-11-12 12:43:36.686074	Arandela selladora para fijaciones.	f	t	Arandela de neopreno	0.08	0.25	FISICO	\N	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	\N	\N	f	\N	\N	f	\N	\N	\N	\N	\N	\N
20e751d6-fcd1-4ec8-9128-f225f486dfcb	t	AC-CINT	2026-11-12 12:43:36.699196	Cinta para sellar los alvéolos.	t	t	Cinta de aluminio	19.31	36.00	FISICO	\N	UNID	cc092763-4c50-4a43-a757-32a43a449723	\N	\N	f	\N	\N	f	\N	\N	f	\N	\N	\N	\N	\N	\N
\.


--
-- TOC entry 5744 (class 0 OID 16848)
-- Dependencies: 236
-- Data for Name: proveedores; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.proveedores (id, activo, celular, email, nombre_razon, numero_documento, tipo_documento, banco, condiciones_pago, created_at, cuenta_bancaria, dias_credito, direccion) FROM stdin;
fa26dbe2-7a15-434d-a909-12be7bb276ad	t	123456789	correo@correo	Razon prueba	123456789123	RUC	bcp	condicion	2026-11-12 15:38:38.532666	12523	5	direccion
\.


--
-- TOC entry 5780 (class 0 OID 51457)
-- Dependencies: 272
-- Data for Name: proyectos_portafolio; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.proyectos_portafolio (id, anio, cliente, created_at, dash_url, descripcion, etiquetas_json, hls_url, imagen_url, imagenes_json, lugar, orden, publicado, referencia, servicio, titulo, video_url) FROM stdin;
\.


--
-- TOC entry 5745 (class 0 OID 16853)
-- Dependencies: 237
-- Data for Name: reembolsos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reembolsos (id, created_at, estado, fecha_procesado, metodo_reembolso, monto_total_reembolso, observaciones, referencia, cliente_id, devolucion_id, procesado_por, venta_id, monto_maximo, motivo_ajuste, creado_por, turno_caja_id) FROM stdin;
f7889dc7-803f-4721-bc5d-bff393445858	2026-11-12 15:30:53.101376	PROCESADO	2026-11-12 15:30:57.192471	EFECTIVO	10.00	ga\nga	ga	bb30be48-accc-491c-b344-eb463e77f915	75cfb56e-b1c1-434b-b72b-81669941a52a	633d5b17-75d0-4e6e-acb0-2cfddef072f3	a1a274bb-9e6b-4132-9647-8745915d5025	27.40	gaa	633d5b17-75d0-4e6e-acb0-2cfddef072f3	6dceb522-0876-4da0-957f-fa869eb61e72
\.


--
-- TOC entry 5781 (class 0 OID 51464)
-- Dependencies: 273
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.refresh_tokens (id, created_at, expires_at, revocado, sesion_version, token_hash, user_id) FROM stdin;
4fd443b0-e0a6-4614-bcf5-2f828f7f9373	2026-11-12 13:08:28.308073	2026-11-26 13:08:28.306069	f	0	1247af555b403c72b71f326da07c9c7dc6988b9ed9d1cec1da05a7e361ae2df9	5898d74b-4f98-489f-a4b4-59d70eff3145
654d61cc-0d12-4820-b4db-61700251639f	2026-11-12 13:09:05.015585	2026-11-26 13:09:05.015585	t	0	d3133659122aa615505ba802b142cacd23221a82e621724449313b42eab2ffa7	5898d74b-4f98-489f-a4b4-59d70eff3145
66e0f925-b439-4a3d-bf54-f9c24b41ccf7	2026-11-12 14:48:27.48531	2026-11-26 14:48:27.48531	f	0	5855f0154c7c9a88cdfd88983b553501c29767bd5b0de13ac1253b3fe262e598	633d5b17-75d0-4e6e-acb0-2cfddef072f3
b59e3c69-b7eb-4f38-af44-ffd8ace95b61	2026-12-03 10:02:09.665571	2026-12-17 10:02:09.663572	f	0	f4907b882583189a9e5e8033ff9b6d57ef64fbcf4cc826131953b6c3dd07095f	5898d74b-4f98-489f-a4b4-59d70eff3145
4663e45d-49ab-4ac5-bf94-a75f7fdb96d7	2026-12-03 10:03:02.518539	2026-12-17 10:03:02.518033	f	0	1818a6f60d554ffd6e1d4bad577a0e5a5b2b9e3a54684b235aa65d52f634bd9c	5898d74b-4f98-489f-a4b4-59d70eff3145
5a9a4304-4e48-4ba0-99ea-b7d88610ed4e	2026-12-03 10:17:08.694858	2026-12-17 10:17:08.69069	f	0	5372dba4ffa03bd1bf8bb98c6c0218ad5d77bfb24494c21c6729f957bcf57816	5898d74b-4f98-489f-a4b4-59d70eff3145
c89cfccd-0992-43c8-985c-44f8c1143d38	2026-12-03 10:18:00.351379	2026-12-17 10:18:00.351379	f	0	8249658bca7e35cb047404736c7736990c7b0d33709e19359360b11b0f22f4f5	5898d74b-4f98-489f-a4b4-59d70eff3145
418dd5da-ab17-4edf-b7d0-975b9164e651	2026-12-03 10:40:49.051102	2026-12-17 10:40:49.051102	f	0	c240381b08d0cf82d049613b46c5fbc4b02dc64cb8fd75d891bcc647b81fc8ff	5898d74b-4f98-489f-a4b4-59d70eff3145
79f4d108-5d84-4e74-a452-9711785c8be0	2026-12-03 10:44:24.210703	2026-12-17 10:44:24.210703	f	0	1fae20ed212e0d8708ba27156b65fe851362855ad0349fdb6c921247e85ff874	5898d74b-4f98-489f-a4b4-59d70eff3145
a5a62af3-b3d7-43db-b623-876f4d3c522b	2026-12-08 13:45:56.065486	2026-12-22 13:45:56.063486	f	0	d9e24727bc9e8627c018a1a7851f6dbc613fbaa063420fa307225d117f334f40	5898d74b-4f98-489f-a4b4-59d70eff3145
3a7b3245-59d2-47b4-943f-50c528fdc32d	2026-12-13 13:53:12.580925	2026-12-27 13:53:12.580925	f	0	e2c2b41a128bcaf9287a3905a9b236c78b2828f719be737f84855c9aae82bc81	5898d74b-4f98-489f-a4b4-59d70eff3145
b323c7fe-a120-4092-ba8a-1ba419d271d7	2026-12-08 16:10:20.376124	2026-12-22 16:10:20.373612	t	0	51244b9e111ebc66855222652271ce0a6c374cc7c5e6b2c1519133f28bc518e7	5898d74b-4f98-489f-a4b4-59d70eff3145
25feda87-62c6-4f96-af01-a2888e54d6b5	2026-12-14 13:45:56.78424	2026-12-28 13:45:56.78124	f	0	4c7e4591dcf87a3eec76d408273ae384db00dea4f5f24484ed9f5641254e202f	5898d74b-4f98-489f-a4b4-59d70eff3145
9b98e035-71b1-439e-a50d-39c753ad2c20	2026-12-13 14:14:37.378346	2026-12-27 14:14:37.378346	t	0	c57c6e5eba295f8b27d663c70ebf78e9d9e14991f97c16da7a1943eabeb6c289	5898d74b-4f98-489f-a4b4-59d70eff3145
556b4e38-3f59-4ce1-bf57-b941f8cef3c2	2026-12-14 13:45:59.977754	2026-12-28 13:45:59.977754	f	0	7e9b2ca5612911622aa4d0de0fd49f695b16733f2d253821a8af8eeed705e3be	5898d74b-4f98-489f-a4b4-59d70eff3145
242e763a-7414-4245-9669-dee1036a366e	2026-12-14 15:47:05.922562	2026-12-28 15:47:05.918561	f	0	d95887f317c66e7e5ae746bdf2632fa9596129443fcd2a3294e69e2b330f9458	5898d74b-4f98-489f-a4b4-59d70eff3145
a0a4a252-f4a4-4dff-97f0-d7b95112862f	2026-12-08 13:55:24.100924	2026-12-22 13:55:24.100924	t	0	c430391b30885d1d9f9607f3059599a47b8d051babd2025df4849d8e59703614	5898d74b-4f98-489f-a4b4-59d70eff3145
2dff0058-db03-4d7c-b580-d8896b38ff70	2026-12-14 15:47:12.728518	2026-12-28 15:47:12.728518	f	0	13afa8879a43fffb1b2a563f7998850d0c504323917970ce1b1f83679e7e26d2	5898d74b-4f98-489f-a4b4-59d70eff3145
19ae5591-abfd-44ce-a50b-3936818597e6	2026-12-14 16:37:14.515678	2026-12-28 16:37:14.513679	f	0	c2b74f33badd6bcb0b7a1a907be513aa0380fd09f99865eba40e16737b0279c9	5898d74b-4f98-489f-a4b4-59d70eff3145
\.


--
-- TOC entry 5756 (class 0 OID 17921)
-- Dependencies: 248
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id, created_at, nombre, permisos_json) FROM stdin;
3ab224ec-df49-4cf0-b450-49cf2683ebca	2026-07-27 16:49:20.422207	ROLE_ADMIN	{"caja": {"leer": true, "abrir": true, "cerrar": true, "registrar_movimiento": true}, "rrhh": {"ver_turnos": true, "ver_legajos": true, "ver_mi_rrhh": true, "ver_nominas": true, "gestionar_turnos": true, "gestionar_legajos": true, "gestionar_nominas": true}, "roles": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "sedes": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "ventas": {"leer": true, "crear": true, "anular": true}, "compras": {"leer": true, "crear": true, "anular": true, "editar": true, "recibir": true, "eliminar": true}, "clientes": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "finanzas": {"leer": true, "crear": true, "editar": true, "eliminar": true, "ver_reportes": true, "aprobar_pagos": true}, "reportes": {"leer": true, "exportar": true}, "usuarios": {"leer": true, "crear": true, "editar": true, "eliminar": false}, "almacenes": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "auditoria": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "despachos": {"leer": true, "crear": true, "asignar": true, "cambiar_estado": true, "registrar_entrega": true}, "preformas": {"leer": true, "crear": true, "editar": true, "cancelar": true, "eliminar": true, "confirmar": true}, "productos": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "servicios": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "sitio_web": {"leer": true, "configurar": true, "gestionar_catalogo": true, "gestionar_portafolio": true}, "asistencia": {"marcar": true, "ver_mis_marcaciones": true}, "categorias": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "fracciones": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "inventario": {"leer": true, "ajustar": true, "transferir": true}, "movilidades": {"leer": true, "crear": true, "editar": true, "eliminar": true, "asignar_conductor": true}, "proveedores": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "cotizaciones": {"leer": true, "crear": true, "editar": true, "eliminar": true, "convertir": true}, "devoluciones": {"leer": true, "crear": true, "aprobar": true, "rechazar": true, "procesar_reembolso": true}, "mensajes_web": {"leer": true, "gestionar": true, "responder": true}, "configuracion": {"leer": true, "crear": true, "editar": true, "eliminar": true}, "notificaciones": {"leer": true, "gestionar": true}}
1731e071-dc4b-4e5a-8557-d08984672c10	2026-08-07 14:42:34.839343	ROLE_MULTIFUNCIONAL	{"caja": {"leer": true, "abrir": true, "cerrar": true, "registrar_movimiento": true}, "rrhh": {"ver_turnos": false, "ver_legajos": false, "ver_mi_rrhh": true, "ver_nominas": false, "gestionar_turnos": false, "gestionar_legajos": false, "gestionar_nominas": false}, "roles": {"leer": false, "crear": false, "editar": false, "eliminar": false}, "sedes": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "ventas": {"leer": true, "crear": true, "anular": false}, "compras": {"leer": true, "crear": true, "anular": false, "editar": true, "recibir": false, "eliminar": false}, "clientes": {"leer": true, "crear": true, "editar": true, "eliminar": false}, "finanzas": {"leer": false, "crear": false, "editar": false, "eliminar": false, "ver_reportes": false, "aprobar_pagos": false}, "reportes": {"leer": true, "exportar": false}, "usuarios": {"leer": false, "crear": false, "editar": false, "eliminar": false}, "almacenes": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "auditoria": {"leer": false, "crear": false, "editar": false, "eliminar": false}, "despachos": {"leer": true, "crear": true, "asignar": true, "cambiar_estado": true, "registrar_entrega": true}, "preformas": {"leer": true, "crear": true, "editar": true, "cancelar": true, "eliminar": false, "confirmar": true}, "productos": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "servicios": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "sitio_web": {"leer": true, "configurar": false, "gestionar_catalogo": false, "gestionar_portafolio": false}, "asistencia": {"marcar": true, "ver_mis_marcaciones": true}, "categorias": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "fracciones": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "inventario": {"leer": true, "ajustar": false, "transferir": false}, "movilidades": {"leer": true, "crear": false, "editar": false, "eliminar": false, "asignar_conductor": false}, "proveedores": {"leer": true, "crear": true, "editar": true, "eliminar": false}, "cotizaciones": {"leer": true, "crear": true, "editar": true, "eliminar": false, "convertir": true}, "devoluciones": {"leer": true, "crear": true, "aprobar": false, "rechazar": false, "procesar_reembolso": false}, "mensajes_web": {"leer": true, "gestionar": true, "responder": true}, "configuracion": {"leer": true, "crear": false, "editar": false, "eliminar": false}, "notificaciones": {"leer": true, "gestionar": true}}
\.


--
-- TOC entry 5746 (class 0 OID 16870)
-- Dependencies: 238
-- Data for Name: rrhh_asistencia; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_asistencia (id, created_at, estado, hora_entrada, hora_salida, horas_trabajadas, turno_caja_id, turno_trabajo_id, user_id, dispositivo_info, fecha_hora, tipo_marcacion, fecha) FROM stdin;
a6fa8d62-33a5-4b22-91bc-076561fe4e57	\N	PRESENTE	\N	\N	\N	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Escaneo QR Móvil	2026-08-09 23:59:43.204665	ENTRADA	\N
daf5af16-b92c-4cdb-97a3-7016c40becd1	\N	PRESENTE	\N	\N	\N	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Escaneo QR Móvil	2026-08-10 00:00:03.458507	ENTRADA	\N
e9c6f03c-9ef6-4a71-b638-ff7a74dfd291	2026-08-10 00:20:02.812644	PRESENTE	\N	00:20:03	\N	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Escaneo QR Móvil	2026-08-10 00:20:02.802795	SALIDA	2026-08-10
64b729dc-c54b-4c33-89b8-37260ef9ed6b	2026-08-10 01:35:22.254834	PRESENTE	01:34:00	\N	\N	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Registro Manual por Admin	2026-08-10 01:34:00	ENTRADA	2026-08-10
a5162ce0-a08a-4ea3-903a-2bc92522e5c6	2026-08-10 01:43:19.424291	PRESENTE	10:43:00	\N	\N	\N	\N	596db326-dc36-4f96-bdab-460a780546fa	Registro Manual por Admin	2026-08-09 10:43:00	ENTRADA	2026-08-10
ff654188-c6d5-43e7-8bfd-314c0fe28b9f	2026-08-12 14:47:20.918236	TARDANZA	19:46:00	\N	\N	\N	\N	596db326-dc36-4f96-bdab-460a780546fa	Registro Manual por Admin	2026-08-11 19:46:00	ENTRADA	2026-08-12
b2b4c40d-10b3-4f0a-80e6-498a9657478f	2026-08-12 14:47:40.422365	PRESENTE	19:46:00	19:47:00	0.02	\N	\N	596db326-dc36-4f96-bdab-460a780546fa	Registro Manual por Admin	2026-08-11 19:47:00	SALIDA	2026-08-12
6ec00fc6-c981-44e0-a554-a8f15b2a1ea3	2026-08-14 01:22:28.194707	PRESENTE	01:22:28	\N	\N	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Escaneo QR Móvil	2026-08-14 01:22:28.187701	ENTRADA	2026-08-14
d70d3161-2c03-4ba7-889f-09f729f11e21	2026-08-14 01:22:43.26531	PRESENTE	01:22:28	01:22:43	0.00	\N	\N	5898d74b-4f98-489f-a4b4-59d70eff3145	Escaneo QR Móvil	2026-08-14 01:22:43.259407	SALIDA	2026-08-14
\.


--
-- TOC entry 5757 (class 0 OID 18029)
-- Dependencies: 249
-- Data for Name: rrhh_asistencias; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_asistencias (id, dispositivo_info, estado, fecha_hora, tipo_marcacion, turno_caja_id, user_id) FROM stdin;
\.


--
-- TOC entry 5782 (class 0 OID 51469)
-- Dependencies: 274
-- Data for Name: rrhh_comisiones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_comisiones (id, cantidad_ventas, created_at, estado, fecha_aprobacion, monto_comision, periodo, porcentaje_comision, total_ventas_netas, updated_at, aprobado_por, sede_id, user_id) FROM stdin;
\.


--
-- TOC entry 5783 (class 0 OID 51475)
-- Dependencies: 275
-- Data for Name: rrhh_historial_salarial; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_historial_salarial (id, comision_anterior, comision_nuevo, created_at, dia_cobro_anterior, dia_cobro_nuevo, motivo, sueldo_anterior, sueldo_nuevo, tipo_contrato_anterior, tipo_contrato_nuevo, vigencia_desde, legajo_id, registrado_por) FROM stdin;
f81a62ca-26a1-4481-93b1-befdddee526e	\N	10.00	2026-11-12 15:40:27.97965	\N	15	Sueldo inicial registrado en el legajo	\N	1500.00	\N	PLANILLA	2025-05-13	2825a566-fa6e-47fb-9b99-bf4475be43e5	633d5b17-75d0-4e6e-acb0-2cfddef072f3
\.


--
-- TOC entry 5747 (class 0 OID 16876)
-- Dependencies: 239
-- Data for Name: rrhh_legajo_digital; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_legajo_digital (id, activo, created_at, documentos_json, fecha_ingreso, porcentaje_comision, sueldo_base, tipo_contrato, user_id, dia_cobro, dias_laborables, politica_division, sistema_pension, tasa_pension, tratamiento_ausencias) FROM stdin;
2825a566-fa6e-47fb-9b99-bf4475be43e5	t	2026-11-12 15:40:27.969624	\N	2025-05-13	10.00	1500.00	PLANILLA	596db326-dc36-4f96-bdab-460a780546fa	15	["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO"]	DIAS_LABORABLES	ONP	10.00	\N
\.


--
-- TOC entry 5784 (class 0 OID 51483)
-- Dependencies: 276
-- Data for Name: rrhh_legajo_documentos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_legajo_documentos (id, content_type, created_at, descripcion, nombre_original, ruta_archivo, tamano_bytes, tipo, legajo_id, subido_por) FROM stdin;
\.


--
-- TOC entry 5748 (class 0 OID 16883)
-- Dependencies: 240
-- Data for Name: rrhh_nominas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_nominas (id, created_at, descuentos, estado, fecha_aprobacion, periodo, sueldo_base_calculado, total_comisiones, total_neto, aprobado_por, user_id, descuento_pension, dias_computados, divisor_remuneracion, fecha_pago, metodo_pago, observaciones, otros_descuentos, politica_division, porcentaje_comision, referencia_pago, sistema_pension, tasa_pension, tipo_contrato, ventas_base_comision, comision_id, generado_por, pagado_por, sede_id) FROM stdin;
\.


--
-- TOC entry 5785 (class 0 OID 51496)
-- Dependencies: 277
-- Data for Name: rrhh_regimen_remuneracion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_regimen_remuneracion (id, base_reparto, comision_habilitada, created_at, porcentaje_reparto, reparto_habilitado, sueldo_habilitado, tope_reparto_mensual, updated_at, user_id) FROM stdin;
\.


--
-- TOC entry 5749 (class 0 OID 16889)
-- Dependencies: 241
-- Data for Name: rrhh_turnos_trabajo; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rrhh_turnos_trabajo (id, activo, created_at, dias_semana, hora_fin, hora_inicio, nombre_turno, sede_id, user_id, tolerancia_minutos) FROM stdin;
\.


--
-- TOC entry 5750 (class 0 OID 16896)
-- Dependencies: 242
-- Data for Name: sedes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sedes (id, activa, celular_sede, ciudad, created_at, direccion, moneda, nombre, pais, dias_laborables, imagen, latitud, longitud, politica_division, tratamiento_ausencias) FROM stdin;
2c0d98ec-1680-4662-a9af-e66d23e44345	t	+51 987654321	Lima	\N	Av. Industrial 456, Ate	PEN	Sede Central Policalum	Perú	\N	\N	\N	\N	\N	\N
\.


--
-- TOC entry 5786 (class 0 OID 51504)
-- Dependencies: 278
-- Data for Name: series_comprobante; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.series_comprobante (id, activa, created_at, serie, tipo_comprobante, ultimo_correlativo, updated_at, actualizado_por, sede_id) FROM stdin;
90f268b1-574f-4c25-a76f-d3d83e1f99b5	t	2026-11-12 12:43:36.787603	F001	FACTURA	0	2026-11-12 12:43:36.787603	\N	2c0d98ec-1680-4662-a9af-e66d23e44345
b33a1172-3b5f-4a6e-98c5-7f06d046d637	t	2026-11-12 12:43:36.779601	B001	BOLETA	12	2026-11-12 15:35:31.696751	\N	2c0d98ec-1680-4662-a9af-e66d23e44345
8e86d43e-19d2-4176-8c08-f8691ce21411	t	2026-11-12 12:43:36.791117	T001	TICKET	12	2026-11-12 15:35:31.69875	\N	2c0d98ec-1680-4662-a9af-e66d23e44345
\.


--
-- TOC entry 5787 (class 0 OID 51510)
-- Dependencies: 279
-- Data for Name: servicio_colaboradores; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.servicio_colaboradores (id, costo, estado_liquidacion, nombre_externo, participacion, tipo_colaborador, servicio_id, user_id) FROM stdin;
a2f2cbec-e586-4427-b3f5-9de1e6111d04	\N	NO_APLICA	\N	INSTALO	REGISTRADO	6073d0fc-2b57-43d6-bbc8-f10314738842	5898d74b-4f98-489f-a4b4-59d70eff3145
e1bddbc1-2433-4a85-a0b5-169f2397cb5d	\N	NO_APLICA	\N	AYUDO	REGISTRADO	6073d0fc-2b57-43d6-bbc8-f10314738842	778cb72c-cac2-4820-8fbe-84d4fe1c4fc8
11904842-e6a2-42ac-8698-f02cebee607c	0.00	PAGADO	gogogo	AYUDO	EXTERNO	0b968d44-918c-4ee6-a5ad-6648c6e0b73b	\N
\.


--
-- TOC entry 5751 (class 0 OID 16903)
-- Dependencies: 243
-- Data for Name: servicios; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.servicios (id, activo, created_at, descripcion, nombre, precio) FROM stdin;
6073d0fc-2b57-43d6-bbc8-f10314738842	t	2026-11-12 12:43:36.727201	Corte de planchas de policarbonato y perfiles a medida.	Servicio de corte	25.00
0b968d44-918c-4ee6-a5ad-6648c6e0b73b	t	2026-11-12 15:41:23.07186	gogogo	gogogo	6.00
\.


--
-- TOC entry 5752 (class 0 OID 16910)
-- Dependencies: 244
-- Data for Name: stock; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.stock (id, cantidad, stock_minimo, updated_at, almacen_id, producto_id, punto_reposicion, stock_maximo, control_piezas) FROM stdin;
78304c80-cc98-469f-91f5-e6c3f62f93f4	24.0000	0.0000	2026-11-12 12:43:36.565454	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	77035af2-541d-4b99-b80c-e2c54c0f6b0a	\N	\N	\N
ced97fe7-e9bc-45c0-9120-9fe748f7dfd1	18.0000	0.0000	2026-11-12 12:43:36.580987	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	645ff1cd-cdbe-419c-8198-c9795ee86d0c	\N	\N	\N
0d6b3f7a-fe55-4763-8fe0-a20a2a04f915	12.0000	0.0000	2026-11-12 12:43:36.590185	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	336f43fb-1b4e-410f-9f73-a7a91bc69069	\N	\N	\N
c459123a-546e-418b-9556-0ba210de994d	8.0000	0.0000	2026-11-12 12:43:36.612208	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	fde5faaa-fb0a-4e1e-8581-c73abcd55bf7	\N	\N	\N
52ea2361-a6d5-41e8-9e5c-567390d9fd1a	6.0000	0.0000	2026-11-12 12:43:36.633499	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	e00b3023-37cf-4852-b51a-6a132a244201	\N	\N	\N
0e5e9f4d-3e12-4ff1-9320-e4708c601fe5	20.0000	0.0000	2026-11-12 12:43:36.666047	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	538f0611-1565-41e8-8a5f-567f19beff5f	\N	\N	\N
c02fb544-7dc4-4c33-a534-6cc627a34283	100.0000	0.0000	2026-11-12 12:43:36.672561	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	5eda86f4-68a0-4d94-815d-1c904d218a06	\N	\N	\N
12b811c6-3440-4b76-ac0b-6bc433567873	500.0000	0.0000	2026-11-12 12:43:36.687073	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	8832148f-d6b8-4807-b813-852409ad1d19	\N	\N	\N
aea02550-7853-402b-b322-e4803564fd8a	50.0000	0.0000	2026-11-12 12:43:36.707675	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4a189978-7643-4e29-8284-7f4d4991ac4d	\N	\N	\N
1ff96c55-e1c3-4e24-9b5c-f082af496418	40.0000	0.0000	2026-11-12 12:43:36.713185	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	d20e9b11-6b13-4364-98c5-72935374b1ea	\N	\N	\N
8b1354fd-1458-47e8-9ba5-66fb0112a71a	35.0000	0.0000	2026-11-12 15:28:40.328809	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	47efdd42-cb59-4eab-8303-3681610da183	\N	\N	\N
242cf8e5-9420-49b6-a50f-7a245d7e849a	25.0000	0.0000	2026-11-12 15:30:44.233068	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	b5d60258-43f7-4adc-a9c1-2babb4994275	\N	\N	\N
b06e5296-94e2-4a2a-be50-cd5032c17af2	498.0000	0.0000	2026-11-12 15:30:44.24146	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4f66e612-c058-4fa7-b00d-27e4fa42b086	\N	\N	\N
217c1560-1e7d-4e5c-8268-87085c8037c5	7.5000	0.0000	2026-11-12 15:32:02.346754	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	f340bded-bb28-4316-a387-7f362d63ac79	\N	\N	\N
bf7caab6-1d67-431f-9bd8-f41024599c09	9.2500	0.0000	2026-11-12 15:34:42.2699	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	9ebc9cb9-d3a7-48b5-aad1-93354c628ce8	\N	\N	\N
a83494be-0ce7-40f7-a556-0ca16e3a897a	37.0000	0.0000	2026-11-12 15:35:31.69875	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	4225a1ba-04de-4ba9-a284-b7d9e0808caa	\N	\N	\N
2134d95e-51e4-4101-90f5-a363639fc1bb	34.0000	0.0000	2026-11-12 15:35:31.704949	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	26904a15-ebf7-4e59-a10a-200127d66494	\N	\N	\N
4bb3720e-2e69-4171-a631-1798a6250945	19.0000	0.0000	2026-11-12 15:39:10.551059	c24ffd9b-71dd-4b88-9a0e-dfc732159b0b	20e751d6-fcd1-4ec8-9128-f225f486dfcb	\N	\N	\N
\.


--
-- TOC entry 5788 (class 0 OID 51515)
-- Dependencies: 280
-- Data for Name: stock_ajustes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.stock_ajustes (id, cantidad, codigo, costo_unitario, created_at, justificacion, motivo, stock_anterior, stock_resultante, tipo_movimiento, valor, almacen_id, kardex_movimiento_id, producto_id, user_id) FROM stdin;
\.


--
-- TOC entry 5789 (class 0 OID 51523)
-- Dependencies: 281
-- Data for Name: stock_transferencias; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.stock_transferencias (id, cantidad, codigo, created_at, entre_sedes, motivo, referencia_documento, almacen_destino_id, almacen_origen_id, movimiento_entrada_id, movimiento_salida_id, producto_id, user_id) FROM stdin;
\.


--
-- TOC entry 5790 (class 0 OID 51528)
-- Dependencies: 282
-- Data for Name: suscripciones_push; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.suscripciones_push (id, auth, created_at, dispositivo, endpoint, p256dh, usuario_id) FROM stdin;
bf817ec1-110d-495d-b704-ab45c0625e60	Vs6JpDpwZoQz_UwDApSN5Q	2026-12-03 10:03:09.612055	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)	https://fcm.googleapis.com/fcm/send/ejwG4_n9jSA:APA91bGFzQMONuULaKKfH4anCioNkbqd6pXi4yYmbLtIVoCK-zd3djvEXlncH7fcWvEoBXgwD0pCyFGjRuUqQy7w5gsSyBf_rd9Rk8bpRuth6iKQU90kegjOl8kYNx02TkB7dCuT2vxF	BK_ynoslbSZd6mRppYArpHvljNSNbQfCHU1LIUF1WBKbPwplhHgGti_M0M9xoVQv6mOPzwBV-151-pZe_fY-dQE	5898d74b-4f98-489f-a4b4-59d70eff3145
c4269791-95ba-47ba-963a-3d967b15a8e5	jKedY_JDPoaagPVL4MXmyA	2026-12-03 10:29:38.133282	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)	https://jmt17.google.com/fcm/send/eq8FWatklr4:APA91bEwReNFBEzXTyHr-3wlLZ6t4GgtM0zsC5NpEWkprs0Zk9tPvk72NPvQ0lY2BIcbknJfqxlI-vbzUHgt4xtnoVsgktdGFagChcvCqQgWSMqQd1puYKa5731d_0ARsnKHszBgu_Jk	BL_TOG4btoBkFSRWtoDdtmWCqXpgD1gUJNM5H1AkLBDmsbSDVs6dnCzujWpheIN5c-lwLiD4PHnL-QL9bNKapV8	5898d74b-4f98-489f-a4b4-59d70eff3145
c6e5a8e9-2dbb-4f40-917e-674ea9ac4bdc	21n05T3P_be5LjXBOYr1Zw	2026-12-03 10:44:31.492501	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)	https://fcm.googleapis.com/fcm/send/elDcSubu2bs:APA91bFnsMt_5drClmuuGlSB4F-N1u3orPP-f-bv4V6eDufXKnZ6JqPwx_hL2eR7Xk8Vi4Z65AFWkQsc6-Gpid6E6UREEg33ndjvqXV9ais5ErrpofH8aHoJNrCUGv_WRXhjOYXHKviQ	BI4Bv4OOMuMWLKcDsDWzxOeOzMh0l7Omibk5mCqlqPbjVjeEh0zFFDfLpAzHRFT7H4U_rMHZT4wHIvMNdMkZFdU	5898d74b-4f98-489f-a4b4-59d70eff3145
0de4ce60-6869-427e-9c7c-007e32095d5e	DmrkQsghju0Xx8WFfQBT1w	2026-12-08 13:56:38.506844	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)	https://fcm.googleapis.com/fcm/send/eASZwCDJwc4:APA91bE3KM4oykKCUCIlrMadUSUn-ZXl6ugGMrADi8tMAP0N4sfZjrVcyPJREg00DLkVfJJAI6S9ad8znqe4tPLdKZiLg79FEpsulTgRxxeL3jVL6CaZTA3n3xFbg7hnoI_tZj52AgfY	BBTHobDHX60_FeZukeQqJvuaWqY9fO4YckbJXeYae4AgKFSB6muZ8WRtZKQEprIqDaIWGq0JDi9BdeBKcxp6mA8	5898d74b-4f98-489f-a4b4-59d70eff3145
50911196-928f-4a65-9ac0-9db1b2c8742a	eIEetYhcaeE4D9nDDKak9A	2026-12-08 16:13:00.348894	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)	https://jmt17.google.com/fcm/send/cD_x0_5mcm0:APA91bEuUYpwqCh_rzxYbm_IUxq48aJ82WW8jguUortvJGVfhxg2BcU-n9uggmaf0BSyqYsrlKChVVL9PNfSzOQdwUwwc851hL0RZ1bgWwe9QtX5qOdG0fj6waIfYBpI9o7XlfjOXLLW	BPoBX_3C6YEArDFOOH9FvPJ-RHfdsO58Qamj4f5VqUPa8boQ0KPOa_BxCqVqsfPf97QX_FfvVXjc68y8DR1Bp0U	5898d74b-4f98-489f-a4b4-59d70eff3145
\.


--
-- TOC entry 5791 (class 0 OID 51535)
-- Dependencies: 283
-- Data for Name: tarifa_movilidad; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tarifa_movilidad (id, activo, distrito, precio_base, precio_unidad_extra, unidades_incluidas) FROM stdin;
6e3e04e9-d407-4cc2-b01a-727b7a13925a	t	Trujillo	20.00	1.00	20
52dd23fa-5674-4682-8a10-22d7459e5b3c	t	Víctor Larco Herrera	25.00	1.20	15
aabf2151-5610-4172-a50f-06c9459c4d83	t	La Esperanza	25.00	1.20	15
4b673dc7-be9b-4f1b-a701-f6512824e6a4	t	El Porvenir	25.00	1.20	15
6be75447-afd1-47b1-9a52-ba061e3366cf	t	Florencia de Mora	22.00	1.20	15
23b87590-2daf-4a95-b3d2-bb7b8da0ca4d	t	Huanchaco	40.00	2.00	10
36cf65cd-0d28-4f4b-a6cd-9de3f7d790df	t	Moche	35.00	1.80	10
592bafa3-7520-4f66-ab03-420a24e5f747	t	Laredo	35.00	1.80	10
8d0b4694-035b-4d80-919c-f3b987e96de8	t	Salaverry	45.00	2.20	10
19bb6646-e4bb-400d-9f71-08a6de93b546	t	Poroto	55.00	2.50	8
954f4fbc-5760-41d7-9dc2-39b736964896	t	Simbal	60.00	2.80	8
\.


--
-- TOC entry 5753 (class 0 OID 16915)
-- Dependencies: 245
-- Data for Name: turnos_caja; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.turnos_caja (id, estado, fecha_apertura, fecha_cierre, monto_final_declarado, monto_inicial, observaciones, sede_id, user_id, total_reembolsos, total_retiros_socios) FROM stdin;
ae577300-8ee2-4a04-bab2-d2e9d9b2df8f	CERRADO	2026-11-12 13:32:55.148618	2026-11-12 13:33:14.324279	0.00	0.00	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
4969ad24-ac95-477f-8fdb-619d6f0ab0af	CERRADO	2026-11-12 13:35:12.019501	2026-11-12 14:01:30.470788	0.00	100.00	gaa\n[CIERRE] observacion	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
8dfb3da7-b6f8-462c-95f8-2288b0d994af	CERRADO	2026-11-12 14:02:05.702724	2026-11-12 14:02:26.474418	2000.00	2000.00	dia de gaaa\n[CIERRE] observacion	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
be8b8213-3df2-4855-a9af-fa7aae358204	CERRADO	2026-11-12 14:03:35.41695	2026-11-12 14:03:42.411269	2300.00	2000.00	dia de gaaa\n[CIERRE] observacion	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
6dceb522-0876-4da0-957f-fa869eb61e72	ABIERTO	2026-11-12 14:51:45.200494	\N	\N	500.00	[REEMBOLSO] -S/ 10.00 | DEV-2026-000001 | 12/11/2026 15:30	2c0d98ec-1680-4662-a9af-e66d23e44345	633d5b17-75d0-4e6e-acb0-2cfddef072f3	10.00	0.00
e7f5f4ff-5241-4e8a-bb99-fcbb7e1dad89	CERRADO	2026-11-12 14:06:27.919901	2026-12-03 10:46:10.359051	0.00	0.00	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
ef7f296f-4965-4bcd-a367-d90bd0d0326b	ABIERTO	2026-12-03 10:46:14.208811	\N	\N	2000.00	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	5898d74b-4f98-489f-a4b4-59d70eff3145	0.00	0.00
\.


--
-- TOC entry 5754 (class 0 OID 16923)
-- Dependencies: 246
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, activo, apellido, celular, created_at, email, nombre, nombre_usuario, password_hash, ultimo_login, role_id, sede_id, totp_enabled, totp_secret, biografia, documento, foto, sesion_version, ultimo_ip) FROM stdin;
596db326-dc36-4f96-bdab-460a780546fa	t	Nan	987654321	2026-07-28 16:13:33.942803	coco.nan@policalum.com	Coco	admin_policalum	Password123!	\N	3ab224ec-df49-4cf0-b450-49cf2683ebca	2c0d98ec-1680-4662-a9af-e66d23e44345	\N	\N	\N	\N	\N	\N	\N
778cb72c-cac2-4820-8fbe-84d4fe1c4fc8	t	Prueba	945361152	2026-07-29 15:24:52.159491	admin@policalum.com	Admin	admin1	$2a$10$P6yt6wYzY7A38fNdKODc6uuuaFDDaeAVWUUWoHvpscPlfZ.yVmfG.	\N	3ab224ec-df49-4cf0-b450-49cf2683ebca	2c0d98ec-1680-4662-a9af-e66d23e44345	t	EsZlscWiktjtFKRL7cMKuefv_9ym8eWCrjh1BJL-NsY	\N	\N	\N	\N	\N
633d5b17-75d0-4e6e-acb0-2cfddef072f3	t	Sistema	+51 987654321	2026-08-07 14:45:40.278086	aadmin@policalum.com	Admin	admin	$2a$10$jTuoJ5iQ6TpGpK20JSLiXuVQgiwpUBIf04hABHXpUcb0PVJBC5Dny	2026-11-12 14:48:27.483408	3ab224ec-df49-4cf0-b450-49cf2683ebca	2c0d98ec-1680-4662-a9af-e66d23e44345	t	97FAqG5Oki67miJR00C0pQTH9P49Uu4aKCof4nX-WvA	\N	\N	\N	\N	192.168.18.9
5898d74b-4f98-489f-a4b4-59d70eff3145	t	Demo	+51 987654322	2026-08-07 14:42:34.965498	empleado@policalum.com	Empleado	empleado	$2a$10$MywexBO6MdMG64AThzeIeeMtLabDRxLx9gtDrTQRDAt4QRuV7snwS	2026-12-14 16:37:14.499678	1731e071-dc4b-4e5a-8557-d08984672c10	2c0d98ec-1680-4662-a9af-e66d23e44345	t	EsZlscWiktjtFKRL7cMKuefv_9ym8eWCrjh1BJL-NsY	\N	\N	\N	\N	0:0:0:0:0:0:0:1
\.


--
-- TOC entry 5792 (class 0 OID 51540)
-- Dependencies: 284
-- Data for Name: vapid_claves; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.vapid_claves (id, privada, publica) FROM stdin;
1	AKaR8_Qq6DtcEbWOehkAPjfCmXYvh6jlySffzZsXesni	BP-3rn50XgZG8fXDe2iOikARtzMgk7VLdpR9yVrjkhygt1zVJ2FXyBI7Pm464AWVifWUReMvN_oFxq1sKD1h-Qo
\.


--
-- TOC entry 5755 (class 0 OID 16930)
-- Dependencies: 247
-- Data for Name: ventas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ventas (id, canal_venta, cotizacion_id, created_at, estado, estado_sunat, hash_cpe, mensaje_sunat, preforma_id, referencia_pedido_online, serie_correlativo, subtotal_neto, tipo_comprobante, total, total_igv, cliente_id, sede_id, turno_caja_id, user_id, ticket_registro) FROM stdin;
d5ca9411-2f8a-4264-bd2f-aac271474ade	LOCAL	\N	2026-11-12 13:47:57.945986	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000001	30.51	BOLETA	36.00	5.49	bb30be48-accc-491c-b344-eb463e77f915	2c0d98ec-1680-4662-a9af-e66d23e44345	4969ad24-ac95-477f-8fdb-619d6f0ab0af	5898d74b-4f98-489f-a4b4-59d70eff3145	T001-00000001
9698587e-e648-40e9-b234-6dde4215323a	LOCAL	\N	2026-11-12 13:49:48.839812	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000002	11.02	BOLETA	13.00	1.98	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	4969ad24-ac95-477f-8fdb-619d6f0ab0af	5898d74b-4f98-489f-a4b4-59d70eff3145	T001-00000002
a1a274bb-9e6b-4132-9647-8745915d5025	LOCAL	\N	2026-11-12 13:57:54.406473	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	12ff9bc4-bfa9-46b0-997f-dad5a8384f77	\N	B001-00000003	23.22	BOLETA	27.40	4.18	bb30be48-accc-491c-b344-eb463e77f915	2c0d98ec-1680-4662-a9af-e66d23e44345	4969ad24-ac95-477f-8fdb-619d6f0ab0af	5898d74b-4f98-489f-a4b4-59d70eff3145	T001-00000003
8e50fe27-120c-462a-9fe2-06fd42f51b37	LOCAL	e63373a2-7c4c-4a13-87d4-5d15507cf919	2026-11-12 14:09:47.657887	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000004	25.42	BOLETA	30.00	4.58	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	e7f5f4ff-5241-4e8a-bb99-fcbb7e1dad89	5898d74b-4f98-489f-a4b4-59d70eff3145	T001-00000004
a77b2e84-6897-4b19-8d31-06eabdc498f9	LOCAL	\N	2026-11-12 14:12:37.062973	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000005	11.86	BOLETA	14.00	2.14	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	e7f5f4ff-5241-4e8a-bb99-fcbb7e1dad89	5898d74b-4f98-489f-a4b4-59d70eff3145	T001-00000005
ebc99bea-eb30-4be1-8358-90d899d9502a	LOCAL	\N	2026-11-12 14:51:52.393264	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000006	36.44	BOLETA	43.00	6.56	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000006
9866e0d7-bbfb-43f4-9b08-ae5a21bd7d9e	LOCAL	\N	2026-11-12 15:28:14.074357	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000007	22.88	BOLETA	27.00	4.12	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000007
e03b7ef5-3cd9-4f4a-9cea-86213912f223	LOCAL	\N	2026-11-12 15:28:40.316236	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	545e961e-f272-4646-946e-767f2f00c6ba	\N	B001-00000008	50.85	BOLETA	60.00	9.15	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000008
2ba6491a-af25-4b63-ac82-1839d804e610	LOCAL	\N	2026-11-12 15:30:10.743318	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	45e4bd7f-2f04-41a4-83d2-d567168dfb48	\N	B001-00000009	11.36	BOLETA	13.40	2.04	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000009
de33232a-ff35-44b6-8fc9-a0add2576f7c	LOCAL	\N	2026-11-12 15:32:02.34324	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000010	57.20	BOLETA	67.50	10.30	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000010
07ffe1a9-5679-4606-93bc-af92e19b51dc	ONLINE	383832f5-b9af-4882-8f61-f8b7652f08e6	2026-11-12 15:34:42.263888	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000011	113.77	BOLETA	134.25	20.48	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000011
422fb183-8383-4d4e-8b38-1f241d5421c1	LOCAL	60e91e02-8b56-4118-88c3-b51e3ff511e3	2026-11-12 15:35:31.697748	COMPLETADA	PENDIENTE	\N	Venta, serie local del comprobante y ticket interno guardados en el ERP. La emisión electrónica a SUNAT está pendiente hasta configurar un proveedor.	\N	\N	B001-00000012	25.42	BOLETA	30.00	4.58	\N	2c0d98ec-1680-4662-a9af-e66d23e44345	6dceb522-0876-4da0-957f-fa869eb61e72	633d5b17-75d0-4e6e-acb0-2cfddef072f3	T001-00000012
\.


--
-- TOC entry 5103 (class 2606 OID 16706)
-- Name: almacenes almacenes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.almacenes
    ADD CONSTRAINT almacenes_pkey PRIMARY KEY (id);


--
-- TOC entry 5109 (class 2606 OID 16714)
-- Name: audit_log audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);


--
-- TOC entry 5111 (class 2606 OID 16719)
-- Name: catalogo_fracciones catalogo_fracciones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.catalogo_fracciones
    ADD CONSTRAINT catalogo_fracciones_pkey PRIMARY KEY (id);


--
-- TOC entry 5116 (class 2606 OID 16724)
-- Name: categorias categorias_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_pkey PRIMARY KEY (id);


--
-- TOC entry 5310 (class 2606 OID 51314)
-- Name: chat_lineas chat_lineas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_lineas
    ADD CONSTRAINT chat_lineas_pkey PRIMARY KEY (id);


--
-- TOC entry 5122 (class 2606 OID 16731)
-- Name: clientes clientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_pkey PRIMARY KEY (id);


--
-- TOC entry 5312 (class 2606 OID 51322)
-- Name: cms_ajustes cms_ajustes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cms_ajustes
    ADD CONSTRAINT cms_ajustes_pkey PRIMARY KEY (id);


--
-- TOC entry 5314 (class 2606 OID 51329)
-- Name: compra_adjuntos compra_adjuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compra_adjuntos
    ADD CONSTRAINT compra_adjuntos_pkey PRIMARY KEY (id);


--
-- TOC entry 5126 (class 2606 OID 16740)
-- Name: compras compras_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT compras_pkey PRIMARY KEY (id);


--
-- TOC entry 5316 (class 2606 OID 51337)
-- Name: concepto_cotizacion concepto_cotizacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concepto_cotizacion
    ADD CONSTRAINT concepto_cotizacion_pkey PRIMARY KEY (id);


--
-- TOC entry 5318 (class 2606 OID 51344)
-- Name: configuracion_empresa configuracion_empresa_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_empresa
    ADD CONSTRAINT configuracion_empresa_pkey PRIMARY KEY (id);


--
-- TOC entry 5320 (class 2606 OID 51349)
-- Name: configuracion_finanzas configuracion_finanzas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_finanzas
    ADD CONSTRAINT configuracion_finanzas_pkey PRIMARY KEY (id);


--
-- TOC entry 5322 (class 2606 OID 51354)
-- Name: configuracion_inventario configuracion_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_inventario
    ADD CONSTRAINT configuracion_inventario_pkey PRIMARY KEY (id);


--
-- TOC entry 5324 (class 2606 OID 51359)
-- Name: configuracion_reportes configuracion_reportes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_reportes
    ADD CONSTRAINT configuracion_reportes_pkey PRIMARY KEY (id);


--
-- TOC entry 5326 (class 2606 OID 51368)
-- Name: configuracion_rrhh configuracion_rrhh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_rrhh
    ADD CONSTRAINT configuracion_rrhh_pkey PRIMARY KEY (id);


--
-- TOC entry 5328 (class 2606 OID 51373)
-- Name: configuracion_ventas configuracion_ventas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_ventas
    ADD CONSTRAINT configuracion_ventas_pkey PRIMARY KEY (id);


--
-- TOC entry 5330 (class 2606 OID 51380)
-- Name: conversaciones_web conversaciones_web_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversaciones_web
    ADD CONSTRAINT conversaciones_web_pkey PRIMARY KEY (id);


--
-- TOC entry 5334 (class 2606 OID 51385)
-- Name: correlativos correlativos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.correlativos
    ADD CONSTRAINT correlativos_pkey PRIMARY KEY (clave);


--
-- TOC entry 5137 (class 2606 OID 16748)
-- Name: cotizaciones cotizaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT cotizaciones_pkey PRIMARY KEY (id);


--
-- TOC entry 5143 (class 2606 OID 16753)
-- Name: detalle_compra detalle_compra_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_compra
    ADD CONSTRAINT detalle_compra_pkey PRIMARY KEY (id);


--
-- TOC entry 5148 (class 2606 OID 16758)
-- Name: detalle_cotizacion detalle_cotizacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_cotizacion
    ADD CONSTRAINT detalle_cotizacion_pkey PRIMARY KEY (id);


--
-- TOC entry 5154 (class 2606 OID 16766)
-- Name: detalle_devolucion detalle_devolucion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT detalle_devolucion_pkey PRIMARY KEY (id);


--
-- TOC entry 5160 (class 2606 OID 16773)
-- Name: detalle_preforma detalle_preforma_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_preforma
    ADD CONSTRAINT detalle_preforma_pkey PRIMARY KEY (id);


--
-- TOC entry 5166 (class 2606 OID 16778)
-- Name: detalle_venta detalle_venta_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_venta
    ADD CONSTRAINT detalle_venta_pkey PRIMARY KEY (id);


--
-- TOC entry 5172 (class 2606 OID 16786)
-- Name: devoluciones devoluciones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT devoluciones_pkey PRIMARY KEY (id);


--
-- TOC entry 5336 (class 2606 OID 51392)
-- Name: finanzas_cuenta_metodos finanzas_cuenta_metodos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuenta_metodos
    ADD CONSTRAINT finanzas_cuenta_metodos_pkey PRIMARY KEY (cuenta_id, metodo_pago);


--
-- TOC entry 5338 (class 2606 OID 51398)
-- Name: finanzas_cuentas finanzas_cuentas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas
    ADD CONSTRAINT finanzas_cuentas_pkey PRIMARY KEY (id);


--
-- TOC entry 5181 (class 2606 OID 16795)
-- Name: finanzas_cuentas_por_pagar finanzas_cuentas_por_pagar_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas_por_pagar
    ADD CONSTRAINT finanzas_cuentas_por_pagar_pkey PRIMARY KEY (id);


--
-- TOC entry 5340 (class 2606 OID 51406)
-- Name: finanzas_pagos_cxp finanzas_pagos_cxp_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_pagos_cxp
    ADD CONSTRAINT finanzas_pagos_cxp_pkey PRIMARY KEY (id);


--
-- TOC entry 5186 (class 2606 OID 16803)
-- Name: finanzas_retiros_socio finanzas_retiros_socio_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_retiros_socio
    ADD CONSTRAINT finanzas_retiros_socio_pkey PRIMARY KEY (id);


--
-- TOC entry 5343 (class 2606 OID 51414)
-- Name: finanzas_saldos_cuenta finanzas_saldos_cuenta_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_saldos_cuenta
    ADD CONSTRAINT finanzas_saldos_cuenta_pkey PRIMARY KEY (id);


--
-- TOC entry 5346 (class 2606 OID 51420)
-- Name: gastos_empresariales gastos_empresariales_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gastos_empresariales
    ADD CONSTRAINT gastos_empresariales_pkey PRIMARY KEY (id);


--
-- TOC entry 5348 (class 2606 OID 51427)
-- Name: horario_operativo horario_operativo_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.horario_operativo
    ADD CONSTRAINT horario_operativo_pkey PRIMARY KEY (id);


--
-- TOC entry 5414 (class 2606 OID 76559)
-- Name: ia_documento ia_documento_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_pkey PRIMARY KEY (id);


--
-- TOC entry 5416 (class 2606 OID 76561)
-- Name: ia_documento ia_documento_titulo_version_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_titulo_version_key UNIQUE (titulo, version);


--
-- TOC entry 5419 (class 2606 OID 76584)
-- Name: ia_fragmento ia_fragmento_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_fragmento
    ADD CONSTRAINT ia_fragmento_pkey PRIMARY KEY (id);


--
-- TOC entry 5197 (class 2606 OID 16812)
-- Name: kardex_movimientos kardex_movimientos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kardex_movimientos
    ADD CONSTRAINT kardex_movimientos_pkey PRIMARY KEY (id);


--
-- TOC entry 5408 (class 2606 OID 76540)
-- Name: lecturas_aviso lecturas_aviso_aviso_id_usuario_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lecturas_aviso
    ADD CONSTRAINT lecturas_aviso_aviso_id_usuario_id_key UNIQUE (aviso_id, usuario_id);


--
-- TOC entry 5410 (class 2606 OID 76538)
-- Name: lecturas_aviso lecturas_aviso_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lecturas_aviso
    ADD CONSTRAINT lecturas_aviso_pkey PRIMARY KEY (id);


--
-- TOC entry 5350 (class 2606 OID 51435)
-- Name: mensajes_web mensajes_web_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mensajes_web
    ADD CONSTRAINT mensajes_web_pkey PRIMARY KEY (id);


--
-- TOC entry 5201 (class 2606 OID 16817)
-- Name: movilidades movilidades_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movilidades
    ADD CONSTRAINT movilidades_pkey PRIMARY KEY (id);


--
-- TOC entry 5352 (class 2606 OID 51442)
-- Name: movimientos_caja_chica movimientos_caja_chica_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movimientos_caja_chica
    ADD CONSTRAINT movimientos_caja_chica_pkey PRIMARY KEY (id);


--
-- TOC entry 5354 (class 2606 OID 51449)
-- Name: notificaciones notificaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notificaciones
    ADD CONSTRAINT notificaciones_pkey PRIMARY KEY (id);


--
-- TOC entry 5207 (class 2606 OID 16825)
-- Name: ordenes_despacho ordenes_despacho_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT ordenes_despacho_pkey PRIMARY KEY (id);


--
-- TOC entry 5213 (class 2606 OID 16831)
-- Name: pagos_venta pagos_venta_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pagos_venta
    ADD CONSTRAINT pagos_venta_pkey PRIMARY KEY (id);


--
-- TOC entry 5358 (class 2606 OID 51454)
-- Name: parametro_cotizacion parametro_cotizacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametro_cotizacion
    ADD CONSTRAINT parametro_cotizacion_pkey PRIMARY KEY (id);


--
-- TOC entry 5427 (class 2606 OID 76635)
-- Name: pieza_evento pieza_evento_pieza_id_operacion_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_evento
    ADD CONSTRAINT pieza_evento_pieza_id_operacion_key UNIQUE (pieza_id, operacion);


--
-- TOC entry 5429 (class 2606 OID 76633)
-- Name: pieza_evento pieza_evento_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_evento
    ADD CONSTRAINT pieza_evento_pkey PRIMARY KEY (id);


--
-- TOC entry 5422 (class 2606 OID 76603)
-- Name: pieza_formato pieza_formato_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_formato
    ADD CONSTRAINT pieza_formato_pkey PRIMARY KEY (stock_id);


--
-- TOC entry 5424 (class 2606 OID 76616)
-- Name: pieza pieza_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza
    ADD CONSTRAINT pieza_pkey PRIMARY KEY (id);


--
-- TOC entry 5220 (class 2606 OID 16839)
-- Name: preformas_venta preformas_venta_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT preformas_venta_pkey PRIMARY KEY (id);


--
-- TOC entry 5230 (class 2606 OID 16847)
-- Name: productos productos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.productos
    ADD CONSTRAINT productos_pkey PRIMARY KEY (id);


--
-- TOC entry 5234 (class 2606 OID 16852)
-- Name: proveedores proveedores_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proveedores
    ADD CONSTRAINT proveedores_pkey PRIMARY KEY (id);


--
-- TOC entry 5360 (class 2606 OID 51463)
-- Name: proyectos_portafolio proyectos_portafolio_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proyectos_portafolio
    ADD CONSTRAINT proyectos_portafolio_pkey PRIMARY KEY (id);


--
-- TOC entry 5242 (class 2606 OID 16861)
-- Name: reembolsos reembolsos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT reembolsos_pkey PRIMARY KEY (id);


--
-- TOC entry 5362 (class 2606 OID 51468)
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- TOC entry 5304 (class 2606 OID 17928)
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- TOC entry 5247 (class 2606 OID 16875)
-- Name: rrhh_asistencia rrhh_asistencia_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencia
    ADD CONSTRAINT rrhh_asistencia_pkey PRIMARY KEY (id);


--
-- TOC entry 5308 (class 2606 OID 18035)
-- Name: rrhh_asistencias rrhh_asistencias_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencias
    ADD CONSTRAINT rrhh_asistencias_pkey PRIMARY KEY (id);


--
-- TOC entry 5366 (class 2606 OID 51474)
-- Name: rrhh_comisiones rrhh_comisiones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_comisiones
    ADD CONSTRAINT rrhh_comisiones_pkey PRIMARY KEY (id);


--
-- TOC entry 5371 (class 2606 OID 51479)
-- Name: rrhh_historial_salarial rrhh_historial_salarial_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_historial_salarial
    ADD CONSTRAINT rrhh_historial_salarial_pkey PRIMARY KEY (id);


--
-- TOC entry 5252 (class 2606 OID 16882)
-- Name: rrhh_legajo_digital rrhh_legajo_digital_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_digital
    ADD CONSTRAINT rrhh_legajo_digital_pkey PRIMARY KEY (id);


--
-- TOC entry 5373 (class 2606 OID 51490)
-- Name: rrhh_legajo_documentos rrhh_legajo_documentos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_documentos
    ADD CONSTRAINT rrhh_legajo_documentos_pkey PRIMARY KEY (id);


--
-- TOC entry 5258 (class 2606 OID 16888)
-- Name: rrhh_nominas rrhh_nominas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT rrhh_nominas_pkey PRIMARY KEY (id);


--
-- TOC entry 5375 (class 2606 OID 51501)
-- Name: rrhh_regimen_remuneracion rrhh_regimen_remuneracion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_regimen_remuneracion
    ADD CONSTRAINT rrhh_regimen_remuneracion_pkey PRIMARY KEY (id);


--
-- TOC entry 5264 (class 2606 OID 16895)
-- Name: rrhh_turnos_trabajo rrhh_turnos_trabajo_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_turnos_trabajo
    ADD CONSTRAINT rrhh_turnos_trabajo_pkey PRIMARY KEY (id);


--
-- TOC entry 5266 (class 2606 OID 16902)
-- Name: sedes sedes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sedes
    ADD CONSTRAINT sedes_pkey PRIMARY KEY (id);


--
-- TOC entry 5379 (class 2606 OID 51509)
-- Name: series_comprobante series_comprobante_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.series_comprobante
    ADD CONSTRAINT series_comprobante_pkey PRIMARY KEY (id);


--
-- TOC entry 5385 (class 2606 OID 51514)
-- Name: servicio_colaboradores servicio_colaboradores_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicio_colaboradores
    ADD CONSTRAINT servicio_colaboradores_pkey PRIMARY KEY (id);


--
-- TOC entry 5268 (class 2606 OID 16909)
-- Name: servicios servicios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicios
    ADD CONSTRAINT servicios_pkey PRIMARY KEY (id);


--
-- TOC entry 5389 (class 2606 OID 51522)
-- Name: stock_ajustes stock_ajustes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT stock_ajustes_pkey PRIMARY KEY (id);


--
-- TOC entry 5272 (class 2606 OID 16914)
-- Name: stock stock_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT stock_pkey PRIMARY KEY (id);


--
-- TOC entry 5394 (class 2606 OID 51527)
-- Name: stock_transferencias stock_transferencias_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT stock_transferencias_pkey PRIMARY KEY (id);


--
-- TOC entry 5398 (class 2606 OID 51534)
-- Name: suscripciones_push suscripciones_push_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suscripciones_push
    ADD CONSTRAINT suscripciones_push_pkey PRIMARY KEY (id);


--
-- TOC entry 5402 (class 2606 OID 51539)
-- Name: tarifa_movilidad tarifa_movilidad_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tarifa_movilidad
    ADD CONSTRAINT tarifa_movilidad_pkey PRIMARY KEY (id);


--
-- TOC entry 5279 (class 2606 OID 16922)
-- Name: turnos_caja turnos_caja_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.turnos_caja
    ADD CONSTRAINT turnos_caja_pkey PRIMARY KEY (id);


--
-- TOC entry 5135 (class 2606 OID 51548)
-- Name: compras uk12kxm4lu03nirpkk4pvmxa4dc; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT uk12kxm4lu03nirpkk4pvmxa4dc UNIQUE (numero_orden_compra);


--
-- TOC entry 5298 (class 2606 OID 16966)
-- Name: ventas uk26srm3j8kw6de7upj4w1xcr2g; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT uk26srm3j8kw6de7upj4w1xcr2g UNIQUE (serie_correlativo);


--
-- TOC entry 5124 (class 2606 OID 16946)
-- Name: clientes uk2viccgf178bd74vfbq8ctsv8t; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT uk2viccgf178bd74vfbq8ctsv8t UNIQUE (numero_documento);


--
-- TOC entry 5249 (class 2606 OID 16954)
-- Name: rrhh_asistencia uk37vtnusx2nivd3b332amtapfp; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencia
    ADD CONSTRAINT uk37vtnusx2nivd3b332amtapfp UNIQUE (turno_caja_id);


--
-- TOC entry 5179 (class 2606 OID 51552)
-- Name: devoluciones uk3pfno3jbd7k2r3734e0l2v7en; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT uk3pfno3jbd7k2r3734e0l2v7en UNIQUE (codigo);


--
-- TOC entry 5222 (class 2606 OID 51562)
-- Name: preformas_venta uk40gvdogh5kgj5fnpnjxg8koyy; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT uk40gvdogh5kgj5fnpnjxg8koyy UNIQUE (codigo);


--
-- TOC entry 5203 (class 2606 OID 16948)
-- Name: movilidades uk4gmra7j89qcusgctqah9ibhl2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movilidades
    ADD CONSTRAINT uk4gmra7j89qcusgctqah9ibhl2 UNIQUE (placa);


--
-- TOC entry 5332 (class 2606 OID 51550)
-- Name: conversaciones_web uk5ejodvio0p9ngd7fu5wq68g5j; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversaciones_web
    ADD CONSTRAINT uk5ejodvio0p9ngd7fu5wq68g5j UNIQUE (clave);


--
-- TOC entry 5285 (class 2606 OID 16960)
-- Name: users uk6dotkott2kjsp8vw4d0m25fb7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT uk6dotkott2kjsp8vw4d0m25fb7 UNIQUE (email);


--
-- TOC entry 5120 (class 2606 OID 16944)
-- Name: categorias uk7a8rqmhb8umdlquyud4j0j2xt; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT uk7a8rqmhb8umdlquyud4j0j2xt UNIQUE (slug);


--
-- TOC entry 5209 (class 2606 OID 51560)
-- Name: ordenes_despacho uk8gauxiqnx7473e2n396s86pom; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT uk8gauxiqnx7473e2n396s86pom UNIQUE (codigo_seguimiento);


--
-- TOC entry 5368 (class 2606 OID 51568)
-- Name: rrhh_comisiones uk_comision_user_periodo; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_comisiones
    ADD CONSTRAINT uk_comision_user_periodo UNIQUE (user_id, periodo);


--
-- TOC entry 5236 (class 2606 OID 16950)
-- Name: proveedores uk_documento_proveedor; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proveedores
    ADD CONSTRAINT uk_documento_proveedor UNIQUE (tipo_documento, numero_documento);


--
-- TOC entry 5260 (class 2606 OID 51571)
-- Name: rrhh_nominas uk_nomina_user_periodo; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT uk_nomina_user_periodo UNIQUE (user_id, periodo);


--
-- TOC entry 5377 (class 2606 OID 51573)
-- Name: rrhh_regimen_remuneracion uk_regimen_user; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_regimen_remuneracion
    ADD CONSTRAINT uk_regimen_user UNIQUE (user_id);


--
-- TOC entry 5381 (class 2606 OID 51577)
-- Name: series_comprobante uk_serie_codigo; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.series_comprobante
    ADD CONSTRAINT uk_serie_codigo UNIQUE (serie);


--
-- TOC entry 5383 (class 2606 OID 51575)
-- Name: series_comprobante uk_serie_sede_tipo; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.series_comprobante
    ADD CONSTRAINT uk_serie_sede_tipo UNIQUE (sede_id, tipo_comprobante);


--
-- TOC entry 5254 (class 2606 OID 16956)
-- Name: rrhh_legajo_digital ukatdh47np7jkpingu6xfvrmqga; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_digital
    ADD CONSTRAINT ukatdh47np7jkpingu6xfvrmqga UNIQUE (user_id);


--
-- TOC entry 5107 (class 2606 OID 18179)
-- Name: almacenes ukcurar3r0q4l2do1fj7fbc53o5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.almacenes
    ADD CONSTRAINT ukcurar3r0q4l2do1fj7fbc53o5 UNIQUE (sede_id, nombre);


--
-- TOC entry 5274 (class 2606 OID 16958)
-- Name: stock ukdwt5fuiii4qxq2tmt93icwhci; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT ukdwt5fuiii4qxq2tmt93icwhci UNIQUE (producto_id, almacen_id);


--
-- TOC entry 5404 (class 2606 OID 51588)
-- Name: tarifa_movilidad uki8mwh9n2pku63cd5ob8gjjcfl; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tarifa_movilidad
    ADD CONSTRAINT uki8mwh9n2pku63cd5ob8gjjcfl UNIQUE (distrito);


--
-- TOC entry 5391 (class 2606 OID 51581)
-- Name: stock_ajustes ukipiq2rqfmbl714ssmed22jg2l; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT ukipiq2rqfmbl714ssmed22jg2l UNIQUE (codigo);


--
-- TOC entry 5396 (class 2606 OID 51584)
-- Name: stock_transferencias ukke9jjqr2gcd1ormeey5jeulkb; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT ukke9jjqr2gcd1ormeey5jeulkb UNIQUE (codigo);


--
-- TOC entry 5306 (class 2606 OID 17930)
-- Name: roles ukldv0v52e0udsh2h1rs0r0gw1n; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT ukldv0v52e0udsh2h1rs0r0gw1n UNIQUE (nombre);


--
-- TOC entry 5400 (class 2606 OID 51586)
-- Name: suscripciones_push ukne4hnq9ryoatqlccw1q0blfbs; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suscripciones_push
    ADD CONSTRAINT ukne4hnq9ryoatqlccw1q0blfbs UNIQUE (endpoint);


--
-- TOC entry 5300 (class 2606 OID 16964)
-- Name: ventas ukne8bl3i6ty217tcs8634jmwfi; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT ukne8bl3i6ty217tcs8634jmwfi UNIQUE (referencia_pedido_online);


--
-- TOC entry 5364 (class 2606 OID 51566)
-- Name: refresh_tokens uko2mlirhldriil2y7krapq4frt; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT uko2mlirhldriil2y7krapq4frt UNIQUE (token_hash);


--
-- TOC entry 5412 (class 2606 OID 84868)
-- Name: lecturas_aviso ukoewa49bkvpgbg463jiia1lsf5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lecturas_aviso
    ADD CONSTRAINT ukoewa49bkvpgbg463jiia1lsf5 UNIQUE (aviso_id, usuario_id);


--
-- TOC entry 5287 (class 2606 OID 16962)
-- Name: users ukqxirxn3nb5jw736uid7kcy3t2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT ukqxirxn3nb5jw736uid7kcy3t2 UNIQUE (nombre_usuario);


--
-- TOC entry 5356 (class 2606 OID 51558)
-- Name: notificaciones ukt8frac82ndhk61bmu7vg6etpq; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notificaciones
    ADD CONSTRAINT ukt8frac82ndhk61bmu7vg6etpq UNIQUE (clave);


--
-- TOC entry 5114 (class 2606 OID 16942)
-- Name: catalogo_fracciones uq_producto_fraccion; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.catalogo_fracciones
    ADD CONSTRAINT uq_producto_fraccion UNIQUE (producto_id, factor_descuento_kardex);


--
-- TOC entry 5289 (class 2606 OID 16929)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5406 (class 2606 OID 51544)
-- Name: vapid_claves vapid_claves_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vapid_claves
    ADD CONSTRAINT vapid_claves_pkey PRIMARY KEY (id);


--
-- TOC entry 5302 (class 2606 OID 16940)
-- Name: ventas ventas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT ventas_pkey PRIMARY KEY (id);


--
-- TOC entry 5417 (class 1259 OID 76591)
-- Name: ia_fragmento_documento; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ia_fragmento_documento ON public.ia_fragmento USING btree (documento);


--
-- TOC entry 5420 (class 1259 OID 76590)
-- Name: ia_fragmento_texto; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ia_fragmento_texto ON public.ia_fragmento USING gin (indice);


--
-- TOC entry 5104 (class 1259 OID 17564)
-- Name: idx_almacenes_nombre; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_almacenes_nombre ON public.almacenes USING btree (nombre);


--
-- TOC entry 5105 (class 1259 OID 17563)
-- Name: idx_almacenes_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_almacenes_sede_id ON public.almacenes USING btree (sede_id);


--
-- TOC entry 5243 (class 1259 OID 17634)
-- Name: idx_asistencia_turno_caja_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_asistencia_turno_caja_id ON public.rrhh_asistencia USING btree (turno_caja_id);


--
-- TOC entry 5244 (class 1259 OID 17633)
-- Name: idx_asistencia_turno_trabajo_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_asistencia_turno_trabajo_id ON public.rrhh_asistencia USING btree (turno_trabajo_id);


--
-- TOC entry 5245 (class 1259 OID 17632)
-- Name: idx_asistencia_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_asistencia_user_id ON public.rrhh_asistencia USING btree (user_id);


--
-- TOC entry 5117 (class 1259 OID 17566)
-- Name: idx_categorias_parent_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_categorias_parent_id ON public.categorias USING btree (parent_id);


--
-- TOC entry 5118 (class 1259 OID 17567)
-- Name: idx_categorias_slug; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_categorias_slug ON public.categorias USING btree (slug);


--
-- TOC entry 5127 (class 1259 OID 17572)
-- Name: idx_compras_estado_pago; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_estado_pago ON public.compras USING btree (estado_pago);


--
-- TOC entry 5128 (class 1259 OID 17571)
-- Name: idx_compras_estado_recepcion; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_estado_recepcion ON public.compras USING btree (estado_recepcion);


--
-- TOC entry 5129 (class 1259 OID 51545)
-- Name: idx_compras_proveedor_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_proveedor_fecha ON public.compras USING btree (proveedor_id, fecha_emision);


--
-- TOC entry 5130 (class 1259 OID 17568)
-- Name: idx_compras_proveedor_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_proveedor_id ON public.compras USING btree (proveedor_id);


--
-- TOC entry 5131 (class 1259 OID 51546)
-- Name: idx_compras_sede_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_sede_estado ON public.compras USING btree (sede_id, estado_compra);


--
-- TOC entry 5132 (class 1259 OID 17569)
-- Name: idx_compras_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_sede_id ON public.compras USING btree (sede_id);


--
-- TOC entry 5133 (class 1259 OID 17570)
-- Name: idx_compras_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_compras_user_id ON public.compras USING btree (user_id);


--
-- TOC entry 5138 (class 1259 OID 17575)
-- Name: idx_cotizaciones_cliente_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cotizaciones_cliente_id ON public.cotizaciones USING btree (cliente_id);


--
-- TOC entry 5139 (class 1259 OID 17576)
-- Name: idx_cotizaciones_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cotizaciones_estado ON public.cotizaciones USING btree (estado);


--
-- TOC entry 5140 (class 1259 OID 17573)
-- Name: idx_cotizaciones_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cotizaciones_sede_id ON public.cotizaciones USING btree (sede_id);


--
-- TOC entry 5141 (class 1259 OID 17574)
-- Name: idx_cotizaciones_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cotizaciones_user_id ON public.cotizaciones USING btree (user_id);


--
-- TOC entry 5182 (class 1259 OID 17603)
-- Name: idx_cuentas_por_pagar_pagado_por; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cuentas_por_pagar_pagado_por ON public.finanzas_cuentas_por_pagar USING btree (pagado_por);


--
-- TOC entry 5183 (class 1259 OID 17602)
-- Name: idx_cuentas_por_pagar_referencia_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cuentas_por_pagar_referencia_id ON public.finanzas_cuentas_por_pagar USING btree (referencia_id);


--
-- TOC entry 5184 (class 1259 OID 17601)
-- Name: idx_cuentas_por_pagar_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cuentas_por_pagar_sede_id ON public.finanzas_cuentas_por_pagar USING btree (sede_id);


--
-- TOC entry 5144 (class 1259 OID 17579)
-- Name: idx_detalle_compra_almacen_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_compra_almacen_id ON public.detalle_compra USING btree (almacen_id);


--
-- TOC entry 5145 (class 1259 OID 17577)
-- Name: idx_detalle_compra_compra_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_compra_compra_id ON public.detalle_compra USING btree (compra_id);


--
-- TOC entry 5146 (class 1259 OID 17578)
-- Name: idx_detalle_compra_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_compra_producto_id ON public.detalle_compra USING btree (producto_id);


--
-- TOC entry 5149 (class 1259 OID 17580)
-- Name: idx_detalle_cotizacion_cotizacion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_cotizacion_cotizacion_id ON public.detalle_cotizacion USING btree (cotizacion_id);


--
-- TOC entry 5150 (class 1259 OID 17582)
-- Name: idx_detalle_cotizacion_fraccion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_cotizacion_fraccion_id ON public.detalle_cotizacion USING btree (fraccion_id);


--
-- TOC entry 5151 (class 1259 OID 17581)
-- Name: idx_detalle_cotizacion_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_cotizacion_producto_id ON public.detalle_cotizacion USING btree (producto_id);


--
-- TOC entry 5152 (class 1259 OID 17583)
-- Name: idx_detalle_cotizacion_servicio_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_cotizacion_servicio_id ON public.detalle_cotizacion USING btree (servicio_id);


--
-- TOC entry 5155 (class 1259 OID 17585)
-- Name: idx_detalle_devolucion_detalle_venta_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_devolucion_detalle_venta_id ON public.detalle_devolucion USING btree (detalle_venta_id);


--
-- TOC entry 5156 (class 1259 OID 17584)
-- Name: idx_detalle_devolucion_devolucion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_devolucion_devolucion_id ON public.detalle_devolucion USING btree (devolucion_id);


--
-- TOC entry 5157 (class 1259 OID 17587)
-- Name: idx_detalle_devolucion_fraccion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_devolucion_fraccion_id ON public.detalle_devolucion USING btree (fraccion_id);


--
-- TOC entry 5158 (class 1259 OID 17586)
-- Name: idx_detalle_devolucion_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_devolucion_producto_id ON public.detalle_devolucion USING btree (producto_id);


--
-- TOC entry 5161 (class 1259 OID 17590)
-- Name: idx_detalle_preforma_fraccion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_preforma_fraccion_id ON public.detalle_preforma USING btree (fraccion_id);


--
-- TOC entry 5162 (class 1259 OID 17588)
-- Name: idx_detalle_preforma_preforma_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_preforma_preforma_id ON public.detalle_preforma USING btree (preforma_id);


--
-- TOC entry 5163 (class 1259 OID 17589)
-- Name: idx_detalle_preforma_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_preforma_producto_id ON public.detalle_preforma USING btree (producto_id);


--
-- TOC entry 5164 (class 1259 OID 17591)
-- Name: idx_detalle_preforma_servicio_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_preforma_servicio_id ON public.detalle_preforma USING btree (servicio_id);


--
-- TOC entry 5167 (class 1259 OID 17594)
-- Name: idx_detalle_venta_fraccion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_venta_fraccion_id ON public.detalle_venta USING btree (fraccion_id);


--
-- TOC entry 5168 (class 1259 OID 17593)
-- Name: idx_detalle_venta_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_venta_producto_id ON public.detalle_venta USING btree (producto_id);


--
-- TOC entry 5169 (class 1259 OID 17595)
-- Name: idx_detalle_venta_servicio_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_venta_servicio_id ON public.detalle_venta USING btree (servicio_id);


--
-- TOC entry 5170 (class 1259 OID 17592)
-- Name: idx_detalle_venta_venta_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_venta_venta_id ON public.detalle_venta USING btree (venta_id);


--
-- TOC entry 5173 (class 1259 OID 17599)
-- Name: idx_devoluciones_aprobado_por; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devoluciones_aprobado_por ON public.devoluciones USING btree (aprobado_por);


--
-- TOC entry 5174 (class 1259 OID 17600)
-- Name: idx_devoluciones_cliente_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devoluciones_cliente_id ON public.devoluciones USING btree (cliente_id);


--
-- TOC entry 5175 (class 1259 OID 17597)
-- Name: idx_devoluciones_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devoluciones_sede_id ON public.devoluciones USING btree (sede_id);


--
-- TOC entry 5176 (class 1259 OID 17598)
-- Name: idx_devoluciones_solicitado_por; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devoluciones_solicitado_por ON public.devoluciones USING btree (solicitado_por);


--
-- TOC entry 5177 (class 1259 OID 17596)
-- Name: idx_devoluciones_venta_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devoluciones_venta_id ON public.devoluciones USING btree (venta_id);


--
-- TOC entry 5369 (class 1259 OID 51569)
-- Name: idx_historial_salarial_legajo_vigencia; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_historial_salarial_legajo_vigencia ON public.rrhh_historial_salarial USING btree (legajo_id, vigencia_desde);


--
-- TOC entry 5190 (class 1259 OID 17608)
-- Name: idx_kardex_movimientos_almacen_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_movimientos_almacen_id ON public.kardex_movimientos USING btree (almacen_id);


--
-- TOC entry 5191 (class 1259 OID 17607)
-- Name: idx_kardex_movimientos_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_movimientos_producto_id ON public.kardex_movimientos USING btree (producto_id);


--
-- TOC entry 5192 (class 1259 OID 17609)
-- Name: idx_kardex_movimientos_referencia_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_movimientos_referencia_id ON public.kardex_movimientos USING btree (referencia_id);


--
-- TOC entry 5193 (class 1259 OID 17610)
-- Name: idx_kardex_movimientos_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_movimientos_user_id ON public.kardex_movimientos USING btree (user_id);


--
-- TOC entry 5194 (class 1259 OID 51555)
-- Name: idx_kardex_producto_almacen_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_producto_almacen_fecha ON public.kardex_movimientos USING btree (producto_id, almacen_id, created_at);


--
-- TOC entry 5195 (class 1259 OID 51556)
-- Name: idx_kardex_referencia; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_kardex_referencia ON public.kardex_movimientos USING btree (referencia_id, tipo_referencia);


--
-- TOC entry 5250 (class 1259 OID 17635)
-- Name: idx_legajo_digital_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_legajo_digital_user_id ON public.rrhh_legajo_digital USING btree (user_id);


--
-- TOC entry 5198 (class 1259 OID 17612)
-- Name: idx_movilidades_conductor_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_movilidades_conductor_id ON public.movilidades USING btree (conductor_id);


--
-- TOC entry 5199 (class 1259 OID 17611)
-- Name: idx_movilidades_placa; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_movilidades_placa ON public.movilidades USING btree (placa);


--
-- TOC entry 5255 (class 1259 OID 17637)
-- Name: idx_nomina_aprobado_por; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_nomina_aprobado_por ON public.rrhh_nominas USING btree (aprobado_por);


--
-- TOC entry 5256 (class 1259 OID 17636)
-- Name: idx_nomina_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_nomina_user_id ON public.rrhh_nominas USING btree (user_id);


--
-- TOC entry 5204 (class 1259 OID 17614)
-- Name: idx_ordenes_despacho_movilidad_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ordenes_despacho_movilidad_id ON public.ordenes_despacho USING btree (movilidad_id);


--
-- TOC entry 5205 (class 1259 OID 17613)
-- Name: idx_ordenes_despacho_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ordenes_despacho_sede_id ON public.ordenes_despacho USING btree (sede_id);


--
-- TOC entry 5341 (class 1259 OID 51553)
-- Name: idx_pagos_cxp_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pagos_cxp_fecha ON public.finanzas_pagos_cxp USING btree (fecha_pago);


--
-- TOC entry 5210 (class 1259 OID 17616)
-- Name: idx_pagos_venta_metodo_pago; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pagos_venta_metodo_pago ON public.pagos_venta USING btree (metodo_pago);


--
-- TOC entry 5211 (class 1259 OID 17615)
-- Name: idx_pagos_venta_venta_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pagos_venta_venta_id ON public.pagos_venta USING btree (venta_id);


--
-- TOC entry 5214 (class 1259 OID 17619)
-- Name: idx_preformas_venta_cliente_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_preformas_venta_cliente_id ON public.preformas_venta USING btree (cliente_id);


--
-- TOC entry 5215 (class 1259 OID 17620)
-- Name: idx_preformas_venta_cotizacion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_preformas_venta_cotizacion_id ON public.preformas_venta USING btree (cotizacion_id);


--
-- TOC entry 5216 (class 1259 OID 17617)
-- Name: idx_preformas_venta_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_preformas_venta_sede_id ON public.preformas_venta USING btree (sede_id);


--
-- TOC entry 5217 (class 1259 OID 17621)
-- Name: idx_preformas_venta_turno_caja_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_preformas_venta_turno_caja_id ON public.preformas_venta USING btree (turno_caja_id);


--
-- TOC entry 5218 (class 1259 OID 17618)
-- Name: idx_preformas_venta_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_preformas_venta_user_id ON public.preformas_venta USING btree (user_id);


--
-- TOC entry 5112 (class 1259 OID 17565)
-- Name: idx_producto_fraccion; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_producto_fraccion ON public.catalogo_fracciones USING btree (producto_id);


--
-- TOC entry 5223 (class 1259 OID 17625)
-- Name: idx_productos_activo; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_activo ON public.productos USING btree (activo);


--
-- TOC entry 5224 (class 1259 OID 51564)
-- Name: idx_productos_activo_categoria; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_activo_categoria ON public.productos USING btree (activo, categoria_id);


--
-- TOC entry 5225 (class 1259 OID 17622)
-- Name: idx_productos_categoria_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_categoria_id ON public.productos USING btree (categoria_id);


--
-- TOC entry 5226 (class 1259 OID 17624)
-- Name: idx_productos_codigo_sku; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_codigo_sku ON public.productos USING btree (codigo_sku);


--
-- TOC entry 5227 (class 1259 OID 17623)
-- Name: idx_productos_proveedor_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_proveedor_id ON public.productos USING btree (proveedor_id);


--
-- TOC entry 5228 (class 1259 OID 51563)
-- Name: idx_productos_sku; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_productos_sku ON public.productos USING btree (codigo_sku);


--
-- TOC entry 5231 (class 1259 OID 17626)
-- Name: idx_proveedores_activo; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_proveedores_activo ON public.proveedores USING btree (activo);


--
-- TOC entry 5232 (class 1259 OID 17627)
-- Name: idx_proveedores_tipo_documento; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_proveedores_tipo_documento ON public.proveedores USING btree (tipo_documento);


--
-- TOC entry 5237 (class 1259 OID 17630)
-- Name: idx_reembolsos_cliente_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reembolsos_cliente_id ON public.reembolsos USING btree (cliente_id);


--
-- TOC entry 5238 (class 1259 OID 17628)
-- Name: idx_reembolsos_devolucion_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reembolsos_devolucion_id ON public.reembolsos USING btree (devolucion_id);


--
-- TOC entry 5239 (class 1259 OID 17631)
-- Name: idx_reembolsos_procesado_por; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reembolsos_procesado_por ON public.reembolsos USING btree (procesado_por);


--
-- TOC entry 5240 (class 1259 OID 17629)
-- Name: idx_reembolsos_venta_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reembolsos_venta_id ON public.reembolsos USING btree (venta_id);


--
-- TOC entry 5187 (class 1259 OID 17604)
-- Name: idx_retiros_socio_admin_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_retiros_socio_admin_id ON public.finanzas_retiros_socio USING btree (admin_id);


--
-- TOC entry 5188 (class 1259 OID 17605)
-- Name: idx_retiros_socio_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_retiros_socio_sede_id ON public.finanzas_retiros_socio USING btree (sede_id);


--
-- TOC entry 5189 (class 1259 OID 17606)
-- Name: idx_retiros_socio_turno_caja_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_retiros_socio_turno_caja_id ON public.finanzas_retiros_socio USING btree (turno_caja_id);


--
-- TOC entry 5344 (class 1259 OID 51554)
-- Name: idx_saldos_cuenta_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_saldos_cuenta_fecha ON public.finanzas_saldos_cuenta USING btree (cuenta_id, fecha_corte);


--
-- TOC entry 5386 (class 1259 OID 51578)
-- Name: idx_stock_ajustes_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_stock_ajustes_fecha ON public.stock_ajustes USING btree (created_at);


--
-- TOC entry 5387 (class 1259 OID 51579)
-- Name: idx_stock_ajustes_producto; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_stock_ajustes_producto ON public.stock_ajustes USING btree (producto_id);


--
-- TOC entry 5269 (class 1259 OID 17641)
-- Name: idx_stock_almacen_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_stock_almacen_id ON public.stock USING btree (almacen_id);


--
-- TOC entry 5270 (class 1259 OID 17640)
-- Name: idx_stock_producto_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_stock_producto_id ON public.stock USING btree (producto_id);


--
-- TOC entry 5392 (class 1259 OID 51582)
-- Name: idx_stock_transferencias_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_stock_transferencias_fecha ON public.stock_transferencias USING btree (created_at);


--
-- TOC entry 5261 (class 1259 OID 17639)
-- Name: idx_turno_trabajo_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_turno_trabajo_sede_id ON public.rrhh_turnos_trabajo USING btree (sede_id);


--
-- TOC entry 5262 (class 1259 OID 17638)
-- Name: idx_turno_trabajo_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_turno_trabajo_user_id ON public.rrhh_turnos_trabajo USING btree (user_id);


--
-- TOC entry 5275 (class 1259 OID 17644)
-- Name: idx_turnos_caja_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_turnos_caja_estado ON public.turnos_caja USING btree (estado);


--
-- TOC entry 5276 (class 1259 OID 17642)
-- Name: idx_turnos_caja_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_turnos_caja_sede_id ON public.turnos_caja USING btree (sede_id);


--
-- TOC entry 5277 (class 1259 OID 17643)
-- Name: idx_turnos_caja_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_turnos_caja_user_id ON public.turnos_caja USING btree (user_id);


--
-- TOC entry 5280 (class 1259 OID 17646)
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- TOC entry 5281 (class 1259 OID 17645)
-- Name: idx_users_nombre_usuario; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_nombre_usuario ON public.users USING btree (nombre_usuario);


--
-- TOC entry 5282 (class 1259 OID 17647)
-- Name: idx_users_role_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_role_id ON public.users USING btree (role_id);


--
-- TOC entry 5283 (class 1259 OID 17648)
-- Name: idx_users_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_sede_id ON public.users USING btree (sede_id);


--
-- TOC entry 5290 (class 1259 OID 17651)
-- Name: idx_ventas_cliente_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_cliente_id ON public.ventas USING btree (cliente_id);


--
-- TOC entry 5291 (class 1259 OID 17652)
-- Name: idx_ventas_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_estado ON public.ventas USING btree (estado);


--
-- TOC entry 5292 (class 1259 OID 51589)
-- Name: idx_ventas_estado_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_estado_fecha ON public.ventas USING btree (estado, created_at);


--
-- TOC entry 5293 (class 1259 OID 51590)
-- Name: idx_ventas_sede_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_sede_fecha ON public.ventas USING btree (sede_id, created_at);


--
-- TOC entry 5294 (class 1259 OID 17649)
-- Name: idx_ventas_sede_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_sede_id ON public.ventas USING btree (sede_id);


--
-- TOC entry 5295 (class 1259 OID 17653)
-- Name: idx_ventas_tipo_comprobante; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_tipo_comprobante ON public.ventas USING btree (tipo_comprobante);


--
-- TOC entry 5296 (class 1259 OID 17650)
-- Name: idx_ventas_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ventas_user_id ON public.ventas USING btree (user_id);


--
-- TOC entry 5425 (class 1259 OID 76627)
-- Name: piezas_ubicacion; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX piezas_ubicacion ON public.pieza USING btree (stock_id, estado, factor);


--
-- TOC entry 5432 (class 2606 OID 16977)
-- Name: catalogo_fracciones fk105u254ybtvv2h95ni8crnxo; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.catalogo_fracciones
    ADD CONSTRAINT fk105u254ybtvv2h95ni8crnxo FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5497 (class 2606 OID 51731)
-- Name: reembolsos fk136fbnbsa683ebcx80pvgyhmi; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fk136fbnbsa683ebcx80pvgyhmi FOREIGN KEY (creado_por) REFERENCES public.users(id);


--
-- TOC entry 5503 (class 2606 OID 17277)
-- Name: rrhh_asistencia fk15nyw43ouxcb6u7d9i6qeach3; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencia
    ADD CONSTRAINT fk15nyw43ouxcb6u7d9i6qeach3 FOREIGN KEY (turno_caja_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5442 (class 2606 OID 51636)
-- Name: detalle_compra fk190jpwbtflyhj8vv1yw7b772n; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_compra
    ADD CONSTRAINT fk190jpwbtflyhj8vv1yw7b772n FOREIGN KEY (fraccion_id) REFERENCES public.catalogo_fracciones(id);


--
-- TOC entry 5531 (class 2606 OID 51621)
-- Name: configuracion_reportes fk1i7ngjohj5fk3xgx2p1assn4b; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_reportes
    ADD CONSTRAINT fk1i7ngjohj5fk3xgx2p1assn4b FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5555 (class 2606 OID 51816)
-- Name: servicio_colaboradores fk1l6n3v7jhk3gdqc9c99gmahng; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicio_colaboradores
    ADD CONSTRAINT fk1l6n3v7jhk3gdqc9c99gmahng FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5446 (class 2606 OID 17042)
-- Name: detalle_cotizacion fk1ulmm2cc2jgqw3cy90cqkkgri; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_cotizacion
    ADD CONSTRAINT fk1ulmm2cc2jgqw3cy90cqkkgri FOREIGN KEY (fraccion_id) REFERENCES public.catalogo_fracciones(id);


--
-- TOC entry 5468 (class 2606 OID 51661)
-- Name: finanzas_cuentas_por_pagar fk1urw8hvdox1e3xa9nqt7yojav; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas_por_pagar
    ADD CONSTRAINT fk1urw8hvdox1e3xa9nqt7yojav FOREIGN KEY (compra_id) REFERENCES public.compras(id);


--
-- TOC entry 5463 (class 2606 OID 17117)
-- Name: devoluciones fk20dk7d7fa9eyamcts6p4eld5a; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT fk20dk7d7fa9eyamcts6p4eld5a FOREIGN KEY (aprobado_por) REFERENCES public.users(id);


--
-- TOC entry 5487 (class 2606 OID 51721)
-- Name: preformas_venta fk22w2n6f6vtx6peiukv6qamvbs; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fk22w2n6f6vtx6peiukv6qamvbs FOREIGN KEY (cancelado_por) REFERENCES public.users(id);


--
-- TOC entry 5550 (class 2606 OID 51766)
-- Name: rrhh_legajo_documentos fk2ehjbjxuspf7umh87jo7i9rol; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_documentos
    ADD CONSTRAINT fk2ehjbjxuspf7umh87jo7i9rol FOREIGN KEY (legajo_id) REFERENCES public.rrhh_legajo_digital(id);


--
-- TOC entry 5495 (class 2606 OID 17247)
-- Name: productos fk2fwq10nwymfv7fumctxt9vpgb; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.productos
    ADD CONSTRAINT fk2fwq10nwymfv7fumctxt9vpgb FOREIGN KEY (categoria_id) REFERENCES public.categorias(id);


--
-- TOC entry 5479 (class 2606 OID 17182)
-- Name: movilidades fk2jqw653huy4fk9xhcf2fhq4r9; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movilidades
    ADD CONSTRAINT fk2jqw653huy4fk9xhcf2fhq4r9 FOREIGN KEY (conductor_id) REFERENCES public.users(id);


--
-- TOC entry 5438 (class 2606 OID 17007)
-- Name: cotizaciones fk2mqhme66i5o2n0q1lsrnc7y9d; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT fk2mqhme66i5o2n0q1lsrnc7y9d FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5476 (class 2606 OID 17177)
-- Name: kardex_movimientos fk2oxj7utgj6my60kh6u0tjpgw2; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kardex_movimientos
    ADD CONSTRAINT fk2oxj7utgj6my60kh6u0tjpgw2 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5539 (class 2606 OID 51691)
-- Name: finanzas_saldos_cuenta fk2tenqsgi002q9p62sfux7mv4s; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_saldos_cuenta
    ADD CONSTRAINT fk2tenqsgi002q9p62sfux7mv4s FOREIGN KEY (registrado_por) REFERENCES public.users(id);


--
-- TOC entry 5447 (class 2606 OID 17047)
-- Name: detalle_cotizacion fk33vr9iotn6iua29et6gmsidnl; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_cotizacion
    ADD CONSTRAINT fk33vr9iotn6iua29et6gmsidnl FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5515 (class 2606 OID 17317)
-- Name: stock fk3nvhey6kf4r07rcmg8cdshr1u; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT fk3nvhey6kf4r07rcmg8cdshr1u FOREIGN KEY (almacen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5541 (class 2606 OID 51696)
-- Name: gastos_empresariales fk3xe83wgv4nsnwcwy5v93tvtlc; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gastos_empresariales
    ADD CONSTRAINT fk3xe83wgv4nsnwcwy5v93tvtlc FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5486 (class 2606 OID 17212)
-- Name: pagos_venta fk419dyayij7w9knyt19bejj0kr; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pagos_venta
    ADD CONSTRAINT fk419dyayij7w9knyt19bejj0kr FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5507 (class 2606 OID 51786)
-- Name: rrhh_nominas fk4ate8jw280dbn608j4e9siu28; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fk4ate8jw280dbn608j4e9siu28 FOREIGN KEY (pagado_por) REFERENCES public.users(id);


--
-- TOC entry 5521 (class 2606 OID 17347)
-- Name: ventas fk4dgjhccl2uuo8swmxlxb4ipb5; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT fk4dgjhccl2uuo8swmxlxb4ipb5 FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- TOC entry 5496 (class 2606 OID 17252)
-- Name: productos fk4s80lxlx2fkci25fcx4r0nbex; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.productos
    ADD CONSTRAINT fk4s80lxlx2fkci25fcx4r0nbex FOREIGN KEY (proveedor_id) REFERENCES public.proveedores(id);


--
-- TOC entry 5448 (class 2606 OID 17052)
-- Name: detalle_cotizacion fk4twujmbok8i4ttv3dkx1b7kx3; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_cotizacion
    ADD CONSTRAINT fk4twujmbok8i4ttv3dkx1b7kx3 FOREIGN KEY (servicio_id) REFERENCES public.servicios(id);


--
-- TOC entry 5455 (class 2606 OID 17087)
-- Name: detalle_preforma fk56fktfyy94i7hg6dre0arrhlp; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_preforma
    ADD CONSTRAINT fk56fktfyy94i7hg6dre0arrhlp FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5508 (class 2606 OID 51781)
-- Name: rrhh_nominas fk5auf7bwh0ki12ga8ulyv4ye3q; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fk5auf7bwh0ki12ga8ulyv4ye3q FOREIGN KEY (generado_por) REFERENCES public.users(id);


--
-- TOC entry 5459 (class 2606 OID 17107)
-- Name: detalle_venta fk5np2qtdnsekkbe5vjbrwou5y2; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_venta
    ADD CONSTRAINT fk5np2qtdnsekkbe5vjbrwou5y2 FOREIGN KEY (servicio_id) REFERENCES public.servicios(id);


--
-- TOC entry 5456 (class 2606 OID 17092)
-- Name: detalle_preforma fk5xf660vqp9mw44n0ih71kjktt; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_preforma
    ADD CONSTRAINT fk5xf660vqp9mw44n0ih71kjktt FOREIGN KEY (servicio_id) REFERENCES public.servicios(id);


--
-- TOC entry 5526 (class 2606 OID 51596)
-- Name: compra_adjuntos fk61qjv180fi2s0s3m0p5dkn5dc; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compra_adjuntos
    ADD CONSTRAINT fk61qjv180fi2s0s3m0p5dkn5dc FOREIGN KEY (subido_por) REFERENCES public.users(id);


--
-- TOC entry 5434 (class 2606 OID 16992)
-- Name: compras fk67m1sdq5cuwiy9d8d17gtc6hp; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT fk67m1sdq5cuwiy9d8d17gtc6hp FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5561 (class 2606 OID 51861)
-- Name: stock_transferencias fk67mjxh94yiicn1yi4fiqaud99; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fk67mjxh94yiicn1yi4fiqaud99 FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5545 (class 2606 OID 51751)
-- Name: rrhh_comisiones fk6fjhojjcorha472f2dqved3df; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_comisiones
    ADD CONSTRAINT fk6fjhojjcorha472f2dqved3df FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5509 (class 2606 OID 51776)
-- Name: rrhh_nominas fk781yoqtptrwnwibla8q07mt2l; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fk781yoqtptrwnwibla8q07mt2l FOREIGN KEY (comision_id) REFERENCES public.rrhh_comisiones(id);


--
-- TOC entry 5548 (class 2606 OID 51761)
-- Name: rrhh_historial_salarial fk7exbgupfxffksf2qulor543k5; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_historial_salarial
    ADD CONSTRAINT fk7exbgupfxffksf2qulor543k5 FOREIGN KEY (registrado_por) REFERENCES public.users(id);


--
-- TOC entry 5481 (class 2606 OID 17202)
-- Name: ordenes_despacho fk7u20v6yljg8ac9ux3wmgjt2nl; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT fk7u20v6yljg8ac9ux3wmgjt2nl FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5460 (class 2606 OID 17112)
-- Name: detalle_venta fk834rjd9cwo349m5xdf1knbl0l; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_venta
    ADD CONSTRAINT fk834rjd9cwo349m5xdf1knbl0l FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5443 (class 2606 OID 17032)
-- Name: detalle_compra fk8b0jvrk3kn8aq74xxjjhjoy95; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_compra
    ADD CONSTRAINT fk8b0jvrk3kn8aq74xxjjhjoy95 FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5450 (class 2606 OID 17057)
-- Name: detalle_devolucion fk8mdrinpu1a4ix3jefuousxdt; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT fk8mdrinpu1a4ix3jefuousxdt FOREIGN KEY (detalle_venta_id) REFERENCES public.detalle_venta(id);


--
-- TOC entry 5451 (class 2606 OID 17067)
-- Name: detalle_devolucion fk8q1cqbxqo2timkon9hu10eiw4; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT fk8q1cqbxqo2timkon9hu10eiw4 FOREIGN KEY (fraccion_id) REFERENCES public.catalogo_fracciones(id);


--
-- TOC entry 5556 (class 2606 OID 51811)
-- Name: servicio_colaboradores fk90283dl7w7agl0uqcbf9tc2ja; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicio_colaboradores
    ADD CONSTRAINT fk90283dl7w7agl0uqcbf9tc2ja FOREIGN KEY (servicio_id) REFERENCES public.servicios(id);


--
-- TOC entry 5522 (class 2606 OID 17357)
-- Name: ventas fk9wg6oba4ec45l8mrodvwje5l2; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT fk9wg6oba4ec45l8mrodvwje5l2 FOREIGN KEY (turno_caja_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5523 (class 2606 OID 17352)
-- Name: ventas fka1t1qapik4xcnuq2xstcctt27; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT fka1t1qapik4xcnuq2xstcctt27 FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5488 (class 2606 OID 17237)
-- Name: preformas_venta fka2p8rioax4kov6u26u5i082mm; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fka2p8rioax4kov6u26u5i082mm FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5435 (class 2606 OID 16987)
-- Name: compras fkabfd3b61ss0f7ebhao6evn5ec; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT fkabfd3b61ss0f7ebhao6evn5ec FOREIGN KEY (proveedor_id) REFERENCES public.proveedores(id);


--
-- TOC entry 5510 (class 2606 OID 17302)
-- Name: rrhh_nominas fkaemkwtlns40xcqcjdfbyj1hxj; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fkaemkwtlns40xcqcjdfbyj1hxj FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5477 (class 2606 OID 17167)
-- Name: kardex_movimientos fkak4vmgydildympikprvl099eg; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kardex_movimientos
    ADD CONSTRAINT fkak4vmgydildympikprvl099eg FOREIGN KEY (almacen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5482 (class 2606 OID 17207)
-- Name: ordenes_despacho fkamy98rfyofd6h2en6as6rrvcj; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT fkamy98rfyofd6h2en6as6rrvcj FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5444 (class 2606 OID 17022)
-- Name: detalle_compra fkb1xkgjo3fabo2m13ibe1yqw9c; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_compra
    ADD CONSTRAINT fkb1xkgjo3fabo2m13ibe1yqw9c FOREIGN KEY (almacen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5530 (class 2606 OID 51616)
-- Name: configuracion_inventario fkbtl7c44rthqfheoy685u7b1ru; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_inventario
    ADD CONSTRAINT fkbtl7c44rthqfheoy685u7b1ru FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5469 (class 2606 OID 17147)
-- Name: finanzas_cuentas_por_pagar fkbtro2bht0itn2eocnt39vssgq; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas_por_pagar
    ADD CONSTRAINT fkbtro2bht0itn2eocnt39vssgq FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5489 (class 2606 OID 17232)
-- Name: preformas_venta fkc7wcnnoc8mnu4bgaps6ilb6xl; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fkc7wcnnoc8mnu4bgaps6ilb6xl FOREIGN KEY (turno_caja_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5506 (class 2606 OID 17292)
-- Name: rrhh_legajo_digital fkcie56n4wbd8ddhirh2eipyy92; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_digital
    ADD CONSTRAINT fkcie56n4wbd8ddhirh2eipyy92 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5517 (class 2606 OID 17327)
-- Name: turnos_caja fkcj0crfrtremehs07n2irl4bge; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.turnos_caja
    ADD CONSTRAINT fkcj0crfrtremehs07n2irl4bge FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5543 (class 2606 OID 51711)
-- Name: movimientos_caja_chica fkckcm8aesxdgim1odybo5ljqjh; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movimientos_caja_chica
    ADD CONSTRAINT fkckcm8aesxdgim1odybo5ljqjh FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5439 (class 2606 OID 17002)
-- Name: cotizaciones fkcu4nr9ynn1dv7mac2qbci0co7; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT fkcu4nr9ynn1dv7mac2qbci0co7 FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- TOC entry 5452 (class 2606 OID 17072)
-- Name: detalle_devolucion fkd3dqpfydq8b6errem9mmiq93r; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT fkd3dqpfydq8b6errem9mmiq93r FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5490 (class 2606 OID 51726)
-- Name: preformas_venta fkdbauj8tkd9w7vmo4l1rewu2q; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fkdbauj8tkd9w7vmo4l1rewu2q FOREIGN KEY (confirmado_por) REFERENCES public.users(id);


--
-- TOC entry 5551 (class 2606 OID 51771)
-- Name: rrhh_legajo_documentos fkdbcrbbj9y7bcfejqcahc2o5ke; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_legajo_documentos
    ADD CONSTRAINT fkdbcrbbj9y7bcfejqcahc2o5ke FOREIGN KEY (subido_por) REFERENCES public.users(id);


--
-- TOC entry 5461 (class 2606 OID 17102)
-- Name: detalle_venta fkdn5t1y68ckfy82hqxs0lmi9e; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_venta
    ADD CONSTRAINT fkdn5t1y68ckfy82hqxs0lmi9e FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5498 (class 2606 OID 17267)
-- Name: reembolsos fke207pijw6iqmol46l4afgwx94; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fke207pijw6iqmol46l4afgwx94 FOREIGN KEY (procesado_por) REFERENCES public.users(id);


--
-- TOC entry 5552 (class 2606 OID 51796)
-- Name: rrhh_regimen_remuneracion fkeutx61ptywt8fejbfgmchu3cc; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_regimen_remuneracion
    ADD CONSTRAINT fkeutx61ptywt8fejbfgmchu3cc FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5464 (class 2606 OID 17137)
-- Name: devoluciones fkeyy4ck1vu9hjip1xk3gu8cs0q; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT fkeyy4ck1vu9hjip1xk3gu8cs0q FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5499 (class 2606 OID 51736)
-- Name: reembolsos fkf2ty6xbft12h5brk7rs6udix7; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fkf2ty6xbft12h5brk7rs6udix7 FOREIGN KEY (turno_caja_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5562 (class 2606 OID 51856)
-- Name: stock_transferencias fkfjbyn7m5u1blcd85g9mdqkyto; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fkfjbyn7m5u1blcd85g9mdqkyto FOREIGN KEY (movimiento_salida_id) REFERENCES public.kardex_movimientos(id);


--
-- TOC entry 5557 (class 2606 OID 51836)
-- Name: stock_ajustes fkfv3cvbrjty9amkkfm2jy16fne; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT fkfv3cvbrjty9amkkfm2jy16fne FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5465 (class 2606 OID 17132)
-- Name: devoluciones fkg0gm75v8bf454jtk85qk0eujx; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT fkg0gm75v8bf454jtk85qk0eujx FOREIGN KEY (solicitado_por) REFERENCES public.users(id);


--
-- TOC entry 5513 (class 2606 OID 17307)
-- Name: rrhh_turnos_trabajo fkg4ldu8k9uac830xql1266eek9; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_turnos_trabajo
    ADD CONSTRAINT fkg4ldu8k9uac830xql1266eek9 FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5483 (class 2606 OID 51716)
-- Name: ordenes_despacho fkgbj3fgxhtupowp1xdypmx8ghq; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT fkgbj3fgxhtupowp1xdypmx8ghq FOREIGN KEY (creado_por) REFERENCES public.users(id);


--
-- TOC entry 5466 (class 2606 OID 17122)
-- Name: devoluciones fkgemqjffty4xwjyxcm0elgpht9; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT fkgemqjffty4xwjyxcm0elgpht9 FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- TOC entry 5535 (class 2606 OID 51651)
-- Name: finanzas_cuentas fkgnoweh7hejjdqjicen8l0on9k; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas
    ADD CONSTRAINT fkgnoweh7hejjdqjicen8l0on9k FOREIGN KEY (creado_por) REFERENCES public.users(id);


--
-- TOC entry 5537 (class 2606 OID 51676)
-- Name: finanzas_pagos_cxp fkgsg6m7nt9s6y0d22yq9g3gj4y; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_pagos_cxp
    ADD CONSTRAINT fkgsg6m7nt9s6y0d22yq9g3gj4y FOREIGN KEY (registrado_por) REFERENCES public.users(id);


--
-- TOC entry 5500 (class 2606 OID 17272)
-- Name: reembolsos fkgttlplyka8f1kfso4kt2y2q9r; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fkgttlplyka8f1kfso4kt2y2q9r FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5534 (class 2606 OID 51646)
-- Name: finanzas_cuenta_metodos fkh4h05xy4h200i1ygfxb0jxn9o; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuenta_metodos
    ADD CONSTRAINT fkh4h05xy4h200i1ygfxb0jxn9o FOREIGN KEY (cuenta_id) REFERENCES public.finanzas_cuentas(id);


--
-- TOC entry 5445 (class 2606 OID 17027)
-- Name: detalle_compra fkh4rhi4dqyjuo23ir3yxmqu031; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_compra
    ADD CONSTRAINT fkh4rhi4dqyjuo23ir3yxmqu031 FOREIGN KEY (compra_id) REFERENCES public.compras(id);


--
-- TOC entry 5440 (class 2606 OID 17017)
-- Name: cotizaciones fkh5t65bbuamr7pdmptxojrjetv; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT fkh5t65bbuamr7pdmptxojrjetv FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5544 (class 2606 OID 51706)
-- Name: movimientos_caja_chica fkhbbx6qkb50wureyyqxaskxuge; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movimientos_caja_chica
    ADD CONSTRAINT fkhbbx6qkb50wureyyqxaskxuge FOREIGN KEY (turno_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5501 (class 2606 OID 17262)
-- Name: reembolsos fkhbin5trfwpguntwrrro2i32tp; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fkhbin5trfwpguntwrrro2i32tp FOREIGN KEY (devolucion_id) REFERENCES public.devoluciones(id);


--
-- TOC entry 5478 (class 2606 OID 17172)
-- Name: kardex_movimientos fkhnm1cnmvquu6nal4cfskijsm4; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kardex_movimientos
    ADD CONSTRAINT fkhnm1cnmvquu6nal4cfskijsm4 FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5553 (class 2606 OID 51806)
-- Name: series_comprobante fkhvw4wyhp63w1plr2456o47wdq; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.series_comprobante
    ADD CONSTRAINT fkhvw4wyhp63w1plr2456o47wdq FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5462 (class 2606 OID 17097)
-- Name: detalle_venta fkhy2mk116x9uex3lpis15dnoci; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_venta
    ADD CONSTRAINT fkhy2mk116x9uex3lpis15dnoci FOREIGN KEY (fraccion_id) REFERENCES public.catalogo_fracciones(id);


--
-- TOC entry 5529 (class 2606 OID 51611)
-- Name: configuracion_finanzas fki2qf0dg45vfbwkuywy6oov9c4; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_finanzas
    ADD CONSTRAINT fki2qf0dg45vfbwkuywy6oov9c4 FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5436 (class 2606 OID 16997)
-- Name: compras fki31wdh233dekj8mhprb6fl0so; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT fki31wdh233dekj8mhprb6fl0so FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5542 (class 2606 OID 51701)
-- Name: gastos_empresariales fki5mwps7qqj4veh3efwguk3bh8; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gastos_empresariales
    ADD CONSTRAINT fki5mwps7qqj4veh3efwguk3bh8 FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5514 (class 2606 OID 17312)
-- Name: rrhh_turnos_trabajo fki83mut7lawn6l2iusugfpf3rm; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_turnos_trabajo
    ADD CONSTRAINT fki83mut7lawn6l2iusugfpf3rm FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5563 (class 2606 OID 51841)
-- Name: stock_transferencias fki8c5hjy7cgqldoifldaxhnx2i; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fki8c5hjy7cgqldoifldaxhnx2i FOREIGN KEY (almacen_destino_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5472 (class 2606 OID 17152)
-- Name: finanzas_retiros_socio fkilk9qnviudvvh7kq5cf8wxwtu; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_retiros_socio
    ADD CONSTRAINT fkilk9qnviudvvh7kq5cf8wxwtu FOREIGN KEY (admin_id) REFERENCES public.users(id);


--
-- TOC entry 5532 (class 2606 OID 51626)
-- Name: configuracion_rrhh fkirsk2q1csd6u1rxhvpfxyw0yg; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_rrhh
    ADD CONSTRAINT fkirsk2q1csd6u1rxhvpfxyw0yg FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5564 (class 2606 OID 51851)
-- Name: stock_transferencias fkiv31eoed7day9rrp7ybb5fccb; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fkiv31eoed7day9rrp7ybb5fccb FOREIGN KEY (movimiento_entrada_id) REFERENCES public.kardex_movimientos(id);


--
-- TOC entry 5565 (class 2606 OID 51866)
-- Name: stock_transferencias fkj2aoqe9wa25y8dakjpaivc3yf; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fkj2aoqe9wa25y8dakjpaivc3yf FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5558 (class 2606 OID 51826)
-- Name: stock_ajustes fkj5byjl0xnkfao6oc04gm7trun; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT fkj5byjl0xnkfao6oc04gm7trun FOREIGN KEY (kardex_movimiento_id) REFERENCES public.kardex_movimientos(id);


--
-- TOC entry 5540 (class 2606 OID 51686)
-- Name: finanzas_saldos_cuenta fkje4n9sajutkq4ewx7r586gl1o; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_saldos_cuenta
    ADD CONSTRAINT fkje4n9sajutkq4ewx7r586gl1o FOREIGN KEY (cuenta_id) REFERENCES public.finanzas_cuentas(id);


--
-- TOC entry 5473 (class 2606 OID 17157)
-- Name: finanzas_retiros_socio fkjgpayycuf5nptv7621ptskw2k; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_retiros_socio
    ADD CONSTRAINT fkjgpayycuf5nptv7621ptskw2k FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5474 (class 2606 OID 51681)
-- Name: finanzas_retiros_socio fkjiy4i7hpaq7nhuvlu6kqe6rqr; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_retiros_socio
    ADD CONSTRAINT fkjiy4i7hpaq7nhuvlu6kqe6rqr FOREIGN KEY (anulado_por) REFERENCES public.users(id);


--
-- TOC entry 5504 (class 2606 OID 17282)
-- Name: rrhh_asistencia fkjjq28k0wy8aawtyeb84updk2u; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencia
    ADD CONSTRAINT fkjjq28k0wy8aawtyeb84updk2u FOREIGN KEY (turno_trabajo_id) REFERENCES public.rrhh_turnos_trabajo(id);


--
-- TOC entry 5554 (class 2606 OID 51801)
-- Name: series_comprobante fkjxfpgpnp0is9hf5cb09dus63j; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.series_comprobante
    ADD CONSTRAINT fkjxfpgpnp0is9hf5cb09dus63j FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5491 (class 2606 OID 17242)
-- Name: preformas_venta fkk28q3qn6gaukfehwnord0gro7; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fkk28q3qn6gaukfehwnord0gro7 FOREIGN KEY (venta_id) REFERENCES public.ventas(id);


--
-- TOC entry 5431 (class 2606 OID 16972)
-- Name: audit_log fkk4alalwu62gj4tfbgfefll3tu; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT fkk4alalwu62gj4tfbgfefll3tu FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5546 (class 2606 OID 51741)
-- Name: rrhh_comisiones fkk5cs916k41oi7gcs180vol6xw; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_comisiones
    ADD CONSTRAINT fkk5cs916k41oi7gcs180vol6xw FOREIGN KEY (aprobado_por) REFERENCES public.users(id);


--
-- TOC entry 5511 (class 2606 OID 17297)
-- Name: rrhh_nominas fkkgunlqps0lj9pln8x8dkryvqm; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fkkgunlqps0lj9pln8x8dkryvqm FOREIGN KEY (aprobado_por) REFERENCES public.users(id);


--
-- TOC entry 5457 (class 2606 OID 17082)
-- Name: detalle_preforma fkkjyswdy08ujr14q8s865f40va; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_preforma
    ADD CONSTRAINT fkkjyswdy08ujr14q8s865f40va FOREIGN KEY (preforma_id) REFERENCES public.preformas_venta(id);


--
-- TOC entry 5453 (class 2606 OID 51641)
-- Name: detalle_devolucion fkl3mds5pxd6a8knc4h7b6lpvu3; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT fkl3mds5pxd6a8knc4h7b6lpvu3 FOREIGN KEY (almacen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5538 (class 2606 OID 51671)
-- Name: finanzas_pagos_cxp fklfwclbu3cg67jpwb2gjmr95uh; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_pagos_cxp
    ADD CONSTRAINT fklfwclbu3cg67jpwb2gjmr95uh FOREIGN KEY (cuenta_por_pagar_id) REFERENCES public.finanzas_cuentas_por_pagar(id);


--
-- TOC entry 5547 (class 2606 OID 51746)
-- Name: rrhh_comisiones fkljm3wsapsftrxbg64qyktb1ds; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_comisiones
    ADD CONSTRAINT fkljm3wsapsftrxbg64qyktb1ds FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5454 (class 2606 OID 17062)
-- Name: detalle_devolucion fklp7yydiigysf8q5nlutigsaou; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_devolucion
    ADD CONSTRAINT fklp7yydiigysf8q5nlutigsaou FOREIGN KEY (devolucion_id) REFERENCES public.devoluciones(id);


--
-- TOC entry 5484 (class 2606 OID 17192)
-- Name: ordenes_despacho fkls6ogqij5i6s4p4xlkdoersjw; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT fkls6ogqij5i6s4p4xlkdoersjw FOREIGN KEY (movilidad_id) REFERENCES public.movilidades(id);


--
-- TOC entry 5524 (class 2606 OID 17362)
-- Name: ventas fkm8j3rvd665op8ifu6nr54p0xj; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ventas
    ADD CONSTRAINT fkm8j3rvd665op8ifu6nr54p0xj FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5485 (class 2606 OID 17197)
-- Name: ordenes_despacho fkmioya29i90w6jyfehneincap5; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordenes_despacho
    ADD CONSTRAINT fkmioya29i90w6jyfehneincap5 FOREIGN KEY (responsable_id) REFERENCES public.users(id);


--
-- TOC entry 5458 (class 2606 OID 17077)
-- Name: detalle_preforma fkmr59ym685nbqe52bjbv5q4gc5; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_preforma
    ADD CONSTRAINT fkmr59ym685nbqe52bjbv5q4gc5 FOREIGN KEY (fraccion_id) REFERENCES public.catalogo_fracciones(id);


--
-- TOC entry 5502 (class 2606 OID 17257)
-- Name: reembolsos fkmuf26l2xscjj9l1bonepfw2ol; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reembolsos
    ADD CONSTRAINT fkmuf26l2xscjj9l1bonepfw2ol FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- TOC entry 5441 (class 2606 OID 17012)
-- Name: cotizaciones fkmwkh8oil6wdfc4x3bsmshmupn; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT fkmwkh8oil6wdfc4x3bsmshmupn FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5566 (class 2606 OID 51846)
-- Name: stock_transferencias fkn96fqyqamsuk1cfd5hdb6e0li; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_transferencias
    ADD CONSTRAINT fkn96fqyqamsuk1cfd5hdb6e0li FOREIGN KEY (almacen_origen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5492 (class 2606 OID 17222)
-- Name: preformas_venta fknco215gmttv587hxxgsw634uq; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fknco215gmttv587hxxgsw634uq FOREIGN KEY (cotizacion_id) REFERENCES public.cotizaciones(id);


--
-- TOC entry 5437 (class 2606 OID 51601)
-- Name: compras fkndgr1ank5tydj5p1jv4u5xbce; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT fkndgr1ank5tydj5p1jv4u5xbce FOREIGN KEY (anulado_por) REFERENCES public.users(id);


--
-- TOC entry 5470 (class 2606 OID 51666)
-- Name: finanzas_cuentas_por_pagar fkndv5ejp5smtgaqfin2104saya; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas_por_pagar
    ADD CONSTRAINT fkndv5ejp5smtgaqfin2104saya FOREIGN KEY (proveedor_id) REFERENCES public.proveedores(id);


--
-- TOC entry 5471 (class 2606 OID 17142)
-- Name: finanzas_cuentas_por_pagar fknt2h4ta3h8hr80pykjximgo9q; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas_por_pagar
    ADD CONSTRAINT fknt2h4ta3h8hr80pykjximgo9q FOREIGN KEY (pagado_por) REFERENCES public.users(id);


--
-- TOC entry 5475 (class 2606 OID 17162)
-- Name: finanzas_retiros_socio fkosvm70ogbe50rmfwg1vxfvu4l; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_retiros_socio
    ADD CONSTRAINT fkosvm70ogbe50rmfwg1vxfvu4l FOREIGN KEY (turno_caja_id) REFERENCES public.turnos_caja(id);


--
-- TOC entry 5516 (class 2606 OID 17322)
-- Name: stock fkp1b1f0ghvhgcwe4xyvjghectj; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT fkp1b1f0ghvhgcwe4xyvjghectj FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5519 (class 2606 OID 17931)
-- Name: users fkp56c1712k691lhsyewcssf40f; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fkp56c1712k691lhsyewcssf40f FOREIGN KEY (role_id) REFERENCES public.roles(id);


--
-- TOC entry 5449 (class 2606 OID 17037)
-- Name: detalle_cotizacion fkpibao4ot8q6pbctffedlyv1mh; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_cotizacion
    ADD CONSTRAINT fkpibao4ot8q6pbctffedlyv1mh FOREIGN KEY (cotizacion_id) REFERENCES public.cotizaciones(id);


--
-- TOC entry 5525 (class 2606 OID 18036)
-- Name: rrhh_asistencias fkq2cjn0x165seeg50s5x6u304s; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencias
    ADD CONSTRAINT fkq2cjn0x165seeg50s5x6u304s FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5527 (class 2606 OID 51591)
-- Name: compra_adjuntos fkqsuhyda3t284fpw29hwpyrgwu; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.compra_adjuntos
    ADD CONSTRAINT fkqsuhyda3t284fpw29hwpyrgwu FOREIGN KEY (compra_id) REFERENCES public.compras(id);


--
-- TOC entry 5549 (class 2606 OID 51756)
-- Name: rrhh_historial_salarial fkqwggutcumrgtrmtffvj33ofp; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_historial_salarial
    ADD CONSTRAINT fkqwggutcumrgtrmtffvj33ofp FOREIGN KEY (legajo_id) REFERENCES public.rrhh_legajo_digital(id);


--
-- TOC entry 5480 (class 2606 OID 17187)
-- Name: movilidades fkqxq2vxcbeppshj0tryo6ta49d; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.movilidades
    ADD CONSTRAINT fkqxq2vxcbeppshj0tryo6ta49d FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5536 (class 2606 OID 51656)
-- Name: finanzas_cuentas fkrdn3of2voxex712lieyufn058; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.finanzas_cuentas
    ADD CONSTRAINT fkrdn3of2voxex712lieyufn058 FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5559 (class 2606 OID 51831)
-- Name: stock_ajustes fkri0lpof75blk2qqwk6tnxkatj; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT fkri0lpof75blk2qqwk6tnxkatj FOREIGN KEY (producto_id) REFERENCES public.productos(id);


--
-- TOC entry 5433 (class 2606 OID 16982)
-- Name: categorias fks16jgrnxeaeknm1ypa44932bw; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT fks16jgrnxeaeknm1ypa44932bw FOREIGN KEY (parent_id) REFERENCES public.categorias(id);


--
-- TOC entry 5493 (class 2606 OID 17217)
-- Name: preformas_venta fksaw2916ba0khs7v2jo60o11b3; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fksaw2916ba0khs7v2jo60o11b3 FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- TOC entry 5512 (class 2606 OID 51791)
-- Name: rrhh_nominas fksbetalu67jk8l22bw8pxpum6r; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_nominas
    ADD CONSTRAINT fksbetalu67jk8l22bw8pxpum6r FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5494 (class 2606 OID 17227)
-- Name: preformas_venta fksebgn1hth67jchutbxxf5j86i; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.preformas_venta
    ADD CONSTRAINT fksebgn1hth67jchutbxxf5j86i FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5520 (class 2606 OID 17342)
-- Name: users fksieqnx7x2cmpth7gr3mcki2hx; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fksieqnx7x2cmpth7gr3mcki2hx FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5430 (class 2606 OID 16967)
-- Name: almacenes fkt0fog13sy0iewau0afw9w15r1; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.almacenes
    ADD CONSTRAINT fkt0fog13sy0iewau0afw9w15r1 FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5505 (class 2606 OID 17287)
-- Name: rrhh_asistencia fkt7p92mwuvxvw3f1xor35aovvx; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rrhh_asistencia
    ADD CONSTRAINT fkt7p92mwuvxvw3f1xor35aovvx FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5518 (class 2606 OID 17332)
-- Name: turnos_caja fktb8eyrrqprbr1tnd1ea2rwsqg; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.turnos_caja
    ADD CONSTRAINT fktb8eyrrqprbr1tnd1ea2rwsqg FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5467 (class 2606 OID 17127)
-- Name: devoluciones fkte1h9typaje2dj1xlr244pqgv; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devoluciones
    ADD CONSTRAINT fkte1h9typaje2dj1xlr244pqgv FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5533 (class 2606 OID 51631)
-- Name: configuracion_ventas fktfye700oe58avjyam6vvecm34; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_ventas
    ADD CONSTRAINT fktfye700oe58avjyam6vvecm34 FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5528 (class 2606 OID 51606)
-- Name: configuracion_empresa fktj9qqj04xfhm6gcw2dftrhyv8; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.configuracion_empresa
    ADD CONSTRAINT fktj9qqj04xfhm6gcw2dftrhyv8 FOREIGN KEY (actualizado_por) REFERENCES public.users(id);


--
-- TOC entry 5560 (class 2606 OID 51821)
-- Name: stock_ajustes fktovaekh8s88lfq00xhagsa8cm; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_ajustes
    ADD CONSTRAINT fktovaekh8s88lfq00xhagsa8cm FOREIGN KEY (almacen_id) REFERENCES public.almacenes(id);


--
-- TOC entry 5569 (class 2606 OID 76572)
-- Name: ia_documento ia_documento_aprobado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_aprobado_por_fkey FOREIGN KEY (aprobado_por) REFERENCES public.users(id);


--
-- TOC entry 5570 (class 2606 OID 76567)
-- Name: ia_documento ia_documento_autor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_autor_fkey FOREIGN KEY (autor) REFERENCES public.users(id);


--
-- TOC entry 5571 (class 2606 OID 76592)
-- Name: ia_documento ia_documento_retirado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_retirado_por_fkey FOREIGN KEY (retirado_por) REFERENCES public.users(id);


--
-- TOC entry 5572 (class 2606 OID 76562)
-- Name: ia_documento ia_documento_sede_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_documento
    ADD CONSTRAINT ia_documento_sede_id_fkey FOREIGN KEY (sede_id) REFERENCES public.sedes(id);


--
-- TOC entry 5573 (class 2606 OID 76585)
-- Name: ia_fragmento ia_fragmento_documento_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ia_fragmento
    ADD CONSTRAINT ia_fragmento_documento_fkey FOREIGN KEY (documento) REFERENCES public.ia_documento(id);


--
-- TOC entry 5567 (class 2606 OID 76541)
-- Name: lecturas_aviso lecturas_aviso_aviso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lecturas_aviso
    ADD CONSTRAINT lecturas_aviso_aviso_id_fkey FOREIGN KEY (aviso_id) REFERENCES public.notificaciones(id) ON DELETE CASCADE;


--
-- TOC entry 5568 (class 2606 OID 76546)
-- Name: lecturas_aviso lecturas_aviso_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lecturas_aviso
    ADD CONSTRAINT lecturas_aviso_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.users(id);


--
-- TOC entry 5577 (class 2606 OID 76646)
-- Name: pieza_evento pieza_evento_autor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_evento
    ADD CONSTRAINT pieza_evento_autor_fkey FOREIGN KEY (autor) REFERENCES public.users(id);


--
-- TOC entry 5578 (class 2606 OID 76641)
-- Name: pieza_evento pieza_evento_movimiento_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_evento
    ADD CONSTRAINT pieza_evento_movimiento_fkey FOREIGN KEY (movimiento) REFERENCES public.kardex_movimientos(id);


--
-- TOC entry 5579 (class 2606 OID 76636)
-- Name: pieza_evento pieza_evento_pieza_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_evento
    ADD CONSTRAINT pieza_evento_pieza_id_fkey FOREIGN KEY (pieza_id) REFERENCES public.pieza(id);


--
-- TOC entry 5574 (class 2606 OID 76604)
-- Name: pieza_formato pieza_formato_stock_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza_formato
    ADD CONSTRAINT pieza_formato_stock_id_fkey FOREIGN KEY (stock_id) REFERENCES public.stock(id);


--
-- TOC entry 5575 (class 2606 OID 76622)
-- Name: pieza pieza_padre_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza
    ADD CONSTRAINT pieza_padre_fkey FOREIGN KEY (padre) REFERENCES public.pieza(id);


--
-- TOC entry 5576 (class 2606 OID 76617)
-- Name: pieza pieza_stock_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pieza
    ADD CONSTRAINT pieza_stock_id_fkey FOREIGN KEY (stock_id) REFERENCES public.pieza_formato(stock_id);


-- Completed on 2026-12-17 14:25:55

--
-- PostgreSQL database dump complete
--

