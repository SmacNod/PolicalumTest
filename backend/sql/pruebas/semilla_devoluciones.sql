-- Semilla optativa para depuración MANUAL local. Ejecutar con:
-- psql -v base_prueba=ERPpoli -f sql/pruebas/semilla_devoluciones.sql
-- Solo agrega productos/clientes marcados QA y el stock inicial con su kardex.
\set ON_ERROR_STOP on
BEGIN;
SELECT set_config('policalum.base_prueba', :'base_prueba', true);
DO $$
BEGIN
    IF current_database() <> current_setting('policalum.base_prueba')
       OR inet_server_addr() IS NULL OR NOT (inet_server_addr() <<= inet '127.0.0.0/8' OR inet_server_addr() = inet '::1') THEN
        RAISE EXCEPTION 'La semilla solo se ejecuta en la base local explícitamente indicada';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM almacenes a JOIN sedes s ON s.id=a.sede_id WHERE a.activo AND s.activa) THEN
        RAISE EXCEPTION 'Se requiere un almacén activo';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM users u JOIN roles r ON r.id=u.role_id WHERE u.activo AND r.nombre='ROLE_ADMIN') THEN
        RAISE EXCEPTION 'Se requiere un administrador activo para identificar la apertura de stock';
    END IF;
END $$;

INSERT INTO categorias(id,nombre,slug,activa)
SELECT gen_random_uuid(), 'QA Fiscal - catálogo de prueba', 'qa-fiscal-devoluciones', true
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE slug='qa-fiscal-devoluciones');

INSERT INTO clientes(id,nombre,tipo_documento,numero_documento,direccion,activo,created_at)
SELECT gen_random_uuid(), c.nombre,c.tipo,c.numero,'Dirección de prueba - Trujillo',true,now()
FROM (VALUES ('QA Fiscal - Cliente empresa 01','RUC','20608762818'),
             ('QA Fiscal - Cliente empresa 02','RUC','20609286696'),
             ('QA Fiscal - Cliente particular 01','DNI','12345678'),
             ('QA Fiscal - Cliente particular 02','DNI','87654321')) c(nombre,tipo,numero)
WHERE NOT EXISTS (SELECT 1 FROM clientes e WHERE e.numero_documento=c.numero AND e.tipo_documento=c.tipo);

WITH nuevos AS (
    INSERT INTO productos (id, codigo_sku, nombre, descripcion, tipo, precio_compra, precio_venta_base,
        unidad, es_fraccionable, activo, incluye_igv, tipo_afectacion, categoria_id, created_at,
        destacado, oferta, oferta_manual, permite_stock_negativo, visible_catalogo, disponible_venta)
    SELECT gen_random_uuid(), 'QA-FISCAL-' || lpad(n::text, 3, '0'),
        'QA Fiscal - ' ||
        CASE WHEN n <= 20 THEN 'Plancha alveolar ' || (ARRAY['4mm','6mm','8mm','10mm','16mm'])[((n-1)%5)+1]
            || ' ' || (ARRAY['transparente','bronce','opal','azul'])[((n-1)/5)+1]
            WHEN n <= 40 THEN 'Perfil de aluminio ' || (ARRAY['H','U','L','T','esquinero'])[((n-21)%5)+1] || ' variante ' || ((n-21)/5+1)
            ELSE 'Accesorio ' || (ARRAY['Tornillo','Arandela','Cinta','Sellador','Anclaje'])[((n-41)%5)+1] || ' modelo ' || ((n-41)/5+1) END,
        'Producto de prueba para adelantos y devoluciones. Uso local.',
        'FISICO', round((12 + n * 4.31)::numeric,2), round((19 + n * 6.73)::numeric,2),
        CASE WHEN n <= 20 THEN 'PLANCHA' WHEN n <= 40 THEN 'M' ELSE 'UNID' END,
        false,true,true,'10',c.id,now(),false,false,false,false,false,true
    FROM generate_series(1,60) g(n)
    CROSS JOIN categorias c
    WHERE c.slug='qa-fiscal-devoluciones'
      AND NOT EXISTS (SELECT 1 FROM productos p WHERE p.codigo_sku='QA-FISCAL-' || lpad(n::text,3,'0'))
    RETURNING id, codigo_sku, precio_compra, precio_venta_base, unidad
), destino AS (
    SELECT a.id FROM almacenes a JOIN sedes s ON s.id=a.sede_id
    WHERE a.activo AND s.activa ORDER BY a.nombre,a.id LIMIT 1
), stock_nuevo AS (
    INSERT INTO stock(id,producto_id,almacen_id,cantidad,stock_minimo,punto_reposicion,stock_maximo,control_piezas,updated_at)
    SELECT gen_random_uuid(),n.id,d.id,50+(right(n.codigo_sku,3)::int%20),5,10,100,false,now()
    FROM nuevos n CROSS JOIN destino d
    RETURNING producto_id,almacen_id,cantidad
)
INSERT INTO kardex_movimientos(id,producto_id,almacen_id,tipo_referencia,tipo_movimiento,cantidad_movida,stock_resultante,
    costo_unitario,precio_venta,factor_historico,presentacion_historica,cantidad_comercial,user_id,observacion,created_at)
SELECT gen_random_uuid(),s.producto_id,s.almacen_id,'AJUSTE','ENTRADA',s.cantidad,s.cantidad,
    n.precio_compra,n.precio_venta_base,1,n.unidad,s.cantidad,
    (SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE u.activo AND r.nombre='ROLE_ADMIN' ORDER BY u.id LIMIT 1),
    'QA Fiscal - apertura de inventario para pruebas locales',now()
FROM stock_nuevo s JOIN nuevos n ON n.id=s.producto_id;
COMMIT;

SELECT count(*) AS productos_prueba FROM productos WHERE codigo_sku LIKE 'QA-FISCAL-%';
SELECT count(*) AS clientes_prueba FROM clientes WHERE nombre LIKE 'QA Fiscal - Cliente%';
SELECT count(*) AS movimientos_apertura FROM kardex_movimientos WHERE observacion='QA Fiscal - apertura de inventario para pruebas locales';
