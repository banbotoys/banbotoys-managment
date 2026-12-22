-- =====================================================================
-- Stock Banbo UA · Esquema de la base de datos (Supabase / Postgres)
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Se puede ejecutar más de una vez: no borra datos.
--
-- Seguridad:
--   · Las tablas tienen RLS activado y NINGUNA política: la clave pública
--     (publishable / anon) no puede leer ni escribir nada.
--   · Solo el rol service_role (la "secret key", que vive en Vercel) y tú,
--     desde el panel de Supabase, podéis tocar los datos.
-- =====================================================================

-- 1. TABLAS -----------------------------------------------------------

-- Una sola fila. "rev" sube con cada cambio: la app pide «lo nuevo desde rev».
-- "epoca" sube cuando se borran filas: la app vuelve a cargar todo.
create table if not exists public.sbua_estado (
  id    smallint primary key default 1 check (id = 1),
  rev   bigint not null default 0,
  epoca bigint not null default 1
);
insert into public.sbua_estado (id) values (1) on conflict (id) do nothing;

-- Enlaces de acceso. Cada fila es un enlace: https://TU-DOMINIO/?k=TOKEN
-- Para dar acceso: inserta una fila con el nombre de la persona.
-- Para quitarlo: pon activo = false (o borra la fila).
create table if not exists public.accesos (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null check (length(btrim(nombre)) between 1 and 80),
  token      text not null unique
             default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
             check (token ~ '^[A-Za-z0-9]{32,128}$'),
  activo     boolean not null default true,
  creado     timestamptz not null default now(),
  ultimo_uso timestamptz
);

create table if not exists public.productos (
  id          text primary key check (id ~ '^[A-Z0-9_.~:@+-]{1,60}$'),  -- SKU en mayúsculas y sin espacios
  sku         text not null check (length(sku) between 1 and 60),
  nombre_es   text not null default '',
  nombre_uk   text not null default '',
  categoria   text not null default '',
  uds_caja    integer not null default 0 check (uds_caja >= 0),
  minimo      integer not null default 0 check (minimo >= 0),
  rev         bigint not null default 0,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- Cada fila es una línea de una entrada o de una salida.
-- El stock de un producto = entradas − salidas de las filas con anulado = false.
create table if not exists public.movimientos (
  id            text primary key check (id ~ '^[A-Za-z0-9_.~:@+-]{1,80}$'),
  tipo          text not null check (tipo in ('entrada', 'salida')),
  producto_id   text not null references public.productos (id) on update cascade,
  sku           text not null,
  cantidad      integer not null check (cantidad > 0 and cantidad <= 1000000),
  referencia    text not null default '',          -- BTUA0001 (venta) / SBTUA0001 (entrada)
  fecha         timestamptz not null default now(),
  solo_fecha    boolean not null default false,    -- true: fecha puesta a mano (sin hora)
  registrado    timestamptz,                       -- cuándo se registró, si la fecha se puso a mano
  cliente       text not null default '',          -- cliente / destino (salida) o proveedor / origen (entrada)
  telefono      text not null default '',
  punto_entrega text not null default '',
  transporte    text not null default '',
  tracking      text not null default '',
  motivo        smallint not null default 0 check (motivo between 0 and 20),
  documento     text not null default '',
  nota          text not null default '',
  usuario       text not null default '',          -- quién lo registró (nombre del enlace)
  origen        text not null default '',          -- de dónde vino el dato (importaciones)
  po            integer,
  pedido_prom   text not null default '',
  envio_el      timestamptz,
  envio_por     text not null default '',
  envio_origen  text not null default '',
  anulado       boolean not null default false,
  anulado_el    timestamptz,
  anulado_por   text not null default '',
  op            text,                              -- identificador del guardado (evita duplicados si se reintenta)
  rev           bigint not null default 0,
  actualizado   timestamptz not null default now()
);
create index if not exists movimientos_rev_idx      on public.movimientos (rev);
create index if not exists movimientos_producto_idx on public.movimientos (producto_id);
create index if not exists movimientos_ref_idx      on public.movimientos (referencia);
create index if not exists movimientos_op_idx       on public.movimientos (op);
create index if not exists productos_rev_idx        on public.productos (rev);

-- Último número usado de cada serie de referencias.
create table if not exists public.sbua_contadores (
  prefijo text primary key,
  n       integer not null default 0
);
insert into public.sbua_contadores (prefijo) values ('BTUA'), ('SBTUA') on conflict (prefijo) do nothing;

-- 2. AVISO DE CAMBIOS -------------------------------------------------

create or replace function public.sbua_tocar() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  update public.sbua_estado set rev = rev + 1 where id = 1 returning rev into new.rev;
  new.actualizado := now();
  return new;
end $$;

create or replace function public.sbua_borrado() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  update public.sbua_estado set epoca = epoca + 1, rev = rev + 1 where id = 1;
  return null;
end $$;

drop trigger if exists sbua_tocar on public.productos;
create trigger sbua_tocar before insert or update on public.productos
  for each row execute function public.sbua_tocar();
drop trigger if exists sbua_tocar on public.movimientos;
create trigger sbua_tocar before insert or update on public.movimientos
  for each row execute function public.sbua_tocar();

drop trigger if exists sbua_borrado on public.productos;
create trigger sbua_borrado after delete on public.productos
  for each statement execute function public.sbua_borrado();
drop trigger if exists sbua_borrado on public.movimientos;
create trigger sbua_borrado after delete on public.movimientos
  for each statement execute function public.sbua_borrado();
drop trigger if exists sbua_vaciado on public.productos;
create trigger sbua_vaciado after truncate on public.productos
  for each statement execute function public.sbua_borrado();
drop trigger if exists sbua_vaciado on public.movimientos;
create trigger sbua_vaciado after truncate on public.movimientos
  for each statement execute function public.sbua_borrado();

-- 3. FUNCIONES QUE USA LA APP (solo desde el servidor) ----------------

-- ¿Vale esta clave de enlace? Devuelve {id, nombre} o null.
create or replace function public.sbua_acceso(p_token text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare a record;
begin
  select id, nombre, ultimo_uso into a from public.accesos where token = p_token and activo;
  if not found then return null; end if;
  if a.ultimo_uso is null or a.ultimo_uso < now() - interval '1 hour' then
    update public.accesos set ultimo_uso = now() where id = a.id;
  end if;
  return jsonb_build_object('id', a.id, 'nombre', a.nombre);
end $$;

-- Cambios desde la revisión p_desde. Si la época no coincide, devuelve todo.
create or replace function public.sbua_sync(p_desde bigint, p_epoca bigint) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  e record;
  v_desde bigint := greatest(coalesce(p_desde, 0), 0);
  v_completo boolean := false;
  v_hasta bigint;
  v_mas boolean := false;
  v_lim constant integer := 3000;
  v_p jsonb;
  v_m jsonb;
begin
  select rev, epoca into e from public.sbua_estado where id = 1;
  if p_epoca is distinct from e.epoca then v_desde := 0; v_completo := true; end if;
  if not v_completo and v_desde >= e.rev then
    return jsonb_build_object('rev', e.rev, 'epoca', e.epoca);
  end if;
  select max(rev) into v_hasta from (
    select rev from (
      select rev from public.productos where rev > v_desde
      union all
      select rev from public.movimientos where rev > v_desde
    ) u order by rev limit v_lim
  ) x;
  if v_hasta is null then
    v_hasta := e.rev;
  else
    v_mas := exists (select 1 from public.productos where rev > v_hasta)
          or exists (select 1 from public.movimientos where rev > v_hasta);
  end if;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.rev), '[]'::jsonb) into v_p
    from public.productos t where t.rev > v_desde and t.rev <= v_hasta;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.rev), '[]'::jsonb) into v_m
    from public.movimientos t where t.rev > v_desde and t.rev <= v_hasta;
  return jsonb_build_object(
    'rev', case when v_mas then v_hasta else greatest(e.rev, v_hasta) end,
    'epoca', e.epoca, 'completo', v_completo, 'mas', v_mas,
    'productos', v_p, 'movimientos', v_m);
end $$;

-- Crea todas las líneas de una entrada o salida en una sola operación.
-- Si p.auto = true, toma el siguiente número de la serie (BTUA / SBTUA).
create or replace function public.sbua_crear_movimiento(p jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_tipo  text := p->>'tipo';
  v_op    text := nullif(p->>'op', '');
  v_auto  boolean := coalesce((p->>'auto')::boolean, false);
  v_manual boolean := coalesce((p->>'solo_fecha')::boolean, false);
  v_pre   text;
  v_n     integer;
  v_ref   text := '';
  v_base  text;
  v_fecha timestamptz;
  v_total integer := jsonb_array_length(coalesce(p->'lineas', '[]'::jsonb));
  v_i     integer := 0;
  v_id    text;
  v_ids   text[] := '{}';
  v_sku   text;
  l       jsonb;
begin
  if v_tipo not in ('entrada', 'salida') then raise exception 'tipo no válido'; end if;
  if v_total < 1 or v_total > 200 then raise exception 'número de líneas no válido'; end if;
  if coalesce(p->>'sello', '') !~ '^[0-9]{6}$' then raise exception 'sello no válido'; end if;

  -- mismo guardado enviado dos veces (reintento): devuelve lo que ya se creó
  if v_op is not null and exists (select 1 from public.movimientos where op = v_op) then
    return (select jsonb_build_object('repetido', true, 'ref', max(m.referencia),
                   'movimientos', jsonb_agg(to_jsonb(m) order by m.fecha))
            from public.movimientos m where m.op = v_op);
  end if;

  v_fecha := case when v_manual then (p->>'fecha')::timestamptz else clock_timestamp() end;
  if v_fecha is null then raise exception 'fecha no válida'; end if;
  v_pre := case when v_tipo = 'entrada' then 'SBTUA' else 'BTUA' end;

  if v_auto then
    update public.sbua_contadores c
       set n = greatest(c.n, coalesce((
               select max(substring(m.referencia from length(v_pre) + 1)::integer)
                 from public.movimientos m
                where m.referencia ~ ('^' || v_pre || '[0-9]{1,9}$')), 0)) + 1
     where c.prefijo = v_pre
     returning c.n into v_n;
    if v_n is null then raise exception 'falta el contador %', v_pre; end if;
    v_ref  := v_pre || lpad(v_n::text, 4, '0');
    v_base := case when v_tipo = 'entrada' then 'ENT-' else 'SAL-' end || (p->>'sello') || '-' || v_ref;
  else
    v_base := case when v_tipo = 'entrada' then 'ENT-' else 'SAL-' end || (p->>'sello') || '-'
              || to_char(clock_timestamp() at time zone 'UTC', 'HH24MISS') || '-'
              || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
  end if;

  for l in select * from jsonb_array_elements(p->'lineas') loop
    v_i := v_i + 1;
    select sku into v_sku from public.productos where id = l->>'pid';
    if not found then raise exception 'producto desconocido: %', l->>'pid'; end if;
    v_id := v_base || case when v_total > 1 then '-' || v_i else '' end;
    insert into public.movimientos
      (id, tipo, producto_id, sku, cantidad, referencia, fecha, solo_fecha, registrado,
       cliente, telefono, punto_entrega, transporte, tracking, motivo, documento, nota, usuario, op)
    values
      (v_id, v_tipo, l->>'pid', v_sku, (l->>'cantidad')::integer, v_ref,
       v_fecha + (v_i - 1) * interval '1 millisecond', v_manual,
       case when v_manual then clock_timestamp() else null end,
       coalesce(p->>'cliente', ''), coalesce(p->>'telefono', ''), coalesce(p->>'punto_entrega', ''),
       coalesce(p->>'transporte', ''), coalesce(p->>'tracking', ''), coalesce((p->>'motivo')::smallint, 0),
       coalesce(p->>'documento', ''), coalesce(p->>'nota', ''), coalesce(p->>'usuario', ''), v_op);
    v_ids := v_ids || v_id;
  end loop;

  return (select jsonb_build_object('repetido', false, 'ref', v_ref,
                 'movimientos', jsonb_agg(to_jsonb(m) order by m.fecha))
          from public.movimientos m where m.id = any (v_ids));
end $$;

-- Anular no borra: marca la línea. Devuelve la fila (o null si no existe).
create or replace function public.sbua_anular(p_id text, p_usuario text) returns jsonb
language plpgsql security invoker set search_path = public as $$
begin
  update public.movimientos
     set anulado = true, anulado_el = now(), anulado_por = coalesce(p_usuario, '')
   where id = p_id and not anulado;
  return (select to_jsonb(m) from public.movimientos m where m.id = p_id);
end $$;

-- Transporte y tracking de un pedido: se guarda en todas las líneas de la misma referencia.
create or replace function public.sbua_envio(p_id text, p_transporte text, p_tracking text, p_usuario text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare m record;
begin
  select id, tipo, referencia into m from public.movimientos where id = p_id;
  if not found then return null; end if;
  update public.movimientos x
     set transporte = coalesce(p_transporte, ''), tracking = coalesce(p_tracking, ''),
         envio_el = now(), envio_por = coalesce(p_usuario, ''), envio_origen = ''
   where x.id = m.id
      or (m.referencia <> '' and x.tipo = 'salida' and m.tipo = 'salida' and x.referencia = m.referencia);
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.fecha), '[]'::jsonb)
            from public.movimientos x
           where x.id = m.id
              or (m.referencia <> '' and x.tipo = 'salida' and m.tipo = 'salida' and x.referencia = m.referencia));
end $$;

-- Crea o actualiza un producto (el stock no cambia).
create or replace function public.sbua_guardar_producto(p jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare r public.productos;
begin
  insert into public.productos (id, sku, nombre_es, nombre_uk, categoria, uds_caja, minimo)
  values (p->>'id', p->>'sku', coalesce(p->>'nombre_es', ''), coalesce(p->>'nombre_uk', ''),
          coalesce(p->>'categoria', ''), coalesce((p->>'uds_caja')::integer, 0), coalesce((p->>'minimo')::integer, 0))
  on conflict (id) do update
     set sku = excluded.sku, nombre_es = excluded.nombre_es, nombre_uk = excluded.nombre_uk,
         categoria = excluded.categoria, uds_caja = excluded.uds_caja, minimo = excluded.minimo
  returning * into r;
  return to_jsonb(r);
end $$;

-- 4. VISTA DE AYUDA PARA EL PANEL DE SUPABASE --------------------------

create or replace view public.stock_actual with (security_invoker = true) as
select p.id, p.sku, p.nombre_es, p.categoria,
       coalesce(sum(case when m.tipo = 'entrada' then m.cantidad else -m.cantidad end)
                filter (where m.id is not null and not m.anulado), 0)::integer as stock,
       p.minimo
  from public.productos p
  left join public.movimientos m on m.producto_id = p.id
 group by p.id;

-- 5. SEGURIDAD --------------------------------------------------------

alter table public.sbua_estado     enable row level security;
alter table public.accesos         enable row level security;
alter table public.productos       enable row level security;
alter table public.movimientos     enable row level security;
alter table public.sbua_contadores enable row level security;

-- Nada para la clave pública ni para usuarios de Supabase Auth.
revoke all on table public.sbua_estado, public.accesos, public.productos, public.movimientos,
              public.sbua_contadores, public.stock_actual from anon, authenticated;
-- Lo justo para el servidor (secret key = rol service_role).
grant select, insert, update, delete on table public.sbua_estado, public.accesos, public.productos,
              public.movimientos, public.sbua_contadores to service_role;
grant select on table public.stock_actual to service_role;

revoke execute on function public.sbua_tocar(), public.sbua_borrado(),
       public.sbua_acceso(text), public.sbua_sync(bigint, bigint), public.sbua_crear_movimiento(jsonb),
       public.sbua_anular(text, text), public.sbua_envio(text, text, text, text),
       public.sbua_guardar_producto(jsonb) from public, anon, authenticated;
grant execute on function public.sbua_tocar(), public.sbua_borrado(),
       public.sbua_acceso(text), public.sbua_sync(bigint, bigint), public.sbua_crear_movimiento(jsonb),
       public.sbua_anular(text, text), public.sbua_envio(text, text, text, text),
       public.sbua_guardar_producto(jsonb) to service_role;

-- 6. PRIMER ENLACE ----------------------------------------------------
-- Crea un enlace si todavía no hay ninguno. Después mira la tabla "accesos":
-- la columna "token" es la clave. Tu enlace es  https://TU-DOMINIO/?k=TOKEN
insert into public.accesos (nombre)
select 'Ruslan' where not exists (select 1 from public.accesos);

-- Para que la API de Supabase vea las funciones nuevas sin esperar.
notify pgrst, 'reload schema';
