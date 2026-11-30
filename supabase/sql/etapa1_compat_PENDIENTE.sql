-- Ascenso · Etapa 1b · Compatibilidad del modelo de frecuencia (PREPARADO, NO APLICADO)
-- Se aplica solo con autorización expresa, junto con b2b3_avisos_PENDIENTE.sql (requiere app.rx_freq) y el cliente v79.
-- Revisado contra el código de producción leído el 29-11-2026 (solo lectura): pro_assign, save_state_v2, share_mine.
--
-- Hallazgos de la lectura de producción:
--   * pro_assign guarda p_items tal cual: conserva «freq» y cualquier campo nuevo. No valida «freq».
--   * pro_assign rechaza «days» vacío (exige 1 a 7 valores 0-6) y limita el texto total a 6000 caracteres.
--   * share_mine entrega la pauta tal cual: un cliente v78 ignora «freq» y muestra «Todos los días» en lo que no tiene «days».
--   * save_state_v2 guarda el estado completo del paciente; un cliente v78 que fusiona por conflicto descarta claves que no
--     conoce (rxRun, rxRunDel) y, al guardar, las borraría.
-- Esta preparación: valida «freq», sube el límite a 9000, impide que un editor v78 sobrescriba una pauta con «freq»,
-- conserva rxRun/rxRunDel si un cliente antiguo guarda sin ellos, y adapta la pauta solo para clientes v78 (share_mine),
-- mientras v79 la recibe sin adaptar (share_mine_v2).

create or replace function app.rx_freq_ok(f jsonb) returns boolean
language plpgsql immutable set search_path to '' as $$
declare k text := f->>'k'; n int; h int; mx int; e int;
begin
  if jsonb_typeof(f) is distinct from 'object' then return false; end if;
  if f ? 'start' and coalesce(f->>'start', '') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
  -- «since»: desde qué día rige la frecuencia (la pone el editor v79 al confirmarla o cambiarla; solo la usa la adherencia).
  if f ? 'since' and coalesce(f->>'since', '') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
  if k = 'daily' or k = 'days' then
    if coalesce(f->>'n', '1') !~ '^\d{1,2}$' then return false; end if; n := coalesce((f->>'n')::int, 1);
    if n not between 1 and 12 then return false; end if;
    if f ? 'h' then if coalesce(f->>'h', '') !~ '^\d{1,2}$' then return false; end if; h := (f->>'h')::int;
      if h not between 1 and 23 or 24 % h <> 0 or 24 / h <> n then return false; end if; end if;
    if k = 'days' then
      return jsonb_typeof(f->'d') = 'array' and jsonb_array_length(f->'d') between 1 and 7
         and not exists(select 1 from jsonb_array_elements(f->'d') x where x::text !~ '^[0-6]$');
    end if;
    return true;
  elsif k = 'week' then
    if coalesce(f->>'n', '') !~ '^\d{1,2}$' or coalesce(f->>'max', '0') !~ '^\d{1,2}$' then return false; end if;
    n := (f->>'n')::int; mx := coalesce((f->>'max')::int, 0);
    return n between 1 and 50 and (mx = 0 or (mx > n and mx <= 50));
  elsif k = 'alt' or k = 'susp' then return true;
  elsif k = 'every' then
    if coalesce(f->>'e', '') !~ '^\d{1,2}$' then return false; end if; e := (f->>'e')::int; return e between 2 and 60;
  elsif k = 'custom' then return length(coalesce(f->>'t', '')) between 3 and 80;
  end if;
  return false;
end $$;

-- Igual que la versión de producción leída el 29-11, con tres cambios marcados «Etapa 1b».
create or replace function public.pro_assign(p_share bigint, p_items jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); v_email text; v_n int; v_bad int; v_load int;
begin
  if v_uid is null then raise exception 'NO_AUTH'; end if;
  select lower(email) into v_email from auth.users where id = v_uid and email_confirmed_at is not null;
  if v_email is null then return jsonb_build_object('ok', false, 'msg', 'Confirma tu correo antes de indicar ejercicios.'); end if;
  if not exists(select 1 from public.pro_emails pe where pe.email = v_email) then
    return jsonb_build_object('ok', false, 'msg', 'Solo un profesional registrado en Ascenso puede indicar ejercicios.');
  end if;
  -- Etapa 1b: 9000 en vez de 6000 (la frecuencia agrega texto por ejercicio).
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 12 or length(p_items::text) > 9000 then
    return jsonb_build_object('ok', false, 'msg', 'Máximo 12 ejercicios por paciente.'); end if;
  -- Etapa 1b: un editor antiguo (sin «freq») no puede sobrescribir una pauta que ya usa frecuencias.
  if exists(select 1 from public.shares s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.rx) = 'array' then s.rx else '[]'::jsonb end) x
            where s.id = p_share and x.value ? 'freq')
     and exists(select 1 from jsonb_array_elements(p_items) e where not (e.value ? 'freq')) then
    return jsonb_build_object('ok', false, 'msg', 'Esta pauta usa la frecuencia de la versión nueva de Ascenso. Cierra y vuelve a abrir la app para actualizarla y poder editarla.');
  end if;
  select count(*) into v_bad from jsonb_array_elements(p_items) e
   where jsonb_typeof(e.value) <> 'object'
      or coalesce(e.value->>'ex','') !~ '^[a-z0-9_]{0,40}$'
      or length(coalesce(e.value->>'name','')) > 60 or length(coalesce(e.value->>'dose','')) > 40 or length(trim(coalesce(e.value->>'dose',''))) < 2
      or length(coalesce(e.value->>'note','')) > 200
      or length(coalesce(e.value->>'c0','')) > 20
      or (e.value ? 'lock' and jsonb_typeof(e.value->'lock') <> 'boolean')
      or (e.value ? 'days' and (jsonb_typeof(e.value->'days') <> 'array' or jsonb_array_length(e.value->'days') not between 1 and 7
          or exists(select 1 from jsonb_array_elements(e.value->'days') dd where dd.value::text !~ '^[0-6]$')))
      -- Etapa 1b: «freq» con forma válida.
      or (e.value ? 'freq' and not app.rx_freq_ok(e.value->'freq'))
      or (coalesce(e.value->>'ex','') = '' and length(trim(coalesce(e.value->>'name',''))) < 3);
  if v_bad > 0 then return jsonb_build_object('ok', false, 'msg', 'Revisa los ejercicios: cada uno necesita nombre y dosis (series, repeticiones o tiempo), con textos cortos.'); end if;
  select count(*) into v_load from jsonb_array_elements(p_items) e
   where e.value->>'ex' in ('res_baston','res_muletas','res_calibrar_carga','res_postura_muletas','res_transfer_muletas','res_giro_muletas','sc_marcha_sin_apoyo')
     and length(trim(coalesce(e.value->>'note',''))) < 5;
  if v_load > 0 then return jsonb_build_object('ok', false, 'msg', 'Indica la carga autorizada en los ejercicios de marcha con ayuda.'); end if;
  update public.shares set rx = p_items, rx_at = now() where id = p_share and pro_email = v_email and revoked_at is null;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'msg', 'Esta persona ya no comparte su avance contigo.'); end if;
  insert into public.audit_log(actor, target, action, detail)
    select v_uid, s.patient_id, 'Ejercicios indicados', jsonb_array_length(p_items) || ' ejercicio(s)' from public.shares s where s.id = p_share;
  return jsonb_build_object('ok', true);
end $function$;

-- Igual que la versión de producción leída el 29-11, con dos cambios marcados «Etapa 1b».
create or replace function public.save_state_v2(p_data jsonb, p_rev bigint)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); v_old jsonb; v_rev bigint; v_found boolean := false;
begin
  if v_uid is null then raise exception 'no autenticado'; end if;
  if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'formato inválido'; end if;
  if octet_length(p_data::text) > 600000 then raise exception 'datos demasiado grandes'; end if;
  select data, rev, true into v_old, v_rev, v_found from public.app_state where user_id = v_uid for update;
  v_found := coalesce(v_found, false);
  if v_found and p_rev is distinct from v_rev then
    return jsonb_build_object('ok', false, 'conflict', true, 'rev', v_rev, 'data', v_old);
  end if;
  v_old := coalesce(v_old, '{}'::jsonb);
  -- Etapa 1b: un cliente antiguo que no conoce las ejecuciones (rxRun) ni sus correcciones (rxRunDel) no las borra al guardar.
  if not (p_data ? 'rxRun') and (v_old ? 'rxRun') then p_data := p_data || jsonb_build_object('rxRun', v_old->'rxRun'); end if;
  if not (p_data ? 'rxRunDel') and (v_old ? 'rxRunDel') then p_data := p_data || jsonb_build_object('rxRunDel', v_old->'rxRunDel'); end if;
  if not app.is_active(v_uid) then
    if coalesce(p_data->'done', '{}'::jsonb) <> coalesce(v_old->'done', '{}'::jsonb)
       and coalesce(p_data->'done', '{}'::jsonb) <> '{}'::jsonb then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
    if coalesce(p_data->'rxDone', '{}'::jsonb) <> coalesce(v_old->'rxDone', '{}'::jsonb)
       and coalesce(p_data->'rxDone', '{}'::jsonb) <> '{}'::jsonb then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
    -- Etapa 1b: las ejecuciones siguen la misma regla que rxDone.
    if coalesce(p_data->'rxRun', '{}'::jsonb) <> coalesce(v_old->'rxRun', '{}'::jsonb)
       and coalesce(p_data->'rxRun', '{}'::jsonb) <> '{}'::jsonb then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
    if coalesce(p_data->'loads', '{}'::jsonb) <> coalesce(v_old->'loads', '{}'::jsonb)
       and coalesce(p_data->'loads', '{}'::jsonb) <> '{}'::jsonb then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
    if jsonb_array_length(coalesce(p_data#>'{train,sessions}', '[]'::jsonb)) > jsonb_array_length(coalesce(v_old#>'{train,sessions}', '[]'::jsonb))
       or jsonb_array_length(coalesce(p_data->'journal', '[]'::jsonb)) > jsonb_array_length(coalesce(v_old->'journal', '[]'::jsonb)) then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
  end if;
  insert into public.app_state(user_id, data, updated_at, rev) values (v_uid, p_data - 'member', now(), 1)
    on conflict (user_id) do update set data = excluded.data, updated_at = now(), rev = public.app_state.rev + 1
    returning rev into v_rev;
  return jsonb_build_object('ok', true, 'rev', v_rev);
end $function$;

-- Pauta adaptada para clientes v78, que no conocen «freq»: lo que no es diario ni de días fijos lleva la frecuencia escrita AL INICIO de la dosis,
-- porque v78 rotula «Todos los días» a todo lo que no trae «days» (rxOn/rxDaysTxt de v78, leído en e292dd7); los días fijos llevan «days».
-- Riesgo residual: v78 sigue mostrando esa etiqueta y contándolo como diario en su propio cálculo. La salida real es que v78 se actualice
-- (controllerchange → recarga al abrir con conexión). No cambia lo guardado: solo lo que recibe v78.
create or replace function app.rx_compat_v78(p_rx jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(case
      when not (x ? 'freq') then x
      else (x - 'freq') || (select case
          when f->>'k' = 'daily' then case when f ? 'h' then jsonb_build_object('dose', left(x->>'dose' || ' · cada ' || (f->>'h') || ' horas (hasta ' || (f->>'n') || ' veces al día)', 80))
                                           when coalesce((f->>'n')::int, 1) > 1 then jsonb_build_object('dose', left(x->>'dose' || ' · ' || (f->>'n') || ' veces al día', 80)) else '{}' end
          when f->>'k' = 'days' then jsonb_build_object('days', f->'d') || case when f ? 'h' then jsonb_build_object('dose', left(x->>'dose' || ' · cada ' || (f->>'h') || ' horas (hasta ' || (f->>'n') || ' veces al día)', 80))
                                           when coalesce((f->>'n')::int, 1) > 1 then jsonb_build_object('dose', left(x->>'dose' || ' · ' || (f->>'n') || ' veces al día', 80)) else '{}' end
          when f->>'k' = 'week' then jsonb_build_object('dose', left('No es diario: ' || (f->>'n') || case when coalesce((f->>'max')::int, 0) > 0 then ' a ' || (f->>'max') else '' end || ' veces por semana, sin días fijos · ' || (x->>'dose'), 80))
          when f->>'k' = 'alt' then jsonb_build_object('dose', left('No es diario: día por medio' || case when f ? 'start' then ' desde el ' || to_char((f->>'start')::date, 'DD-MM') else '' end || ' · ' || (x->>'dose'), 80))
          when f->>'k' = 'every' then jsonb_build_object('dose', left('No es diario: cada ' || (f->>'e') || ' días' || case when f ? 'start' then ' desde el ' || to_char((f->>'start')::date, 'DD-MM') else '' end || ' · ' || (x->>'dose'), 80))
          -- Personalizada: el texto exacto que escribió el kinesiólogo (rx_freq no lo devuelve; se toma de lo guardado).
          when f->>'k' = 'custom' then jsonb_build_object('dose', left('Según indicación: ' || coalesce(nullif(x->'freq'->>'t', ''), 'consulta a tu kinesiólogo') || ' · ' || (x->>'dose'), 80))
          when f->>'k' = 'susp' then jsonb_build_object('dose', left('Suspendido por ahora: no lo hagas · ' || (x->>'dose'), 80))
          else '{}' end from (select app.rx_freq(x) as f) q)
    end order by o), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_rx) = 'array' then p_rx else '[]'::jsonb end) with ordinality as t(x, o)
$$;

-- v78 (share_mine): pauta adaptada. Mismo cuerpo que producción salvo el campo rx.
create or replace function public.share_mine()
 returns jsonb language sql stable security definer set search_path to '' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('email', pro_email, 'since', created_at, 'rx', app.rx_compat_v78(coalesce(rx, '[]'::jsonb)), 'rxAt', rx_at, 'id', id, 'clear', (select coalesce(jsonb_agg(jsonb_build_object('kind', c.kind, 'key', c.parq_key, 'at', c.created_at, 'note', c.note, 'by', c.pro_email)), '[]'::jsonb) from public.pro_clearances c where c.share_id = shares.id and c.revoked_at is null)) order by created_at), '[]'::jsonb)
  from public.shares where patient_id = auth.uid() and revoked_at is null
$function$;

-- v79 (share_mine_v2): pauta sin adaptar.
create or replace function public.share_mine_v2()
 returns jsonb language sql stable security definer set search_path to '' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('email', pro_email, 'since', created_at, 'rx', coalesce(rx, '[]'::jsonb), 'rxAt', rx_at, 'id', id, 'clear', (select coalesce(jsonb_agg(jsonb_build_object('kind', c.kind, 'key', c.parq_key, 'at', c.created_at, 'note', c.note, 'by', c.pro_email)), '[]'::jsonb) from public.pro_clearances c where c.share_id = shares.id and c.revoked_at is null)) order by created_at), '[]'::jsonb)
  from public.shares where patient_id = auth.uid() and revoked_at is null
$function$;

revoke all on function public.share_mine_v2() from public;
do $$ begin
  if exists(select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function public.share_mine_v2() from anon'; end if;
  if exists(select 1 from pg_roles where rolname = 'authenticated') then execute 'grant execute on function public.share_mine_v2() to authenticated'; end if;
end $$;

-- Reversión (datos incluidos): volver a la definición anterior de pro_assign, save_state_v2 y share_mine (copias en
-- supabase/sql/prod_copia_29-11/) y borrar share_mine_v2. Los «freq», rxRun y rxRunDel guardados quedan en los datos:
-- v78 los ignora (usa dose, days y rxDone, que se siguen escribiendo), así que no se pierde historial ni hay que migrar.
