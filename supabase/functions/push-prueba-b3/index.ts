// push-prueba-b3. Función aparte, solo para la prueba física de B3 (cliente v78 + contenido de push-tick v4.1). Instalada el 29-11-2026 solo para el paso 1 (lista vacía).
// - No tiene cron. Se invoca a mano con la cabecera x-prueba-secret, igual al secreto PRUEBA_SECRET (propio de esta función, de 32 caracteres
//   o más). No usa ni revela el secreto del cron, así que quien la invoca no puede disparar el push-tick real.
// - Envía a UNA cuenta por llamada: «cuenta» debe ser un UUID de la lista PRUEBA_USER_IDS. Sin lista, o con una cuenta fuera de ella, no envía nada.
// - Con {"simular":true} no envía: devuelve cuántos dispositivos recibirían y de qué servicio (Google o Apple), para revisarlo antes del primer envío.
// - No escribe en push_log ni en push_snooze: no altera los avisos reales.
// - El contenido sale de core.mjs (el mismo de push-tick v4.1): título «Ascenso», cuerpo «Tienes un recordatorio de Ascenso».
// Uso: POST {"tipo":"habito"|"kine","cuenta":"<uuid>","simular":true|false}.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { payloadFor } from "./core.mjs";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SUBJECT = "https://erosseta-cmyk.github.io/ascenso/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const { data: cfgRows, error: cfgErr } = await sb.from("push_config").select("key,value").in("key", ["vapid_public", "vapid_private"]);
  if (cfgErr) return json({ error: "config" }, 500);
  const c: Record<string, string> = {};
  for (const r of cfgRows ?? []) c[r.key] = r.value;
  // Primero la lista: sin cuentas válidas no se envía nada, tenga o no el secreto quien llama (interruptor de apagado).
  const ids = String(Deno.env.get("PRUEBA_USER_IDS") ?? "").split(",").map((x) => x.trim()).filter((x) => UUID.test(x));
  if (!ids.length) return json({ error: "sin_cuentas_de_prueba", sent: 0 }, 400);
  const secret = String(Deno.env.get("PRUEBA_SECRET") ?? "");
  if (secret.length < 32 || req.headers.get("x-prueba-secret") !== secret) return json({ error: "unauthorized", sent: 0 }, 401);
  if (!c.vapid_public || !c.vapid_private) return json({ error: "no_keys" }, 500);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_e) { body = {}; }
  const tipo = body.tipo === "kine" ? "kine" : "habito", cuenta = String(body.cuenta ?? "");
  if (!ids.includes(cuenta)) return json({ error: "cuenta_fuera_de_lista", sent: 0 }, 403);
  const { data: subs, error } = await sb.from("push_subs").select("endpoint,p256dh,auth,user_id,updated_at").eq("user_id", cuenta).eq("enabled", true);
  if (error) return json({ error: "subs", sent: 0 }, 500);
  // Para ligar cada suscripción a un teléfono: servicio, últimos 6 caracteres del endpoint y hora de registro (se activa un teléfono a la vez).
  const destino = (subs ?? []).map((s) => { let h = "?"; try { h = new URL(s.endpoint).host; } catch (_e) { /* */ } return { servicio: h, fin: String(s.endpoint).slice(-6), registrado: s.updated_at ?? null }; });
  if (body.simular === true) return json({ ok: true, simulado: true, tipo, cuenta: "…" + cuenta.slice(-4), dispositivos: destino.length, detalle: destino, sent: 0 });
  webpush.setVapidDetails(SUBJECT, c.vapid_public, c.vapid_private);
  let sent = 0, failed = 0;
  for (const s of subs ?? []) {
    // Hábito: usa un id de misión de esa cuenta ficticia, para que «Posponer» y «Abrir» se comporten como en un aviso real.
    let mid = "prueba-b3";
    if (tipo === "habito") {
      const { data: st } = await sb.from("app_state").select("data").eq("user_id", s.user_id).maybeSingle();
      const ms = Array.isArray(st?.data?.missions) ? st.data.missions : [];
      const m = ms.find((x: { id?: string; time?: string }) => x && x.id && x.time) ?? ms.find((x: { id?: string }) => x && x.id);
      if (m) mid = String(m.id);
    }
    const p = tipo === "kine"
      ? payloadFor({ mission_id: null, title: "Ascenso · revisa a un paciente", body: "(texto anterior, no se envía)" })
      : payloadFor({ mission_id: mid, title: "Ascenso · es la hora", body: "(nombre del hábito, no se envía)" });
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(p), { TTL: 600, urgency: "high" });
      sent++;
    } catch (_e) { failed++; }
  }
  return json({ ok: true, tipo, cuenta: "…" + cuenta.slice(-4), dispositivos: destino.length, detalle: destino, sent, failed });
});
