-- Copia de producción leída el 29-11-2026 (solo lectura).
CREATE OR REPLACE FUNCTION public.share_mine()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('email', pro_email, 'since', created_at, 'rx', coalesce(rx, '[]'::jsonb), 'rxAt', rx_at, 'id', id, 'clear', (select coalesce(jsonb_agg(jsonb_build_object('kind', c.kind, 'key', c.parq_key, 'at', c.created_at, 'note', c.note, 'by', c.pro_email)), '[]'::jsonb) from public.pro_clearances c where c.share_id = shares.id and c.revoked_at is null)) order by created_at), '[]'::jsonb)
  from public.shares where patient_id = auth.uid() and revoked_at is null
$function$;
