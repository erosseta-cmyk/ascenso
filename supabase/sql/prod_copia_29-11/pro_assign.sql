-- Copia de producción leída el 29-11-2026 (solo lectura, pg_get_functiondef). Para reversión y para la prueba de comparación.
CREATE OR REPLACE FUNCTION public.pro_assign(p_share bigint, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := auth.uid(); v_email text; v_n int; v_bad int; v_load int;
begin
  if v_uid is null then raise exception 'NO_AUTH'; end if;
  select lower(email) into v_email from auth.users where id = v_uid and email_confirmed_at is not null;
  if v_email is null then return jsonb_build_object('ok', false, 'msg', 'Confirma tu correo antes de indicar ejercicios.'); end if;
  if not exists(select 1 from public.pro_emails pe where pe.email = v_email) then
    return jsonb_build_object('ok', false, 'msg', 'Solo un profesional registrado en Ascenso puede indicar ejercicios.');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 12 or length(p_items::text) > 6000 then
    return jsonb_build_object('ok', false, 'msg', 'Máximo 12 ejercicios por paciente.'); end if;
  select count(*) into v_bad from jsonb_array_elements(p_items) e
   where jsonb_typeof(e.value) <> 'object'
      or coalesce(e.value->>'ex','') !~ '^[a-z0-9_]{0,40}$'
      or length(coalesce(e.value->>'name','')) > 60 or length(coalesce(e.value->>'dose','')) > 40 or length(trim(coalesce(e.value->>'dose',''))) < 2
      or length(coalesce(e.value->>'note','')) > 200
      or length(coalesce(e.value->>'c0','')) > 20
      or (e.value ? 'lock' and jsonb_typeof(e.value->'lock') <> 'boolean')
      or (e.value ? 'days' and (jsonb_typeof(e.value->'days') <> 'array' or jsonb_array_length(e.value->'days') not between 1 and 7
          or exists(select 1 from jsonb_array_elements(e.value->'days') dd where dd.value::text !~ '^[0-6]$')))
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
