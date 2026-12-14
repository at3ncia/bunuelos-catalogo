-- ============================================================================
-- Cartagena vuelve a manejarse en dos sedes, cada una con su contraseña,
-- sus agotados, sus pedidos y sus barrios con precio de domicilio:
--   · Cartagena · Terminal y Castellana  (la sede que ya existía, id de "Cartagena")
--   · Cartagena · Bocagrande             (se reactiva la fila que quedó apagada en 005)
-- Barranquilla sigue igual. En APEX sigue siendo una sola organización: cada punto
-- (ctg-terminal-castellana / ctg-bocagrande) apunta a su sede.
-- Además: las sedes pueden ver y cambiar el precio del domicilio de sus barrios
-- y agregar barrios nuevos (funciones sede_*_barrios).
-- Ejecutar después de 016. Se puede ejecutar más de una vez.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── 1. Sedes ────────────────────────────────────────────────────────────────

-- La sede que hoy se llama "Cartagena" pasa a ser Terminal y Castellana
update sedes
   set nombre = 'Cartagena · Terminal y Castellana',
       direccion = 'Terminal de transporte y Castellana',
       whatsapp = '573013416503',
       activa = true
 where ciudad = 'Cartagena' and nombre in ('Cartagena', 'Cartagena · Terminal', 'Cartagena · Terminal y Castellana');

-- Bocagrande: se reactiva la fila apagada; si no existe, se crea.
-- Su contraseña se pone desde /admin → Ajustes → Contraseñas de sede.
update sedes
   set direccion = 'Bocagrande, Cra 2 Calle 4', whatsapp = '573226768027', activa = true
 where nombre = 'Cartagena · Bocagrande';

insert into sedes (nombre, ciudad, direccion, whatsapp, clave_hash, activa)
select 'Cartagena · Bocagrande', 'Cartagena', 'Bocagrande, Cra 2 Calle 4', '573226768027',
       crypt(encode(gen_random_bytes(18), 'hex'), gen_salt('bf')), true
 where not exists (select 1 from sedes where nombre = 'Cartagena · Bocagrande');

-- Castellana como sede aparte sigue apagada (la atiende Terminal)
update sedes set activa = false where nombre = 'Cartagena · Castellana';

-- ── 2. Puntos de pedido → su sede ───────────────────────────────────────────

update puntos_pedido
   set sede_id = (select id from sedes where nombre = 'Cartagena · Bocagrande')
 where id = 'ctg-bocagrande';

update puntos_pedido
   set sede_id = (select id from sedes where nombre = 'Cartagena · Terminal y Castellana')
 where id = 'ctg-terminal-castellana';

-- Pedidos anteriores de Bocagrande quedan en su sede
update pedidos
   set sede_id = (select id from sedes where nombre = 'Cartagena · Bocagrande')
 where punto_id = 'ctg-bocagrande'
   and sede_id is distinct from (select id from sedes where nombre = 'Cartagena · Bocagrande');

-- ── 3. Agotados: Bocagrande arranca con lo mismo que Terminal hoy ────────────

insert into sede_productos (sede_id, producto_id, disponible)
select (select id from sedes where nombre = 'Cartagena · Bocagrande'), sp.producto_id, sp.disponible
  from sede_productos sp
 where sp.sede_id = (select id from sedes where nombre = 'Cartagena · Terminal y Castellana')
on conflict (sede_id, producto_id) do nothing;

-- ── 4. Barrios de Cartagena en las dos sedes ────────────────────────────────
-- Sin precio = "por confirmar" (el cliente igual puede pedir). Cada sede pone
-- sus precios en /sede → Domicilios (o el dueño en /admin → Domicilios).
-- No se tocan barrios que ya existen ni sus precios.

create or replace function slug_barrio(t text) returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(translate(t, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')), '[^a-z0-9]+', '-', 'g'));
$$;

with lista(nombre) as (values
  ('Bocagrande'),('Castillogrande'),('El Laguito'),('Centro Histórico'),('San Diego'),('Getsemaní'),('La Matuna'),
  ('Manga'),('Pie de la Popa'),('Pie del Cerro'),('Crespo'),('Marbella'),('El Cabrero'),('Torices'),('Daniel Lemaitre'),
  ('Canapote'),('Santa María'),('Lo Amador'),('Espinal'),('Bruselas'),('Amberes'),('España'),('Barrio Chino'),
  ('Martínez Martelo'),('Alcibia'),('El Bosque'),('Nuevo Bosque'),('Alto Bosque'),('Los Alpes'),('Zaragocilla'),
  ('Escallón Villa'),('La Castellana'),('Los Ángeles'),('El Prado'),('Las Gaviotas'),('Chiquinquirá'),('Olaya Herrera'),
  ('El Recreo'),('Los Ejecutivos'),('Los Calamares'),('Santa Lucía'),('El Socorro'),('Blas de Lezo'),('San Fernando'),
  ('Ternera'),('La Plazuela'),('Villa Sandra'),('La Concepción'),('Las Delicias'),('Paraguay'),('La Boquilla'),
  ('Crespito'),('Cielo Mar'),('Armenia'),('Anita'),('Antonio José de Sucre'),('Bellavista'),('Boston'),('Camagüey'),
  ('Campestre'),('Ceballos'),('Chapacua'),('Ciudadela 2000'),('Ciudad del Bicentenario'),('Colombiatón'),('Cordialidad'),
  ('El Country'),('El Educador'),('El Milagro'),('El Pozón'),('El Rubí'),('Fredonia'),('Henequén'),('Jardines de San Pablo'),
  ('Junín'),('La Esperanza'),('La Candelaria'),('La Consolata'),('La María'),('Las Brisas'),('Los Caracoles'),('Los Corales'),
  ('Los Jardines'),('Los Cerros'),('Manzanillo del Mar'),('María Auxiliadora'),('Nariño'),('Nuevo Porvenir'),('Nueve de Abril'),
  ('Petares'),('Providencia'),('República de Chile'),('República del Caribe'),('República de Venezuela'),('San Francisco'),
  ('San José de los Campanos'),('San Pedro'),('San Pedro Mártir'),('Santa Clara'),('Santa Mónica'),('Simón Bolívar'),
  ('Tacarigua'),('Tesca'),('Trece de Junio'),('Villa Grande de Indias'),('Villa Olímpica'),('Villa Rosita'),
  ('Villas de Aranjuez'),('Zapatero'),('Serena del Mar'),('Barcelona de Indias'),('Puerta de Hierro'),('Plan 400'),
  ('Pedro Salazar'),('Los Almendros'),('Los Comuneros'),('Los Laureles'),('El Carmen'),('Altos de San Isidro'),
  ('Mamonal'),('Bosquecito'),('El Líbano'),('Rafael Núñez'),('Piedra de Bolívar'),('Las Américas')
),
destinos(sede_id, prefijo) as (
  select id, case when nombre = 'Cartagena · Bocagrande' then 'boc' else 'car' end
    from sedes where ciudad = 'Cartagena' and activa
)
insert into barrios (id, sede_id, nombre, precio)
select d.prefijo || '-' || slug_barrio(l.nombre), d.sede_id, l.nombre, null
  from lista l cross join destinos d
 where not exists (select 1 from barrios b where b.sede_id = d.sede_id and slug_barrio(b.nombre) = slug_barrio(l.nombre))
on conflict (id) do nothing;

-- ── 5. Las sedes manejan sus barrios y precios de domicilio ─────────────────

create or replace function sede_listar_barrios(p_sede int, p_clave text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare r json;
begin
  r := login_sede(p_sede, p_clave);
  if not (r->>'ok')::boolean then return r; end if;
  return json_build_object('ok', true, 'barrios',
    coalesce((select json_agg(b order by b.nombre) from barrios b where b.sede_id = p_sede), '[]'::json));
end $$;

-- Guarda cambios de la sede: precio, mostrar/ocultar y barrios nuevos.
-- Solo toca barrios de SU sede (los de otra sede se ignoran). No borra.
create or replace function sede_guardar_barrios(p_sede int, p_clave text, lista jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare r json;
begin
  r := login_sede(p_sede, p_clave);
  if not (r->>'ok')::boolean then return r; end if;
  insert into barrios (id, sede_id, nombre, precio, activo)
  select left(b->>'id', 80), p_sede, left(trim(b->>'nombre'), 80),
         case when nullif(b->>'precio', '') is null then null else least(greatest((b->>'precio')::int, 0), 200000) end,
         coalesce((b->>'activo')::boolean, true)
    from jsonb_array_elements(lista) b
   where coalesce(trim(b->>'nombre'), '') <> ''
     and coalesce(b->>'id', '') <> ''
     and not exists (select 1 from barrios x where x.id = b->>'id' and x.sede_id <> p_sede)
  on conflict (id) do update set
    nombre = excluded.nombre, precio = excluded.precio, activo = excluded.activo
    where barrios.sede_id = p_sede;
  return json_build_object('ok', true);
end $$;

grant execute on function sede_listar_barrios(int, text) to anon, authenticated;
grant execute on function sede_guardar_barrios(int, text, jsonb) to anon, authenticated;

-- Verificación: deben quedar 3 sedes activas y cada punto en su sede
select s.id, s.nombre, s.activa, (select count(*) from barrios b where b.sede_id = s.id) as barrios,
       (select string_agg(p.id, ', ') from puntos_pedido p where p.sede_id = s.id) as puntos
  from sedes s order by s.id;
