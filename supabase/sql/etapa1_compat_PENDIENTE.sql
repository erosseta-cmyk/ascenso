-- Ascenso · Etapas 1b y 2 · Compatibilidad del modelo de prescripción (PREPARADO, NO APLICADO)
-- Se aplica solo con autorización expresa, después de b2b3_avisos_PENDIENTE.sql (define app.rx_freq y app.rx_freq_ok), junto con el cliente v79.
-- Copias textuales de producción (solo lectura) en prod_copia_29-11/: pro_assign, save_state_v2, share_mine (29-11) y pro_patients (30-11).
--
-- Qué cambia respecto de producción:
--   pro_assign   valida cada campo (lista blanca), «freq» y «rel»; límite medido (10 500) con mensaje que explica el tamaño;
--                rechaza la edición desde v78 de una pauta nueva (sin borrar nada) y pide actualizar.
--   save_state_v2 conserva rxRun/rxRunDel si un cliente antiguo guarda sin ellos.
--   share_mine / pro_patients (los que llama v78): pauta ADAPTADA para que v78 no la contradiga (ver app.rx_compat_v78).
--   share_mine_v2 / pro_patients_v2 (los que llama v79): pauta sin adaptar; v2 del panel incluye las ejecuciones (rxRun).

-- Relación con el Plan Ascenso (Etapa 2): t = sust | comp | indep | restr | pend; a = partes del plan; hasta, nota solo en restr.
create or replace function app.rx_rel_ok(r jsonb) returns boolean
language plpgsql immutable set search_path to '' as $$
begin
  if jsonb_typeof(r) is distinct from 'object' then return false; end if;
  if exists(select 1 from jsonb_object_keys(r) k where k not in ('t', 'a', 'hasta', 'nota')) then return false; end if;
  if coalesce(r->>'t', '') not in ('sust', 'comp', 'indep', 'restr', 'pend') then return false; end if;
  if r ? 'a' and (jsonb_typeof(r->'a') <> 'array' or jsonb_array_length(r->'a') not between 1 and 3
      or exists(select 1 from jsonb_array_elements_text(r->'a') x where x not in ('caminata', 'fuerza', 'habito'))) then return false; end if;
  if r->>'t' in ('sust', 'comp', 'restr') and not (r ? 'a') then return false; end if;
  if r ? 'hasta' and (r->>'t' <> 'restr' or coalesce(r->>'hasta', '') !~ '^\d{4}-\d{2}-\d{2}$') then return false; end if;
  if r ? 'nota' and (r->>'t' <> 'restr' or length(coalesce(r->>'nota', '')) > 120) then return false; end if;
  return true;
end $$;

-- Una pauta que v78 recibió adaptada (días -1 o la dosis con el prefijo de adaptación) no se puede volver a guardar desde v78.
create or replace function app.rx_is_v78_view(p_items jsonb) returns boolean
language sql immutable set search_path to '' as $$
  select exists(select 1 from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) e
                where (jsonb_typeof(e.value->'days') = 'array' and (e.value->'days') @> '[-1]'::jsonb)
                   or coalesce(e.value->>'dose', '') ~ '^(No es diario:|Frecuencia por confirmar|Suspendido por ahora:)')
$$;

-- app.rx_freq_ok: definida en b2b3_avisos_PENDIENTE.sql (se aplica antes que este archivo).

-- Igual que la versión de producción leída el 29-11, con los cambios marcados «Etapa 1b/2».
create or replace function public.pro_assign(p_share bigint, p_items jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); v_email text; v_n int; v_bad int; v_load int; v_len int;
begin
  if v_uid is null then raise exception 'NO_AUTH'; end if;
  select lower(email) into v_email from auth.users where id = v_uid and email_confirmed_at is not null;
  if v_email is null then return jsonb_build_object('ok', false, 'msg', 'Confirma tu correo antes de indicar ejercicios.'); end if;
  if not exists(select 1 from public.pro_emails pe where pe.email = v_email) then
    return jsonb_build_object('ok', false, 'msg', 'Solo un profesional registrado en Ascenso puede indicar ejercicios.');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return jsonb_build_object('ok', false, 'msg', 'Revisa los ejercicios: cada uno necesita nombre y dosis (series, repeticiones o tiempo), con textos cortos.'); end if;
  if jsonb_array_length(p_items) > 12 then return jsonb_build_object('ok', false, 'msg', 'Máximo 12 ejercicios por paciente.'); end if;
  -- Etapa 1b: el límite de tamaño tiene su propio mensaje. 10 500 = pauta de 12 ejercicios con todos los campos al máximo (10 092) + margen.
  v_len := length(p_items::text);
  if v_len > 10500 then
    return jsonb_build_object('ok', false, 'msg', 'La pauta es demasiado larga para guardarla (' || v_len || ' de 10500 caracteres). Acorta las notas o las indicaciones personalizadas.'); end if;
  -- Etapa 1b: lo que v78 recibió adaptado no se vuelve a guardar desde v78 (pediría guardar días inexistentes o el texto de adaptación).
  if app.rx_is_v78_view(p_items) then
    return jsonb_build_object('ok', false, 'msg', 'Esta pauta usa la versión nueva de Ascenso. Cierra y vuelve a abrir la app con internet para actualizarla y poder editarla. No se cambió nada.'); end if;
  -- Etapa 1b: un editor antiguo (sin «freq») no puede sobrescribir una pauta que ya usa frecuencias.
  if exists(select 1 from public.shares s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.rx) = 'array' then s.rx else '[]'::jsonb end) x
            where s.id = p_share and (x.value ? 'freq' or x.value ? 'rel'))
     and exists(select 1 from jsonb_array_elements(p_items) e where not (e.value ? 'freq')) then
    return jsonb_build_object('ok', false, 'msg', 'Esta pauta usa la versión nueva de Ascenso. Cierra y vuelve a abrir la app con internet para actualizarla y poder editarla. No se cambió nada.');
  end if;
  -- Etapa 1b: solo campos conocidos (protege contra datos manipulados o de versiones desconocidas).
  if exists(select 1 from jsonb_array_elements(p_items) e cross join lateral jsonb_object_keys(case when jsonb_typeof(e.value) = 'object' then e.value else '{}'::jsonb end) k
            where k not in ('ex', 'name', 'dose', 'note', 'c0', 'lock', 'days', 'freq', 'rel')) then
    return jsonb_build_object('ok', false, 'msg', 'La pauta trae datos que esta versión de Ascenso no reconoce. Actualiza la app y vuelve a intentarlo. No se cambió nada.'); end if;
  select count(*) into v_bad from jsonb_array_elements(p_items) e
   where jsonb_typeof(e.value) <> 'object'
      or coalesce(e.value->>'ex','') !~ '^[a-z0-9_]{0,40}$'
      or (e.value ? 'name' and jsonb_typeof(e.value->'name') <> 'string') or (e.value ? 'dose' and jsonb_typeof(e.value->'dose') <> 'string')
      or (e.value ? 'note' and jsonb_typeof(e.value->'note') <> 'string') or (e.value ? 'c0' and jsonb_typeof(e.value->'c0') not in ('string', 'number'))
      or length(coalesce(e.value->>'name','')) > 60 or length(coalesce(e.value->>'dose','')) > 40 or length(trim(coalesce(e.value->>'dose',''))) < 2
      or length(coalesce(e.value->>'note','')) > 200
      or length(coalesce(e.value->>'c0','')) > 20
      or (e.value ? 'lock' and jsonb_typeof(e.value->'lock') <> 'boolean')
      or (e.value ? 'days' and (jsonb_typeof(e.value->'days') <> 'array' or jsonb_array_length(e.value->'days') not between 1 and 7
          or exists(select 1 from jsonb_array_elements(e.value->'days') dd where dd.value::text !~ '^[0-6]$')
          or (select count(distinct dd.value) from jsonb_array_elements(e.value->'days') dd) <> jsonb_array_length(e.value->'days')))
      -- Etapa 1b: «freq» con forma válida; si hay días, deben coincidir con la frecuencia (lo que lee v78 no contradice a v79).
      or (e.value ? 'freq' and not app.rx_freq_ok(e.value->'freq'))
      or (e.value ? 'freq' and e.value ? 'days' and not (
            (e.value->'freq'->>'k' = 'daily' and jsonb_array_length(e.value->'days') = 7)
         or (e.value->'freq'->>'k' = 'days' and (e.value->'days') @> (e.value->'freq'->'d') and (e.value->'freq'->'d') @> (e.value->'days'))))
      -- Etapa 2: relación con el Plan Ascenso con forma válida.
      or (e.value ? 'rel' and not app.rx_rel_ok(e.value->'rel'))
      or (coalesce(e.value->>'ex','') = '' and length(trim(coalesce(e.value->>'name',''))) < 3);
  if v_bad > 0 then return jsonb_build_object('ok', false, 'msg', 'Revisa los ejercicios: cada uno necesita nombre y dosis (series, repeticiones o tiempo), con textos cortos y una frecuencia válida.'); end if;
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

-- Pauta adaptada para clientes v78 (no conocen «freq» ni «rel»). Comprobado en la pantalla de v78 real (e292dd7):
--   * v78 muestra en Mi día y cuenta como «de hoy» todo lo que no trae «days» (o lo trae vacío), y rotula «Todos los días».
--   * con days = [-1] (ningún día de la semana) v78 no lo cuenta ni lo invita hoy, no avisa, y en «Tu pauta» lo muestra con su dosis y
--     «hoy no toca»: el paciente no pierde acceso a la indicación ni puede registrarla.
-- Regla: solo lo CONFIRMADO diario o de días fijos llega a v78 como obligación (con sus días). Todo lo demás (semanal, rangos, día por medio,
-- cada N días, personalizada, suspendido, sin frecuencia, contradictorio, o leído de la dosis como semanal/intervalo) llega con days = [-1] y la
-- frecuencia escrita al inicio de la dosis. Lo leído como diario o de días fijos sin confirmar llega como siempre (coincide con su dosis).
-- Riesgo residual: v78 no puede quitar «Marcar como hecho hoy» de un suspendido (sirve para documentar lo realmente hecho). Así v78 no contradice a v79. No cambia lo guardado: solo lo que recibe v78.
create or replace function app.rx_compat_v78(p_rx jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(
    (x - 'freq' - 'rel' - 'days') || (select case
        when ok and f->>'k' = 'daily' then jsonb_build_object('days', '[0,1,2,3,4,5,6]'::jsonb) || case when f ? 'h' then jsonb_build_object('dose', left(x->>'dose' || ' · cada ' || (f->>'h') || ' horas (hasta ' || (f->>'n') || ' veces al día)', 80))
                                           when coalesce((f->>'n')::int, 1) > 1 then jsonb_build_object('dose', left(x->>'dose' || ' · ' || (f->>'n') || ' veces al día', 80)) else '{}' end
        when ok and f->>'k' = 'days' then jsonb_build_object('days', f->'d') || case when f ? 'h' then jsonb_build_object('dose', left(x->>'dose' || ' · cada ' || (f->>'h') || ' horas (hasta ' || (f->>'n') || ' veces al día)', 80))
                                           when coalesce((f->>'n')::int, 1) > 1 then jsonb_build_object('dose', left(x->>'dose' || ' · ' || (f->>'n') || ' veces al día', 80)) else '{}' end
        when ok and f->>'k' = 'susp' then jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('Suspendido por ahora: no lo hagas · ' || (x->>'dose'), 80))
        when ok and f->>'k' = 'week' then jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('No es diario: ' || (f->>'n') || case when coalesce((f->>'max')::int, 0) > 0 then ' a ' || (f->>'max') else '' end || ' veces por semana, sin días fijos · ' || (x->>'dose'), 80))
        when ok and f->>'k' = 'alt' then jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('No es diario: día por medio' || case when f ? 'start' then ' desde el ' || to_char((f->>'start')::date, 'DD-MM') else '' end || ' · ' || (x->>'dose'), 80))
        when ok and f->>'k' = 'every' then jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('No es diario: cada ' || (f->>'e') || ' días' || case when f ? 'start' then ' desde el ' || to_char((f->>'start')::date, 'DD-MM') else '' end || ' · ' || (x->>'dose'), 80))
        when ok and f->>'k' = 'custom' then jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('No es diario: ' || coalesce(nullif(x->'freq'->>'t', ''), 'según indicación') || ' · ' || (x->>'dose'), 80))
        -- Sin confirmar pero leída como diaria o de días fijos (de la dosis o de los días guardados): v78 la ve como siempre la vio, igual que su
        -- dosis («todos los días»), sin contradicción en su pantalla. No genera aviso (exige confirmación) ni entra a la adherencia (v79).
        when not ok and f->>'k' in ('daily', 'days') then case when x ? 'days' then jsonb_build_object('days', x->'days') else '{}' end
        else jsonb_build_object('days', '[-1]'::jsonb, 'dose', left('Frecuencia por confirmar, consulta a tu kinesiólogo · ' || coalesce(x->>'dose', ''), 80))
      end from (select app.rx_freq(x) as f, (jsonb_typeof(x->'freq') = 'object' and app.rx_freq_ok(x->'freq')) as ok) q)
    order by o), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_rx) = 'array' then p_rx else '[]'::jsonb end) with ordinality as t(x, o)
  where jsonb_typeof(x) = 'object'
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


-- Panel del kinesiólogo. v78 llama pro_patients: la pauta llega ADAPTADA (igual que share_mine) para que su panel no cuente como diario
-- lo que no lo es, y su editor no pueda volver a guardarla (pro_assign lo rechaza y pide actualizar). Resto idéntico a producción (30-11).
CREATE OR REPLACE FUNCTION public.pro_patients()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with me as (select lower(u0.email) as email from auth.users u0 where u0.id = auth.uid() and u0.email_confirmed_at is not null and exists(select 1 from public.pro_emails pe where pe.email = lower(u0.email))),
  p as (
    select s.id, s.created_at, u.email, a.data, s.rx, s.rx_at, s.minor_ok_at,
      (select coalesce(array_agg(coalesce(nullif(r.value->>'ex',''), 'c:'||left(coalesce(r.value->>'name',''),60))), '{}')
         from jsonb_array_elements(case when jsonb_typeof(s.rx)='array' then s.rx else '[]'::jsonb end) r) as rxkeys
    from public.shares s join me on me.email = s.pro_email
    join auth.users u on u.id = s.patient_id
    join public.app_state a on a.user_id = s.patient_id
    where s.revoked_at is null and ((a.data->'onboard'->'health') = 'true'::jsonb)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'email', p.email, 'since', p.created_at,
    'name', left(coalesce(p.data->'profile'->>'name',''), 30),
    'birthY', case when (p.data->'profile'->>'birthY') ~ '^\d{4}$' then (p.data->'profile'->>'birthY')::int end,
    'birthM', case when (p.data->'profile'->>'birthM') ~ '^\d{1,2}$' then (p.data->'profile'->>'birthM')::int end,
    'weight', case when jsonb_typeof(p.data->'profile'->'weight')='number' then p.data->'profile'->'weight' end,
    'height', case when jsonb_typeof(p.data->'profile'->'height')='number' then p.data->'profile'->'height' end,
    'phone', (select c.phone from public.contact_prefs c join public.shares s2 on s2.patient_id = c.user_id where s2.id = p.id),
    'minor', case when jsonb_typeof(p.data->'minor')='object' then jsonb_build_object('state', p.data->'minor'->'state', 'by', left(coalesce(p.data->'minor'->>'by',''),60), 'rel', p.data->'minor'->'rel', 'at', p.data->'minor'->'at') else null end,
    'minorOk', p.minor_ok_at,
    'stage', p.data->'train'->'stage',
    'plan', p.data->'train'->'plan',
    'parq', p.data->'train'->'parq',
    'parqAt', p.data->'train'->'parqAt',
    'parqLog', p.data->'train'->'parqLog',
    'cleared', p.data->'train'->'cleared',
    'clearedBy', p.data->'train'->'clearedBy',
    'hold', p.data->'train'->'hold',
    'rx', app.rx_compat_v78(coalesce(p.rx, '[]'::jsonb)), 'rxAt', p.rx_at, 'lvl', p.data->'train'->'lvl', 'senior', ((p.data->'train'->'senior') = 'true'::jsonb),
    'seniorOk', p.data->'train'->'seniorOk',
    'parqKey', coalesce(p.data->'train'->>'parqTs', p.data->'train'->>'parqAt'),
    'clear', (select coalesce(jsonb_agg(jsonb_build_object('kind', c.kind, 'key', c.parq_key, 'at', c.created_at, 'note', c.note)), '[]'::jsonb) from public.pro_clearances c where c.share_id = p.id and c.revoked_at is null),
    'rxVersions', (select count(*) from public.rx_history h where h.share_id = p.id),
    'loads', (select coalesce(jsonb_object_agg(l.key, l.value), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'loads')='object' then p.data->'loads' else '{}'::jsonb end) l
             where jsonb_typeof(l.value)='array' and l.key = any(p.rxkeys)),
    'rxDone', (select coalesce(jsonb_object_agg(d.key,
                 (select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb) from jsonb_each(d.value) k where k.key = any(p.rxkeys))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxDone')='object' then p.data->'rxDone' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='object'),
    'rxFb', (select coalesce(jsonb_object_agg(f.key, (select coalesce(jsonb_object_agg(g.key, jsonb_strip_nulls(jsonb_build_object(
                    'f', case when g.value->>'f' in ('facil','costo','dolio') then g.value->'f' end, 'p', app.j010(g.value->'p')))), '{}'::jsonb)
                  from jsonb_each(f.value) g where jsonb_typeof(g.value)='object' and length(g.key) <= 80)), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxFb')='object' then p.data->'rxFb' else '{}'::jsonb end) f
             where f.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(f.value)='object'),
    'dayFb', (select coalesce(jsonb_object_agg(f.key, jsonb_strip_nulls(jsonb_build_object('tired', app.j010(f.value->'tired'), 'pain', app.j010(f.value->'pain'),
                    'go', case when f.value->'go' = 'true'::jsonb then true end))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'dayFb')='object' then p.data->'dayFb' else '{}'::jsonb end) f
             where f.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(f.value)='object'),
    'missions', (select count(*) from jsonb_array_elements(case when jsonb_typeof(p.data->'missions')='array' then p.data->'missions' else '[]'::jsonb end) e where e.value->>'archived' is null),
    'done', (select coalesce(jsonb_object_agg(d.key, (select count(*) from jsonb_object_keys(d.value))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'done')='object' then p.data->'done' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='object'),
    'reported', (select coalesce(jsonb_agg(jsonb_build_object('date', to_char(r.day,'YYYY-MM-DD'), 'note', r.note, 'at', r.created_at, 'by', r.pro_email) order by r.day desc), '[]'::jsonb) from public.pro_reports r where r.share_id = p.id and r.revoked_at is null and r.day >= (now() - interval '91 days')::date),
    'sessions', (select coalesce(jsonb_agg(x.value order by x.value->>'date' desc), '[]'::jsonb)
             from jsonb_array_elements(case when jsonb_typeof(p.data->'train'->'sessions')='array' then p.data->'train'->'sessions' else '[]'::jsonb end) x
             where x.value->>'date' >= to_char(now() - interval '91 days','YYYY-MM-DD'))
  ) order by p.created_at desc), '[]'::jsonb)
  from p
$function$;

-- v79 llama pro_patients_v2: pauta sin adaptar y, además, las ejecuciones (rxRun) y sus correcciones (rxRunDel) de los últimos 91 días,
-- solo de los ejercicios de la pauta (mismo filtro que rxDone).
CREATE OR REPLACE FUNCTION public.pro_patients_v2()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with me as (select lower(u0.email) as email from auth.users u0 where u0.id = auth.uid() and u0.email_confirmed_at is not null and exists(select 1 from public.pro_emails pe where pe.email = lower(u0.email))),
  p as (
    select s.id, s.created_at, u.email, a.data, s.rx, s.rx_at, s.minor_ok_at,
      (select coalesce(array_agg(coalesce(nullif(r.value->>'ex',''), 'c:'||left(coalesce(r.value->>'name',''),60))), '{}')
         from jsonb_array_elements(case when jsonb_typeof(s.rx)='array' then s.rx else '[]'::jsonb end) r) as rxkeys
    from public.shares s join me on me.email = s.pro_email
    join auth.users u on u.id = s.patient_id
    join public.app_state a on a.user_id = s.patient_id
    where s.revoked_at is null and ((a.data->'onboard'->'health') = 'true'::jsonb)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'email', p.email, 'since', p.created_at,
    'name', left(coalesce(p.data->'profile'->>'name',''), 30),
    'birthY', case when (p.data->'profile'->>'birthY') ~ '^\d{4}$' then (p.data->'profile'->>'birthY')::int end,
    'birthM', case when (p.data->'profile'->>'birthM') ~ '^\d{1,2}$' then (p.data->'profile'->>'birthM')::int end,
    'weight', case when jsonb_typeof(p.data->'profile'->'weight')='number' then p.data->'profile'->'weight' end,
    'height', case when jsonb_typeof(p.data->'profile'->'height')='number' then p.data->'profile'->'height' end,
    'phone', (select c.phone from public.contact_prefs c join public.shares s2 on s2.patient_id = c.user_id where s2.id = p.id),
    'minor', case when jsonb_typeof(p.data->'minor')='object' then jsonb_build_object('state', p.data->'minor'->'state', 'by', left(coalesce(p.data->'minor'->>'by',''),60), 'rel', p.data->'minor'->'rel', 'at', p.data->'minor'->'at') else null end,
    'minorOk', p.minor_ok_at,
    'stage', p.data->'train'->'stage',
    'plan', p.data->'train'->'plan',
    'parq', p.data->'train'->'parq',
    'parqAt', p.data->'train'->'parqAt',
    'parqLog', p.data->'train'->'parqLog',
    'cleared', p.data->'train'->'cleared',
    'clearedBy', p.data->'train'->'clearedBy',
    'hold', p.data->'train'->'hold',
    'rx', coalesce(p.rx, '[]'::jsonb), 'rxAt', p.rx_at, 'lvl', p.data->'train'->'lvl', 'senior', ((p.data->'train'->'senior') = 'true'::jsonb),
    'seniorOk', p.data->'train'->'seniorOk',
    'parqKey', coalesce(p.data->'train'->>'parqTs', p.data->'train'->>'parqAt'),
    'clear', (select coalesce(jsonb_agg(jsonb_build_object('kind', c.kind, 'key', c.parq_key, 'at', c.created_at, 'note', c.note)), '[]'::jsonb) from public.pro_clearances c where c.share_id = p.id and c.revoked_at is null),
    'rxVersions', (select count(*) from public.rx_history h where h.share_id = p.id),
    'loads', (select coalesce(jsonb_object_agg(l.key, l.value), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'loads')='object' then p.data->'loads' else '{}'::jsonb end) l
             where jsonb_typeof(l.value)='array' and l.key = any(p.rxkeys)),
    'rxDone', (select coalesce(jsonb_object_agg(d.key,
                 (select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb) from jsonb_each(d.value) k where k.key = any(p.rxkeys))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxDone')='object' then p.data->'rxDone' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='object'),
    'rxRun', (select coalesce(jsonb_object_agg(d.key,
                 (select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb) from jsonb_each(d.value) k where k.key = any(p.rxkeys) and jsonb_typeof(k.value)='array')), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxRun')='object' then p.data->'rxRun' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='object'),
    'rxRunDel', (select coalesce(jsonb_object_agg(d.key, d.value), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxRunDel')='object' then p.data->'rxRunDel' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='array'),
    'rxFb', (select coalesce(jsonb_object_agg(f.key, (select coalesce(jsonb_object_agg(g.key, jsonb_strip_nulls(jsonb_build_object(
                    'f', case when g.value->>'f' in ('facil','costo','dolio') then g.value->'f' end, 'p', app.j010(g.value->'p')))), '{}'::jsonb)
                  from jsonb_each(f.value) g where jsonb_typeof(g.value)='object' and length(g.key) <= 80)), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'rxFb')='object' then p.data->'rxFb' else '{}'::jsonb end) f
             where f.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(f.value)='object'),
    'dayFb', (select coalesce(jsonb_object_agg(f.key, jsonb_strip_nulls(jsonb_build_object('tired', app.j010(f.value->'tired'), 'pain', app.j010(f.value->'pain'),
                    'go', case when f.value->'go' = 'true'::jsonb then true end))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'dayFb')='object' then p.data->'dayFb' else '{}'::jsonb end) f
             where f.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(f.value)='object'),
    'missions', (select count(*) from jsonb_array_elements(case when jsonb_typeof(p.data->'missions')='array' then p.data->'missions' else '[]'::jsonb end) e where e.value->>'archived' is null),
    'done', (select coalesce(jsonb_object_agg(d.key, (select count(*) from jsonb_object_keys(d.value))), '{}'::jsonb)
             from jsonb_each(case when jsonb_typeof(p.data->'done')='object' then p.data->'done' else '{}'::jsonb end) d
             where d.key >= to_char(now() - interval '91 days','YYYY-MM-DD') and jsonb_typeof(d.value)='object'),
    'reported', (select coalesce(jsonb_agg(jsonb_build_object('date', to_char(r.day,'YYYY-MM-DD'), 'note', r.note, 'at', r.created_at, 'by', r.pro_email) order by r.day desc), '[]'::jsonb) from public.pro_reports r where r.share_id = p.id and r.revoked_at is null and r.day >= (now() - interval '91 days')::date),
    'sessions', (select coalesce(jsonb_agg(x.value order by x.value->>'date' desc), '[]'::jsonb)
             from jsonb_array_elements(case when jsonb_typeof(p.data->'train'->'sessions')='array' then p.data->'train'->'sessions' else '[]'::jsonb end) x
             where x.value->>'date' >= to_char(now() - interval '91 days','YYYY-MM-DD'))
  ) order by p.created_at desc), '[]'::jsonb)
  from p
$function$;

revoke all on function public.pro_patients_v2() from public;
do $$ begin
  if exists(select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function public.pro_patients_v2() from anon'; end if;
  if exists(select 1 from pg_roles where rolname = 'authenticated') then execute 'grant execute on function public.pro_patients_v2() to authenticated'; end if;
end $$;

-- REVERSIÓN (procedimiento completo en docs/compatibilidad_y_reversion.md):
--   1) Cliente: volver a v78 (o a la revisión anterior) MANTENIENDO esta capa de compatibilidad. Con ella, v78 recibe las pautas nuevas
--      adaptadas (sin contradicciones) y no puede sobrescribirlas. Es la reversión segura y no toca datos.
--   2) Revertir también este SQL (copias de prod_copia_29-11/) SOLO si ninguna pauta guardada tiene «freq» o «rel»: si las hay, v78 volvería
--      a ver lo semanal como diario. Comprobación previa (cuenta pautas, no lee contenido clínico; requiere autorización):
--        select count(*) from public.shares where revoked_at is null and jsonb_typeof(rx) = 'array'
--          and exists(select 1 from jsonb_array_elements(rx) x where x.value ? 'freq' or x.value ? 'rel');
--   Ningún paso borra datos: «freq», «rel», rxRun y rxRunDel quedan guardados; v79 los vuelve a usar si se reinstala.
