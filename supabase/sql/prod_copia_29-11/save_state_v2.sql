-- Copia de producción leída el 29-11-2026 (solo lectura).
CREATE OR REPLACE FUNCTION public.save_state_v2(p_data jsonb, p_rev bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if not app.is_active(v_uid) then
    if coalesce(p_data->'done', '{}'::jsonb) <> coalesce(v_old->'done', '{}'::jsonb)
       and coalesce(p_data->'done', '{}'::jsonb) <> '{}'::jsonb then
      raise exception 'MEMBRESIA_INACTIVA';
    end if;
    if coalesce(p_data->'rxDone', '{}'::jsonb) <> coalesce(v_old->'rxDone', '{}'::jsonb)
       and coalesce(p_data->'rxDone', '{}'::jsonb) <> '{}'::jsonb then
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
