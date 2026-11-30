# Ascenso · Etapa 1b · Auditoría técnica (ensayo)

Revisión de la app: **1af8bc7** (rama beta-20261123). Revisión de las pruebas: **b640d98** (rama qa-tools).
Todo con datos ficticios. Nada aplicado en producción. v79 sigue sin publicar.

## 1. Lectura de `pro_assign` en producción (solo lectura, 29-11)

Copias textuales en `supabase/sql/prod_copia_29-11/` (`pro_assign`, `save_state_v2`, `share_mine`).

| Pregunta | Respuesta | Evidencia |
|---|---|---|
| ¿Conserva `freq`? | Sí. Guarda `p_items` tal cual (`update shares set rx = p_items`). Conserva cualquier campo, incluidos los futuros. | t_compat_sql «Producción: conserva freq de todos los tipos» |
| ¿Días específicos? | Sí, valida 1 a 7 valores 0–6. | idem |
| ¿Arreglos vacíos? | **Los rechaza** (`days: []` → error). v79 nunca los envía. | «Producción: rechaza days vacío» |
| ¿7 días explícitos? | Sí. | idem |
| ¿Varias al día, rangos, personalizada, intervalos, fecha de inicio, suspendido? | Se guardan, porque no se miran. | idem |
| ¿Valida `freq`? | **No.** Acepta `{"k":"week","n":"tres"}`. | «Producción: NO valida freq» |
| ¿Límite de tamaño? | 6000 caracteres. Una pauta de 12 ejercicios con campos al máximo mide 4716 sin frecuencia y **6084 con frecuencia personalizada**: se rechaza con «Máximo 12 ejercicios», que no explica el motivo. | «Producción: la pauta máxima CON frecuencia…» |
| ¿Protege contra un editor v78? | **No.** Un kine con v78 que edita la pauta la sobrescribe y **borra `freq`**. | «Producción: un editor v78 sobrescribe…» |

Funciones relacionadas (solo lectura):
- `share_mine`: entrega `rx` tal cual. v78 ignora `freq` y rotula «Todos los días» todo lo que no trae `days` (`rxOn`/`rxDaysTxt` de v78, leído en e292dd7).
- Trigger `app.rx_hist`, `pro_rx_history`: copian `rx` tal cual. El historial conserva `freq`.
- `pro_patients`: entrega `rx` y `rxDone`, **no** `rxRun`. El panel de v79 no ve las ejecuciones múltiples hasta que exista `pro_patients` v2 (pendiente).
- `save_state_v2`: guarda el estado completo. Un cliente v78 no conoce `rxRun`/`rxRunDel` y, al guardar, **los borraría**.
- `push_due_v2` (producción, aviso de las 19:00): trata como diario todo ítem sin `days`, así que un semanal o «por confirmar» definido solo con `freq` **avisaría todos los días**. Corregido en `b2b3_avisos_PENDIENTE.sql` (no aplicado).

Leer el código no prueba la persistencia efectiva. La simulación usa PGlite (Postgres) con las copias textuales. Falta la prueba en un servidor real de ensayo con cuentas ficticias.

## 2. Esquema de `freq` (cada ítem de la pauta)

```
freq = { k, ...campos según k, since? }
  daily  { n: 1..12, h?: 1..23 }      n veces al día; h = intervalo obligatorio en horas (24 % h == 0 y 24/h == n)
  days   { d: [0..6] (1–7, sin repetir), n: 1..12, h? }   d: 0=domingo
  week   { n: 1..50, max: 0 | n+1..50 }  n veces por semana (max>0: rango n a max), sin días fijos
  alt    { start?: "AAAA-MM-DD" }       día por medio; con start se calculan los días
  every  { e: 3..60, start? }           cada e días (e=2 se guarda como alt)
  custom { t: 3..80 caracteres }        texto exacto del kinesiólogo; nunca genera obligación
  susp   {}                             suspendido: visible, no se marca, no avisa, no cuenta
  since? "AAAA-MM-DD"                   desde qué día rige (lo pone el editor al confirmar o cambiar la frecuencia)
Derivados en la app (no se guardan): pend (desconocida), contra (días guardados contradicen la dosis).
```

Para v78 el editor también escribe `days`: los días de `days` o `[0..6]` en `daily`.

Registro de ejecuciones (estado del paciente):

```
rxDone[día][ejercicio]   = hora de la primera ejecución   (lo que leen v78 y la adherencia histórica)
rxRun[día][ejercicio]    = [{id, at}]                     cada ejecución con id único y hora real
rxRunDel[día]            = ["ejercicio|id"]               lápidas de las correcciones (últimas 60)
```

Fusión entre dispositivos: unión por `id`, filtrando las lápidas. Repetir la fusión no duplica y el orden no importa. Una corrección no revive. Varios toques seguidos en 1,5 s cuentan una vez.

## 3. Adherencia vigente (método 2, desde el 30-11-2026)

- **Solo entra al % lo que tú confirmaste** (`freq` puesta en el editor).
- Lo leído de la dosis («identificada»), lo desconocido, lo contradictorio, lo personalizado y lo suspendido se informan aparte y **no entran al %**.
- La ventana empieza en la fecha más tardía entre: hace 6 días, el 30-11 y `since`. No se esperan ejecuciones anteriores a la indicación.
- **Día en curso:** no se cuenta como incumplido. Hoy solo suma lo ya hecho (hasta n); lo que falta de hoy entra recién al día siguiente.
- **Varias al día:** se cuentan ejecuciones. «2 veces al día» × 7 días = 14 esperadas; cada día aporta como máximo n.
- **Semanal / rango:** se espera `n` (el mínimo del rango) en una semana completa desde `since`. Con menos de 7 días no se espera nada: «pauta reciente».
- **Día por medio o cada N con fecha de inicio:** solo los días que tocan. Sin fecha de inicio, se cuenta como semanal.
- **Fuera de calendario:** no suma al cumplimiento; se informa como «fuera de calendario».
- **Registros reales:** siempre se informan, aunque la frecuencia no esté confirmada.
- Sin nada calculable, se muestra «7 días: por confirmar» y nunca un porcentaje.
- **Lo histórico no cambia:** las semanas anteriores al 30-11 del informe usan el método 1, el mismo código. Lo comprueba t_freq.
- Cambio de pauta a mitad de semana: el nuevo `since` hace que solo se espere desde el cambio (t_freq: de 2 a 3 veces al día hace 2 días → 2 días cerrados × 3 + lo hecho hoy).

**Decisión clínica para ti:** que lo «identificado» (leído de la dosis, sin tu confirmación) no entre al % significa que los pacientes con pautas antiguas verán «por confirmar» hasta que confirmes cada pauta. Es lo más conservador. Si prefieres incluirlo, se cambia en una línea.

## 4. Compatibilidad v78/v79 (`supabase/sql/etapa1_compat_PENDIENTE.sql`, no aplicado)

| Riesgo | Protección | Prueba |
|---|---|---|
| v78 (editor) borra `freq` | `pro_assign` rechaza una edición sin `freq` si la pauta guardada ya la tiene, con el mensaje «actualiza la app» | t_compat_sql |
| v78 crea pauta nueva | Sigue funcionando (sin `freq`) | t_compat_sql |
| `freq` inválida | `app.rx_freq_ok` la rechaza (7 formas inválidas probadas) | t_compat_sql |
| Pauta máxima con frecuencia | Límite 9000 | t_compat_sql |
| v78 (paciente) muestra un semanal como diario | `share_mine` (v78) entrega la pauta adaptada: frecuencia escrita **al inicio** de la dosis («No es diario: 2 a 3 veces por semana…»), días fijos como `days`, suspendido como «Suspendido por ahora: no lo hagas». v79 usa `share_mine_v2` (sin adaptar) y, si no existe, vuelve a `share_mine`. | t_compat_sql, t_etapa1b 15 |
| v78 borra ejecuciones al guardar | `save_state_v2` conserva `rxRun`/`rxRunDel` si llegan ausentes | t_compat_sql |
| Fusión v78→v79 | v79 conserva sus ejecuciones al fusionar con un estado de v78 | t_etapa1b 15 |
| Cuenta, hábitos, puntos, rachas | No se tocan: ningún cambio de formato ni migración | regresión completa |

**Riesgo residual [Seguro]:** v78 seguirá poniendo «Todos los días» junto a la dosis adaptada y contando como diario en su propio cálculo. La salida real es que v78 se actualice: tiene `controllerchange` → recarga al abrir con conexión, diferida si hay un formulario abierto. El panel de un kine con v78 lee `pro_patients` (sin adaptar), así que también calcularía mal hasta actualizarse.

**Reversión (con los datos nuevos):** volver a las copias de `prod_copia_29-11/` y borrar `share_mine_v2`. Los `freq`, `since`, `rxRun` y `rxRunDel` ya guardados quedan en los datos sin hacer daño: v78 no los lee y sigue usando `dose`, `days` y `rxDone`, que v79 sigue escribiendo. No hay migración que deshacer ni registro que se pierda.

## 5. Aviso de las 19:00 (`b2b3_avisos_PENDIENTE.sql`, no aplicado)

Avisa solo si toca hoy: diario, días fijos, o día por medio / cada N con fecha de inicio. Además, deben faltar ejecuciones (`rx_count < rx_need`), contando las correcciones. Nunca por semanal, rango, personalizada, suspendida o por confirmar. Se mantienen las reglas previas (pausa clínica, permiso, contenido genérico). Pruebas: t_compat_sql (6), t_push, t_push2, t_rxdias (paridad app/servidor, 277 ítems × 7 días).

## 6. Pruebas antiguas modificadas y su motivo

| Archivo | Antes | Ahora | Motivo |
|---|---|---|---|
| t_v43 | Clic en «Ahora no» del rango de edad | Comprobaciones retiradas (anotadas como RETIRADO) + 2 nuevas | Desde Ola 1 la fecha de nacimiento es obligatoria y ese botón no aparece en ningún camino. El clic esperaba 30 s y la prueba se caía: **las 4 comprobaciones siguientes nunca corrieron**, aunque el resumen decía FAIL=0. Ese es el TimeoutError. |
| t_v46 | `freq` sin `since` | con `since` = hoy | La frecuencia ahora guarda desde cuándo rige |
| t_freq | Una marca en «3 veces al día» = hecho | Registra las 3 | Varias ejecuciones (requisito 2) |
| t_freq | Guardar «todos los días» con Lun·Mié pasaba | Verifica el bloqueo y lo resuelve corrigiendo la dosis | Contradicción dosis/frecuencia (requisito 7) |
| t_freq | Pauta sin frecuencia = misma cifra que método 1 | «por confirmar», sin % | Requisito 4 (23:37) contradice D1 (22:29) para el cálculo vigente. Lo histórico se sigue comprobando igual. |
| t_freq | Etiqueta «Frecuencia por confirmar» junto al ejercicio | Bajo el título del grupo, una sola vez | El rótulo salía 3 veces seguidas (título, etiqueta, recuadro): exceso de texto para personas mayores |
| (app) modo simple | Nota «Los que no son para un día fijo…» y recuadro por confirmar antes del botón | Contador → «Empezar mis ejercicios» → secciones; recuadro dentro de «Frecuencia por confirmar» | Requisito 6: menos texto antes de la acción principal |
| t_hoy | Nota «1 ejercicio no es para un día fijo» | Sección «Ejercicios de esta semana» | Requisito 6 |
| lib.js | Salida 0 aunque fallara una comprobación | Salida 1 | Para que el código de salida sea evidencia |

## 7. Decisiones que te corresponden

1. Lo «identificado» (leído de la dosis) fuera del % (§3).
2. «Confirmo la frecuencia elegida» en el editor: permite guardar una contradicción sin corregir la dosis. Sirve si el lector se equivoca, pero el paciente vería ambas cosas. Alternativa: exigir siempre corregir la dosis.
3. Una 4.ª ejecución de «3 veces al día» se puede registrar (es actividad real), pero se responde «no hace falta hacer más». ¿O bloquearla?
4. Dos dispositivos que registran la misma ejecución real cuentan 2 (no hay forma de distinguirlas). Se corrige con «Quitar la última».
