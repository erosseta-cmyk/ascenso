-- B2/B3 · Avisos con la app cerrada (preparado para revisión; NO aplicado).
-- Aplicar solo con aprobación de Esteban. Orden: 1) este archivo; 2) desplegar push-tick (llama a push_due_v3).
-- Mientras push-tick no se despliegue, producción sigue usando push_due_v2 sin cambios.
--
-- B2: cada aviso se decide con el estado vigente de su actividad al momento de emitirlo (también al vencer un «posponer»).
--     Si la hora programada (o el vencimiento del «posponer») cayó dentro de una pausa, el aviso se omite y no se recupera
--     cuando la pausa se levanta: queda marcado en push_log como 'omit:<id>' y sigue la próxima ocurrencia.
--     Con las reglas actuales, la pausa es del plan completo (cuestionario previo con alertas sin autorización del
--     kinesiólogo, o pausa por dolor alto o síntomas): alcanza a fuerza, caminata, otros hábitos físicos y la pauta del
--     kinesiólogo. Un hábito no físico (por ejemplo, tomar agua) conserva su aviso. «Mantener» no es pausa.
-- 19:00: cuenta solo ejercicios de la pauta que tocan hoy, siguen sin marcar y no están en pausa; si son 0, no se envía.
-- B3: título «Ascenso» y cuerpo «Tienes un recordatorio de Ascenso» en todos los avisos que salen del servidor.

create or replace function app.push_kind(p_name text) returns text
language sql immutable set search_path to '' as $$
  select case
    -- hábito físico predefinido del catálogo: se reconoce por su nombre exacto (no tiene otra marca)
    when lower(btrim(coalesce(p_name,''))) = 'hacer mi rutina de ascenso' then 'fuerza'
    when coalesce(p_name,'') !~* '(camin|trot|\ycorr(er|o|e)\y|bici|\ynad(ar|o)\y|ejercic|fuerza|sentadill|yoga|pilates|elong|estir|bail|gimnas|pesas|escaler|deport|entren|pausa activa|plancha|flexi[oó]n)' then 'otro'
    when p_name ~* '(camin|trot|\ycorr(er|o|e)\y)' then 'caminata'
    when p_name ~* '(fuerza|sentadill|pesas|plancha|flexi[oó]n|gimnas|entren)' then 'fuerza'
    else 'fisico' end
$$;

-- Réplica en el servidor de trainReady()/planPaused() de la app, usando las autorizaciones vigentes del kinesiólogo.
create or replace function app.push_paused_kinds(p_uid uuid, p_data jsonb, p_day text) returns text[]
language sql stable security definer set search_path to '' as $$
  with v as (
    select tr,
      coalesce((p_data->'onboard'->'health') = 'true'::jsonb, false) and jsonb_typeof(tr) = 'object' as base,
      jsonb_typeof(tr->'parq') = 'array' and jsonb_array_length(tr->'parq') = 10
        and (coalesce(tr->>'parqAt','') = '' or tr->>'parqAt' >= to_char(p_day::date - 365, 'YYYY-MM-DD')) as parq_ok,
      exists(select 1 from jsonb_array_elements(case when jsonb_typeof(tr->'parq') = 'array' then tr->'parq' else '[]'::jsonb end) e
             where e = 'true'::jsonb) as flags,
      coalesce(tr->>'parqTs', tr->>'parqAt') as pkey,
      case when jsonb_typeof(tr->'hold') = 'object' then tr->'hold' end as hold
    from (select p_data->'train' as tr) t
  ), c as (
    select v.*,
      (select c.parq_key from public.pro_clearances c join public.shares s on s.id = c.share_id and s.revoked_at is null
        where c.patient_id = p_uid and c.revoked_at is null and c.kind = 'parq' order by c.created_at desc limit 1) as clr_parq,
      (select c.parq_key from public.pro_clearances c join public.shares s on s.id = c.share_id and s.revoked_at is null
        where c.patient_id = p_uid and c.revoked_at is null and c.kind = 'hold' order by c.created_at desc limit 1) as clr_hold,
      exists(select 1 from jsonb_array_elements(case when jsonb_typeof(v.tr->'sessions') = 'array' then v.tr->'sessions' else '[]'::jsonb end) x
             where x->>'id' = v.hold->>'sid'
               and not coalesce(case when jsonb_typeof(x->'pain') = 'number' then (x->>'pain')::numeric >= 6 end, false)) as auto_lift
    from v
  )
  -- Una pausa activa (síntomas o dolor) prevalece sobre un cuestionario vencido; las alertas del cuestionario solo cuentan si está vigente.
  select case when base and (
      (parq_ok and flags and not (clr_parq is not null and clr_parq = pkey))
      or (hold is not null
          and not (hold->>'kind' = 'dolor' and auto_lift)
          and not (clr_hold is not null and clr_hold = hold->>'sid'))
    ) then array['fuerza','caminata','fisico','rx'] else array[]::text[] end
  from c
$$;

-- ¿Estaba el plan en pausa en el instante p_ts? Se usa para no recuperar un aviso cuya hora (o cuyo «posponer») venció
-- durante una pausa. Datos usados: inicio de la pausa vigente (hora de la sesión que la causó o del cuestionario),
-- pausas ya levantadas en la app (paused + resumedAt de la sesión) y autorizaciones del kinesiólogo aún no sincronizadas
-- (fecha de pro_clearances). Ver «Datos que faltan» en la entrega: corrección de dolor (autoLift) y sesión borrada no dejan hora.
create or replace function app.push_paused_at(p_uid uuid, p_data jsonb, p_day text, p_ts timestamptz) returns boolean
language sql stable security definer set search_path to '' as $$
  with v as (
    select tr, (extract(epoch from p_ts) * 1000)::numeric as ms,
      coalesce((p_data->'onboard'->'health') = 'true'::jsonb, false) and jsonb_typeof(tr) = 'object' as base,
      jsonb_typeof(tr->'parq') = 'array' and jsonb_array_length(tr->'parq') = 10
        and (coalesce(tr->>'parqAt','') = '' or tr->>'parqAt' >= to_char(p_day::date - 365, 'YYYY-MM-DD')) as parq_ok,
      exists(select 1 from jsonb_array_elements(case when jsonb_typeof(tr->'parq') = 'array' then tr->'parq' else '[]'::jsonb end) e
             where e = 'true'::jsonb) as flags,
      coalesce(tr->>'parqTs', tr->>'parqAt') as pkey,
      case when coalesce(tr->>'parqTs','') ~ '^[0-9]{10,16}$' then (tr->>'parqTs')::numeric end as pts,
      case when jsonb_typeof(tr->'hold') = 'object' then tr->'hold' end as hold,
      case when jsonb_typeof(tr->'sessions') = 'array' then tr->'sessions' else '[]'::jsonb end as ss
    from (select p_data->'train' as tr) t
  ), c as (
    select v.*,
      (select cl.parq_key from public.pro_clearances cl join public.shares s on s.id = cl.share_id and s.revoked_at is null
        where cl.patient_id = p_uid and cl.revoked_at is null and cl.kind = 'parq' order by cl.created_at desc limit 1) as clr_parq,
      (select cl.created_at from public.pro_clearances cl join public.shares s on s.id = cl.share_id and s.revoked_at is null
        where cl.patient_id = p_uid and cl.revoked_at is null and cl.kind = 'parq' order by cl.created_at desc limit 1) as clr_parq_at,
      (select cl.parq_key from public.pro_clearances cl join public.shares s on s.id = cl.share_id and s.revoked_at is null
        where cl.patient_id = p_uid and cl.revoked_at is null and cl.kind = 'hold' order by cl.created_at desc limit 1) as clr_hold,
      (select cl.created_at from public.pro_clearances cl join public.shares s on s.id = cl.share_id and s.revoked_at is null
        where cl.patient_id = p_uid and cl.revoked_at is null and cl.kind = 'hold' order by cl.created_at desc limit 1) as clr_hold_at,
      (select case when jsonb_typeof(x->'at') = 'number' then (x->>'at')::numeric end from jsonb_array_elements(v.ss) x
        where x->>'id' = v.hold->>'sid' limit 1) as hold_at
    from v
  )
  select base and (
      -- pausa vigente que ya había empezado a esa hora (si no se sabe cuándo empezó, se considera vigente)
      (('rx' = any(app.push_paused_kinds(p_uid, p_data, p_day)))
        and ((parq_ok and flags and not (clr_parq is not null and clr_parq = pkey) and coalesce(pts, 0) <= ms)
             or (hold is not null and coalesce(hold_at, 0) <= ms)))
      -- pausa levantada por el kinesiólogo después de esa hora, aún no sincronizada por la app
      or (hold is not null and clr_hold is not null and clr_hold = hold->>'sid' and clr_hold_at > p_ts and coalesce(hold_at, 0) <= ms)
      -- pausas ya levantadas en la app: la sesión guarda cuándo se reanudó
      or exists(select 1 from jsonb_array_elements(ss) x
                where jsonb_typeof(x->'paused') = 'string' and jsonb_typeof(x->'resumedAt') = 'number'
                  and (x->>'resumedAt')::numeric > ms
                  and coalesce(case when jsonb_typeof(x->'at') = 'number' then (x->>'at')::numeric end, 0) <= ms)
      -- cuestionario con alertas autorizado por el kinesiólogo después de esa hora
      or (flags and clr_parq is not null and clr_parq = pkey and clr_parq_at > p_ts and coalesce(pts, 0) <= ms)
    )
  from c
$$;

-- Frecuencia de la pauta (Etapa 1, 29-11-2026): copia de rxRead()/rxFreqOk()/rxFreq()/rxDue() de la app.
-- Solo «todos los días» y los días fijos que incluyen hoy cuentan para el aviso de las 19:00. Lo que el lector no entiende
-- queda «por confirmar» y no cuenta (nunca se vuelve diario). Paridad con la app comprobada en sectest/t_rxdias.js.
create or replace function app.rx_num(p text) returns int
language sql immutable set search_path to '' as $$
  select case when p ~ '^\d+$' then p::int
              else coalesce((array[1,1,2,3,4,5,6,7,8,9,10])[array_position(array['una','un','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'], p)], 0) end
$$;

create or replace function app.rx_read(p_dose text) returns jsonb
language plpgsql immutable set search_path to '' as $$
declare
  t text; m text[]; pd int[] := '{}'; wk jsonb := '[]'; ev int[] := '{}'; ds int[]; hasd boolean := false; hasalt boolean := false; hasx boolean := false;
  dn text[] := array['domingo','lunes','martes','miercoles','jueves','viernes','sabado']; dowo int[] := array[1,2,3,4,5,6,0];
  nre text := '(\d+|una|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)';
  a int; b int; h int; n int; e int; w jsonb; hh int; amb jsonb := '{"k":"pend","why":"ambigua"}';
begin
  t := btrim(regexp_replace(translate(lower(coalesce(p_dose, '')), 'áéíóúüñ×*', 'aeiouunxx'), '\s+', ' ', 'g'));
  if t = '' then return '{"k":"pend","why":"sin texto"}'; end if;
  if t ~ '\y(no|evitar|sin)\s+(hacer|realizar|repetir)\y' then return '{"k":"pend","why":"negación"}'; end if;
  if t ~ 'segun (indicacion|lo indicado|tolerancia|dolor|lo conversado)|a tolerancia|\ysos\y|\y(antes|despues|al inicio|al final|en) (de )?cada (practica|sesion|caminata|entrenamiento|ejercicio)' then return '{"k":"custom"}'; end if;
  for m in select regexp_matches(t, '\y' || nre || ' ?(?:veces|vez|v) ?(?:al|por|cada|x|/|en el) ?dia\y', 'g') loop
    pd := pd || app.rx_num(m[1]); end loop;
  if t ~ 'todos los dias|\ydiari[oa]s?\y|diariamente|cada dia\y|a diario' then hasd := true; end if;
  for m in select regexp_matches(t, '\y' || nre || ' ?(?:(?:a|o|-|–) ?' || nre || ' ?)?(?:veces|vez|v|x|dias) ?(?:por|a la|/|x|en la|cada|por la|a)? ?semana(?:l|les)?\y', 'g') loop
    wk := wk || jsonb_build_object('n', app.rx_num(m[1]), 'max', case when m[2] is null then 0 else app.rx_num(m[2]) end); end loop;
  if t ~ 'dia (de )?por medio|dias alternos|\yalternad|interdiari|cada (48 ?(h|hrs|horas)\y|2 dias|dos dias)' then hasalt := true; end if;
  for m in select regexp_matches(t, 'cada (\d+|tres|cuatro|cinco|seis|siete) dias', 'g') loop
    e := app.rx_num(m[1]); if e >= 3 then ev := ev || e; end if; end loop;
  for m in select regexp_matches(t, 'cada (\d+) ?(?:h|hrs|horas)\y', 'g') loop
    h := m[1]::int;
    if h = 48 then continue;
    elsif h >= 72 and h % 24 = 0 then ev := ev || (h / 24);
    elsif h = 24 then hasd := true;
    elsif h > 0 and h < 24 and 24 % h = 0 then pd := pd || (24 / h); hh := coalesce(hh, h);
    else hasx := true; end if;
  end loop;
  if t ~ '\yfin(es)? de semana\y' then ds := array[6, 0]; end if;
  m := regexp_match(t, '\y(lunes|martes|miercoles|jueves|viernes|sabado|domingo)s? a (lunes|martes|miercoles|jueves|viernes|sabado|domingo)s?\y');
  if m is not null then
    a := array_position(dowo, array_position(dn, m[1]) - 1); b := array_position(dowo, array_position(dn, m[2]) - 1);
    if b >= a then ds := dowo[a:b]; else hasx := true; end if;
  else
    for n in 1..7 loop
      if t ~ ('\y' || dn[n] || 's?\y') then ds := coalesce(ds, '{}') || (n - 1); end if;
    end loop;
  end if;
  if ds is not null then select array_agg(distinct x order by x) into ds from unnest(ds) x; end if;
  if cardinality(pd) = 0 and not hasd and jsonb_array_length(wk) = 0 and not hasalt and cardinality(ev) = 0 and ds is null and not hasx then
    return '{"k":"pend","why":"no indica frecuencia"}'; end if;
  if hasx then return amb; end if;
  if 0 = any(pd) or exists (select 1 from jsonb_array_elements(wk) x where (x->>'n')::int = 0 or ((x->>'max')::int > 0 and (x->>'max')::int < (x->>'n')::int))
     or (select count(distinct y) from unnest(pd) y) > 1 or jsonb_array_length(wk) > 1 or cardinality(ev) > 1 then return amb; end if;
  n := coalesce(pd[1], 1);
  if ds is not null then
    if hasalt or cardinality(ev) > 0 then return amb; end if;
    if jsonb_array_length(wk) > 0 then w := wk->0;
      if not ((w->>'n')::int <= cardinality(ds) and cardinality(ds) <= greatest((w->>'max')::int, (w->>'n')::int)) then return amb; end if; end if;
    if hasd and cardinality(ds) < 7 then return amb; end if;
    if cardinality(ds) = 7 then return jsonb_build_object('k', 'daily', 'n', n) || case when hh is not null then jsonb_build_object('h', hh) else '{}' end; end if;
    return jsonb_build_object('k', 'days', 'd', to_jsonb(ds), 'n', n) || case when hh is not null then jsonb_build_object('h', hh) else '{}' end;
  end if;
  if jsonb_array_length(wk) > 0 then
    if hasd or hasalt or cardinality(ev) > 0 or cardinality(pd) > 0 then return amb; end if;
    w := wk->0;
    if (w->>'n')::int = 7 and (w->>'max')::int = 0 then return '{"k":"daily","n":1}'; end if;
    return jsonb_build_object('k', 'week', 'n', (w->>'n')::int, 'max', case when (w->>'max')::int <> (w->>'n')::int then (w->>'max')::int else 0 end);
  end if;
  if hasalt then if hasd or cardinality(ev) > 0 or cardinality(pd) > 0 then return amb; end if; return '{"k":"alt"}'; end if;
  if cardinality(ev) > 0 then if hasd or cardinality(pd) > 0 then return amb; end if; return jsonb_build_object('k', 'every', 'e', ev[1]); end if;
  return jsonb_build_object('k', 'daily', 'n', n) || case when hh is not null then jsonb_build_object('h', hh) else '{}' end;
end $$;

-- Frecuencia efectiva de un ejercicio de la pauta (freq del editor de v79; si no hay, dosis + calendario guardado).
create or replace function app.rx_freq(p_item jsonb) returns jsonb
language plpgsql immutable set search_path to '' as $$
declare f jsonb := p_item->'freq'; k text; n int; d int[]; r jsonb; cal jsonb; ds int[]; mx int; e int; h int; hx jsonb := '{}'; st text; sx jsonb := '{}';
begin
  if jsonb_typeof(f) = 'object' then
    k := f->>'k'; n := coalesce(round((f->>'n')::numeric)::int, 1); h := coalesce(round((f->>'h')::numeric)::int, 0);
    if h between 1 and 23 and 24 % h = 0 and 24 / h = n then hx := jsonb_build_object('h', h); end if;
    st := f->>'start'; if st ~ '^\d{4}-\d{2}-\d{2}$' then sx := jsonb_build_object('start', st); end if;
    if k = 'daily' and n between 1 and 12 then return jsonb_build_object('k', 'daily', 'n', n) || hx; end if;
    if k = 'days' and jsonb_typeof(f->'d') = 'array' then
      select array_agg(distinct (x)::int order by (x)::int) into d from jsonb_array_elements_text(f->'d') x where x ~ '^[0-6]$';
      if cardinality(d) >= 1 and n between 1 and 12 then
        return case when cardinality(d) = 7 then jsonb_build_object('k', 'daily', 'n', n) || hx else jsonb_build_object('k', 'days', 'd', to_jsonb(d), 'n', n) || hx end; end if;
    end if;
    if k = 'week' then n := round((f->>'n')::numeric)::int; mx := coalesce(round((f->>'max')::numeric)::int, 0);
      if n between 1 and 50 and (mx = 0 or (mx > n and mx <= 50)) then return jsonb_build_object('k', 'week', 'n', n, 'max', mx); end if; end if;
    if k = 'susp' then return '{"k":"susp"}'::jsonb; end if;
    if k = 'alt' then return '{"k":"alt"}'::jsonb || sx; end if;
    if k = 'every' then e := round((f->>'e')::numeric)::int;
      if e = 2 then return '{"k":"alt"}'::jsonb || sx; elsif e between 3 and 60 then return jsonb_build_object('k', 'every', 'e', e) || sx; end if; end if;
    if k = 'custom' then return '{"k":"custom"}'; end if;
  end if;
  r := app.rx_read(p_item->>'dose');
  if jsonb_typeof(p_item->'days') = 'array' then
    select array_agg(distinct (x)::int order by (x)::int) into ds from jsonb_array_elements_text(p_item->'days') x where x ~ '^[0-6]$';
  end if;
  if cardinality(ds) >= 1 then
    cal := case when cardinality(ds) = 7 then '{"k":"daily","n":1}'::jsonb else jsonb_build_object('k', 'days', 'd', to_jsonb(ds), 'n', 1) end;
    k := r->>'k';
    if k = 'pend' then return case when r->>'why' in ('no indica frecuencia', 'sin texto') then cal else '{"k":"contra"}'::jsonb end; end if;
    if k = 'custom' then return cal; end if;
    if k = 'daily' then return case when cal->>'k' = 'daily' then jsonb_build_object('k', 'daily', 'n', (r->>'n')::int) || case when r ? 'h' then jsonb_build_object('h', r->'h') else '{}' end else '{"k":"contra"}'::jsonb end; end if;
    if k = 'days' then return case when cal->>'k' = 'days' and cal->'d' = r->'d' then jsonb_build_object('k', 'days', 'd', cal->'d', 'n', (r->>'n')::int) || case when r ? 'h' then jsonb_build_object('h', r->'h') else '{}' end else '{"k":"contra"}'::jsonb end; end if;
    if k = 'week' then return case when cal->>'k' = 'days' and (r->>'n')::int <= cardinality(ds) and cardinality(ds) <= greatest((r->>'max')::int, (r->>'n')::int) then cal else '{"k":"contra"}'::jsonb end; end if;
    return case when cal->>'k' = 'days' then cal else '{"k":"contra"}'::jsonb end;
  end if;
  return r;
end $$;

-- Validación de la forma de «freq» (la usan el aviso de las 19:00 y pro_assign).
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

create or replace function app.rx_due(p_item jsonb, p_dow int) returns boolean
language sql immutable set search_path to '' as $$
  -- Decisión 30-11: solo lo confirmado por el kinesiólogo (freq válida) toca un día; lo leído de la dosis no genera obligación.
  select jsonb_typeof(p_item->'freq') = 'object' and app.rx_freq_ok(p_item->'freq')
     and (f->>'k' = 'daily' or (f->>'k' = 'days' and (f->'d') @> to_jsonb(p_dow))) from (select app.rx_freq(p_item) as f) q
$$;

-- Con fecha: también día por medio / cada N días con fecha de inicio confirmada (igual que rxDue(it,d) de la app).
create or replace function app.rx_due_on(p_item jsonb, p_day date) returns boolean
language sql immutable set search_path to '' as $$
  select jsonb_typeof(p_item->'freq') = 'object' and app.rx_freq_ok(p_item->'freq') and (f->>'k' = 'daily' or (f->>'k' = 'days' and (f->'d') @> to_jsonb(extract(dow from p_day)::int))
      or (f->>'k' in ('alt', 'every') and f ? 'start' and p_day >= (f->>'start')::date
          and (p_day - (f->>'start')::date) % (case when f->>'k' = 'alt' then 2 else (f->>'e')::int end) = 0))
  from (select app.rx_freq(p_item) as f) q
$$;

-- Veces que se indica por día (varias ejecuciones) y veces registradas hoy (S.rxRun, o 1 si solo existe la marca de rxDone).
create or replace function app.rx_need(p_item jsonb) returns int
language sql immutable set search_path to '' as $$
  select case when f->>'k' in ('daily', 'days') then coalesce((f->>'n')::int, 1) else 1 end from (select app.rx_freq(p_item) as f) q
$$;
create or replace function app.rx_count(p_data jsonb, p_day text, p_key text) returns int
language sql immutable set search_path to '' as $$
  select case when jsonb_typeof(p_data->'rxRun'->p_day->p_key) = 'array' then jsonb_array_length(p_data->'rxRun'->p_day->p_key)
              when exists(select 1 from jsonb_array_elements_text(case when jsonb_typeof(p_data->'rxRunDel'->p_day) = 'array' then p_data->'rxRunDel'->p_day else '[]' end) x where x like p_key || '|%') then 0
              when coalesce((p_data->'rxDone'->p_day) ? p_key, false) then 1 else 0 end
$$;

-- Ejercicios de la pauta pendientes hoy, contados como en «Mi día»: solo con consentimiento de salud, solo los que tocan hoy
-- (frecuencia diaria o días fijos que incluyen hoy, según app.rx_freq), sin marcar y con la pauta no en pausa.
-- Semanal flexible, día por medio, cada N días, personalizada, suspendida y por confirmar no cuentan.


-- Hora (ms) de la última ejecución registrada hoy de un ejercicio (S.rxRun), o null.
create or replace function app.rx_last_at(p_data jsonb, p_day text, p_key text) returns bigint
language sql immutable set search_path to '' as $$
  select max((e.value->>'at')::bigint) from jsonb_array_elements(case when jsonb_typeof(p_data->'rxRun'->p_day->p_key) = 'array' then p_data->'rxRun'->p_day->p_key else '[]'::jsonb end) e
  where (e.value->>'at') ~ '^\d{10,16}$'
    and not exists(select 1 from jsonb_array_elements_text(case when jsonb_typeof(p_data->'rxRunDel'->p_day) = 'array' then p_data->'rxRunDel'->p_day else '[]'::jsonb end) t where t = p_key || '|' || (e.value->>'id'))
$$;

create or replace function app.push_rx_pending(p_uid uuid, p_data jsonb, p_now timestamptz) returns int
language sql stable security definer set search_path to '' as $$
  with d as (select to_char(p_now at time zone 'America/Santiago', 'YYYY-MM-DD') as day,
                    extract(dow from p_now at time zone 'America/Santiago')::int as dow)
  select case when (p_data->'onboard'->'health') = 'true'::jsonb
                and not ('rx' = any(app.push_paused_kinds(p_uid, p_data, d.day)))
         then (select count(*)::int
               from public.shares s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.rx) = 'array' then s.rx else '[]'::jsonb end) x
               where s.patient_id = p_uid and s.revoked_at is null
                 -- Decisión 30-11: solo frecuencias confirmadas por el kinesiólogo (nunca lo leído de la dosis ni lo por confirmar).
                 and jsonb_typeof(x.value->'freq') = 'object' and app.rx_freq_ok(x.value->'freq')
                 -- Igual que rxDue()/rxDoneAll() de la app: le toca hoy y todavía faltan ejecuciones.
                 and app.rx_due_on(x.value, d.day::date)
                 -- Intervalo obligatorio («cada 8 horas»): si la próxima ya no cabe hoy respetando el descanso, no se avisa
                 -- (no se invita a recuperar ni a juntar ejecuciones al final del día).
                 and not (coalesce((app.rx_freq(x.value)->>'h')::int, 0) > 0
                          and app.rx_last_at(p_data, d.day, coalesce(nullif(x.value->>'ex', ''), 'c:' || left(coalesce(x.value->>'name', ''), 60))) is not null
                          and to_timestamp(app.rx_last_at(p_data, d.day, coalesce(nullif(x.value->>'ex', ''), 'c:' || left(coalesce(x.value->>'name', ''), 60))) / 1000.0)
                              + make_interval(hours => (app.rx_freq(x.value)->>'h')::int)
                              > ((d.day::date + 1)::timestamp at time zone 'America/Santiago'))
                 and app.rx_count(p_data, d.day, coalesce(nullif(x.value->>'ex', ''), 'c:' || left(coalesce(x.value->>'name', ''), 60))) < app.rx_need(x.value))
         else 0 end
  from d
$$;

-- Etapa 2: un hábito queda sin aviso si el kinesiólogo lo restringe o lo sustituye ese día (igual que mRel() de la app).
--   restringe «habito» (vigente ese día) o sustituye «habito» (el día que toca ese ejercicio confirmado) → hábitos físicos personales;
--   restringe «fuerza» → además el hábito «Hacer mi rutina de Ascenso».
create or replace function app.push_rel_block(p_uid uuid, p_name text, p_day text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists(
    select 1 from public.shares s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.rx) = 'array' then s.rx else '[]'::jsonb end) x
    where s.patient_id = p_uid and s.revoked_at is null and jsonb_typeof(x.value->'rel') = 'object'
      and (
        ( app.push_kind(p_name) <> 'otro' and lower(btrim(coalesce(p_name,''))) <> 'hacer mi rutina de ascenso'
          and coalesce(x.value->'rel'->'a', '[]'::jsonb) @> '["habito"]'::jsonb
          and ( (x.value->'rel'->>'t' = 'restr' and coalesce(x.value->'rel'->>'desde', '0000-00-00') <= p_day and coalesce(x.value->'rel'->>'hasta', '9999-12-31') >= p_day)
             or (x.value->'rel'->>'t' = 'sust' and app.rx_due_on(x.value, p_day::date)) ) )
        or ( lower(btrim(coalesce(p_name,''))) = 'hacer mi rutina de ascenso'
          and x.value->'rel'->>'t' = 'restr' and coalesce(x.value->'rel'->'a', '[]'::jsonb) @> '["fuerza"]'::jsonb
          and coalesce(x.value->'rel'->>'desde', '0000-00-00') <= p_day and coalesce(x.value->'rel'->>'hasta', '9999-12-31') >= p_day ) ))
$$;

create or replace function public.push_due_v3(p_now timestamptz default now())
returns table(user_id uuid, mission_id text, kind text, title text, body text, endpoint text, p256dh text, auth text)
language sql security definer set search_path to '' as $$
with utz as (
  select distinct on (s.user_id) s.user_id, s.tz from public.push_subs s where s.enabled order by s.user_id, s.updated_at desc
), st as (
  select u.user_id, u.tz, (p_now at time zone u.tz) as lnow, to_char(p_now at time zone u.tz, 'YYYY-MM-DD') as day, a.data,
         app.push_paused_kinds(u.user_id, a.data, to_char(p_now at time zone u.tz, 'YYYY-MM-DD')) as pk
  from utz u join public.app_state a on a.user_id = u.user_id
  where app.is_active(u.user_id)
), m as (
  select st.*, e.value as mj
  from st cross join lateral jsonb_array_elements(case when jsonb_typeof(st.data->'missions') = 'array' then st.data->'missions' else '[]'::jsonb end) e
), cand0 as (
  select m.user_id, m.mj->>'id' as mission_id, m.day,
         -- B2: en pausa ahora, o en pausa a la hora programada (no se recupera al levantarse la pausa)
         (app.push_kind(m.mj->>'name') = any(m.pk)
          or app.push_rel_block(m.user_id, m.mj->>'name', m.day)
          or (app.push_kind(m.mj->>'name') <> 'otro'
              and app.push_paused_at(m.user_id, m.data, m.day, ((m.day || ' ' || (m.mj->>'time'))::timestamp at time zone m.tz)))) as blocked
  from m
  where (m.mj->>'time') ~ '^[0-2][0-9]:[0-5][0-9]$'
    and (m.mj->>'id') is not null
    and ((m.mj->>'archived') is null or (m.mj->>'archived') > m.day)
    and coalesce(m.mj->>'created', '0000-00-00') <= m.day
    and jsonb_typeof(m.mj->'days') = 'array'
    and (m.mj->'days') @> to_jsonb(extract(dow from m.lnow)::int)
    and (extract(hour from m.lnow)::int * 60 + extract(minute from m.lnow)::int)
        - (split_part(m.mj->>'time', ':', 1)::int * 60 + split_part(m.mj->>'time', ':', 2)::int) between 0 and 9
    and not (coalesce(m.data->'done'->m.day, '{}'::jsonb) ? (m.mj->>'id'))
), cand as (
  select c.user_id, c.mission_id, c.day from cand0 c
  where not c.blocked
    and not exists(select 1 from public.push_log l where l.user_id = c.user_id and l.mission_id = 'omit:' || c.mission_id and l.day = c.day)
), omit as (                                                     -- marca el aviso omitido para no enviarlo más tarde
  insert into public.push_log(user_id, mission_id, day)
  select c.user_id, 'omit:' || c.mission_id, c.day from cand0 c where c.blocked
  on conflict do nothing
  returning user_id
), ins as (
  insert into public.push_log(user_id, mission_id, day)
  select c.user_id, c.mission_id, c.day from cand c
  on conflict do nothing
  returning user_id, mission_id
), sn as (
  update public.push_snooze z set sent = true
  where not z.sent and z.fire_at <= p_now
  returning z.user_id, z.mission_id, z.fire_at
), sn_ok as (                                                    -- B2: al vencer el «posponer» se vuelve a comprobar
  select sn.user_id, sn.mission_id
  from sn join st on st.user_id = sn.user_id
  cross join lateral (select e.value as mj
                      from jsonb_array_elements(case when jsonb_typeof(st.data->'missions') = 'array' then st.data->'missions' else '[]'::jsonb end) e
                      where e.value->>'id' = sn.mission_id limit 1) mm
  where sn.fire_at > p_now - interval '30 minutes'
    and not (coalesce(st.data->'done'->st.day, '{}'::jsonb) ? sn.mission_id)
    and not (app.push_kind(mm.mj->>'name') = any(st.pk))
    and not (app.push_kind(mm.mj->>'name') <> 'otro' and app.push_paused_at(sn.user_id, st.data, st.day, sn.fire_at))
), mine as (
  select i.user_id, i.mission_id from ins i
  union all
  select s.user_id, s.mission_id from sn_ok s
), pcand as (
  select pu.id as pro_id, 'alert:' || (x.value->>'id') as mid, x.value->>'date' as day
  from public.shares s
  join auth.users pu on lower(pu.email) = s.pro_email and pu.email_confirmed_at is not null
  join public.app_state a on a.user_id = s.patient_id
  cross join lateral jsonb_array_elements((case when jsonb_typeof(a.data->'train'->'sessions') = 'array' then a.data->'train'->'sessions' else '[]'::jsonb end)
    || (select coalesce(jsonb_agg(jsonb_build_object('id', 'dia-' || f.key, 'date', f.key, 'pain', f.value->'pain')), '[]'::jsonb)
        from jsonb_each(case when jsonb_typeof(a.data->'dayFb') = 'object' then a.data->'dayFb' else '{}'::jsonb end) f
        where jsonb_typeof(f.value) = 'object' and jsonb_typeof(f.value->'pain') = 'number')) x
  where s.revoked_at is null
    and ((a.data->'onboard'->'health') = 'true'::jsonb)
    and (x.value->>'id') is not null
    and x.value->>'date' >= to_char(p_now - interval '2 days', 'YYYY-MM-DD')
    and (((x.value->'alert') = 'true'::jsonb)
         or coalesce(case when jsonb_typeof(x.value->'pain') = 'number' then (x.value->>'pain')::numeric end, 0) >= 5
         or (((x.value->'painNew') = 'true'::jsonb) and coalesce(case when jsonb_typeof(x.value->'pain') = 'number' then (x.value->>'pain')::numeric end, 0) >= 3))
    and exists(select 1 from public.push_subs ps where ps.user_id = pu.id and ps.enabled)
), pins as (
  insert into public.push_log(user_id, mission_id, day)
  select distinct c.pro_id, c.mid, c.day from pcand c
  on conflict do nothing
  returning user_id, mission_id
), pro as (
  select distinct i.user_id from pins i
), vence as (
  select mb.user_id, app.expiry(mb.user_id) as exp
  from public.memberships mb
  where not coalesce(mb.suspended, false)
    and extract(hour from p_now at time zone 'America/Santiago') between 9 and 20
    and app.expiry(mb.user_id) > p_now
    and app.expiry(mb.user_id) <= p_now + interval '48 hours'
    and exists(select 1 from public.push_subs ps where ps.user_id = mb.user_id and ps.enabled)
), vins as (
  insert into public.push_log(user_id, mission_id, day)
  select v.user_id, 'vence:' || to_char(v.exp at time zone 'UTC', 'YYYYMMDDHH24MI'), to_char(v.exp at time zone 'America/Santiago', 'YYYY-MM-DD')
  from vence v
  on conflict do nothing
  returning user_id, day
), rxc as (
  -- 19:00 de Chile: misma cuenta que «Mi día» (ver app.push_rx_pending).
  select a.user_id as uid, app.push_rx_pending(a.user_id, a.data, p_now) as pend
  from public.app_state a
  where extract(hour from p_now at time zone 'America/Santiago') = 19
    and exists(select 1 from public.shares s where s.patient_id = a.user_id and s.revoked_at is null and jsonb_typeof(s.rx) = 'array')
    and exists(select 1 from public.push_subs ps where ps.user_id = a.user_id and ps.enabled)
), rxins as (
  insert into public.push_log(user_id, mission_id, day)
  select r.uid, 'rx', to_char(p_now at time zone 'America/Santiago', 'YYYY-MM-DD') from rxc r where r.pend > 0
  on conflict do nothing
  returning user_id
), outq as (
  select x.user_id, x.mission_id, 'm'::text as kind from mine x
  union all select p.user_id, null::text, 'pro'::text from pro p
  union all select v.user_id, null::text, 'vence'::text from vins v
  union all select r.user_id, null::text, 'rx'::text from rxins r
)
select o.user_id, o.mission_id, o.kind, 'Ascenso'::text, 'Tienes un recordatorio de Ascenso'::text, s.endpoint, s.p256dh, s.auth
from outq o join public.push_subs s on s.user_id = o.user_id and s.enabled
$$;

revoke all on function public.push_due_v3(timestamptz) from public;
revoke all on function app.push_paused_kinds(uuid, jsonb, text) from public;
revoke all on function app.push_paused_at(uuid, jsonb, text, timestamptz) from public;
revoke all on function app.push_rx_pending(uuid, jsonb, timestamptz) from public;
revoke all on function app.push_rel_block(uuid, text, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function public.push_due_v3(timestamptz) from anon, authenticated';
    execute 'revoke all on function app.push_paused_kinds(uuid, jsonb, text) from anon, authenticated';
    execute 'revoke all on function app.push_paused_at(uuid, jsonb, text, timestamptz) from anon, authenticated';
    execute 'revoke all on function app.push_rx_pending(uuid, jsonb, timestamptz) from anon, authenticated';
    execute 'revoke all on function app.push_rel_block(uuid, text, text) from anon, authenticated';
  end if;
end $$;
