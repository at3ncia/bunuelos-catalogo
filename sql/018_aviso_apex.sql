-- 018 · Avisar a APEX (WhatsApp) cuando la sede confirma o cancela un pedido.
-- Confirmado → APEX pasa el chat a 🛵 y le escribe al cliente.
-- Cancelado  → APEX pasa el chat a 🙋 Ayuda humana.
-- La URL del webhook de cada sede es secreta: se guarda en sedes.apex_webhook
-- (no sale en la vista pública) y se pone a mano, nunca en el repositorio.
-- Si el aviso falla, el pedido se confirma igual (nunca bloquea).

alter table sedes add column if not exists apex_webhook text;

do $$ begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net no disponible: el aviso a APEX queda apagado';
end $$;

create or replace function avisar_apex() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_url text;
  v_tel text;
begin
  if new.estado = old.estado or new.estado not in ('confirmado', 'cancelado') then
    return new;
  end if;
  if to_regproc('net.http_post') is null then
    return new;
  end if;
  select apex_webhook into v_url from sedes where id = new.sede_id;
  if coalesce(v_url, '') = '' then
    return new;
  end if;
  v_tel := coalesce(new.telefono, telefono_de_cliente(new.cliente));
  begin
    execute 'select net.http_post(url := $1, body := $2)'
      using v_url, jsonb_build_object(
        'codigo', new.codigo, 'estado', new.estado, 'telefono', v_tel,
        'total', new.total, 'sede', new.sede_id);
  exception when others then
    raise notice 'aviso a APEX falló: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists pedidos_avisar_apex on pedidos;
create trigger pedidos_avisar_apex after update of estado on pedidos
  for each row execute function avisar_apex();
