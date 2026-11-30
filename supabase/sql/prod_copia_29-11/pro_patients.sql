-- Copia de producción leída el 30-11-2026 (solo lectura, pg_get_functiondef). Para reversión y para la prueba de comparación.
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
