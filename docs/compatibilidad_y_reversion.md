# Ascenso · Compatibilidad v78/v79, actualización segura y reversión (ensayo)

Nada de esto está aplicado en producción. El SQL está en `supabase/sql/` (`b2b3_avisos_PENDIENTE.sql` y después `etapa1_compat_PENDIENTE.sql`).

Cómo se comprobó cada cosa:
- **C** = leyendo el código;
- **S** = en la simulación del servidor (PGlite con las copias textuales de producción);
- **V** = en la pantalla real de v78 (código de e292dd7, con perfiles ficticios).

Nada se comprobó todavía en un servidor real de ensayo, en teléfonos físicos ni con usuarios.

## 1. Cómo se actualiza v78 hoy, según su propio código [Seguro, C]

- El service worker de v78 sirve `index.html` **red primero** (`fetch(..., {cache:"no-store"})`). Cualquier apertura o recarga con conexión ya trae la versión nueva.
- Con la app abierta, revisa si hay actualización cada vez que vuelve a la vista (`visibilitychange`) y cada 30 minutos. Al cambiar el service worker, se recarga sola, salvo que haya un formulario abierto: en ese caso muestra «Hay una versión nueva de Ascenso».
- Sin conexión, v78 sigue con la pauta y el estado que tenía guardados. No puede recibir una pauta nueva, así que no puede malinterpretarla.

**Conclusión:** el hueco es estrecho, pero real:
- v78 abierta y visible sin interrupción (hasta 30 minutos);
- o con un formulario abierto;
- y que en ese momento reciba una pauta nueva.

Ahí es donde el servidor tiene que proteger.

## 2. Qué protege el servidor y qué no

| Situación | Protección | Garantizado desde el servidor | Evidencia |
|---|---|---|---|
| v78 recibe una pauta con frecuencias nuevas | `share_mine` (lo que llama v78) entrega la pauta **adaptada**. Lo confirmado diario o de días fijos llega con sus días. Lo demás llega con `days:[-1]` (ningún día) y la frecuencia escrita al inicio de la dosis («No es diario: …», «Frecuencia por confirmar…», «Suspendido por ahora: …»). Lo leído de la dosis como diario sin confirmar llega como siempre, igual que su dosis. | Sí, en cuanto se aplique el SQL | S + V: Mi día no invita a nada no diario. «Tu pauta» muestra los 11 ejercicios con su dosis, «hoy no toca» donde corresponde y ninguna frecuencia junto a su contraria (`t_v78view.js`, 14 comprobaciones). |
| Kinesiólogo edita desde v78 | `pro_assign` rechaza la edición sin `freq` de una pauta que ya la tiene, y también la pauta adaptada. Mensaje: «Esta pauta usa la versión nueva de Ascenso. Cierra y vuelve a abrir la app con internet… No se cambió nada.» | Sí | S |
| Panel de un kine con v78 | `pro_patients` (v78) entrega la pauta adaptada: su panel no cuenta como diario lo que no lo es. | Sí | S |
| Registros pendientes de un v78 que vuelve a la red | `save_state_v2` conserva `rxRun`/`rxRunDel` si v78 guarda sin ellos. v79 conserva sus ejecuciones al fusionar con un estado de v78. | Sí | S + simulación del cliente |
| Varios dispositivos | Unión por identificador de cada ejecución. Las correcciones dejan una lápida que impide revivirlas. Repetir la fusión no duplica. | Sí (en el cliente) | Simulación del cliente (`t_etapa1b.js`) |
| Cuenta, historial, hábitos, XP, rachas, membresía, preferencias, vínculo con el kine | No se cambia el formato de nada de eso ni se migra nada. Los campos nuevos se agregan; nada se borra. | Sí | Regresión completa |
| Aviso de las 19:00 | Solo lo confirmado. Respeta el intervalo «cada H horas», las pausas y las restricciones de la Etapa 2. | Sí, cuando se aplique | S |
| Teléfono con v78 **sin conexión indefinidamente** | Ninguna: no recibe nada. Sigue con la pauta anterior, coherente para su versión. | **No** | — |
| v78 abierta y visible sin interrupción, con un formulario abierto | El servidor ya le entrega lo adaptado. La recarga ocurre al cerrar el formulario o volver a la vista. | Parcial | C |
| Suspendido visto en v78 | La dosis dice «Suspendido por ahora: no lo hagas», pero v78 no puede quitar su botón «Marcar como hecho hoy». Sirve para documentar lo que realmente se hizo. | **No** (limitación de v78) | V |
| Recordatorio 19:00 de producción **antes** de aplicar el SQL | `push_due_v2` actual avisa por ejercicios sin días como si fueran diarios. | **No** hasta aplicar `b2b3_avisos_PENDIENTE.sql` | C (lectura del 30-11) |

**Versión mínima compatible:** a v78 no se le puede agregar ese mecanismo, porque su código ya está en los teléfonos. Para las versiones siguientes propongo que `share_mine_v2` informe una versión mínima y que v79+ se recargue sola si es menor. No está implementado: requiere tu aprobación.

## 3. Orden de despliegue propuesto (requiere tu autorización)

1. Respaldo de la base de datos.
2. Aplicar `b2b3_avisos_PENDIENTE.sql`.
3. Aplicar `etapa1_compat_PENDIENTE.sql`. Desde aquí, v78 ve la pauta adaptada y no puede sobrescribir.
4. Publicar v79 en beta con un perfil ficticio y comprobar con la cuenta de prueba en un servidor real.
5. Publicar a pacientes.

## 4. Reversión

| Paso | Qué hace | Riesgo | Datos |
|---|---|---|---|
| R1 · Cliente | Volver a la revisión anterior **con un service worker de nombre nuevo** (por ejemplo `ascenso-v80` con el código anterior), para que los teléfonos la tomen. **Mantener** el SQL de compatibilidad. | Ninguno clínico: v78 sigue recibiendo lo adaptado. | No se pierde nada. |
| R2 · SQL | Volver a las copias de `prod_copia_29-11/` y borrar `share_mine_v2`/`pro_patients_v2`. **Solo si** esta consulta da 0: `select count(*) from public.shares where revoked_at is null and jsonb_typeof(rx)='array' and exists(select 1 from jsonb_array_elements(rx) x where x.value ? 'freq' or x.value ? 'rel');` (cuenta pautas; no lee contenido clínico; requiere autorización). | Si da más de 0, v78 volvería a ver lo semanal como diario. Eso reintroduce una frecuencia clínicamente incorrecta, así que **no se hace**. | No se pierde nada: `freq`, `rel`, `rxRun`, `rxRunDel` quedan guardados. |

La reversión del SQL se comprobó en la simulación:
- con pautas nuevas guardadas, la consulta previa las detecta;
- se confirmó que v78 volvería a recibir el semanal sin días;
- no se perdió ningún dato.

Falta ensayarla en un servidor real.
