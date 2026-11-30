# Ascenso · Entrega del 30-11-2026 · Cierre de la Etapa 1b y Etapa 2 en ensayo

- Revisión de la app: **5a47500** (rama `beta-20261123`, desde 409f458).
- Revisión de las pruebas: **0c18f39** (rama `qa-tools`).
- Perfiles y cuentas ficticios. Nada aplicado en producción. v79 sin publicar.

Cómo se comprobó cada cosa:
- **C** = código;
- **S** = simulación (navegador con servidor simulado, o PGlite con las copias de producción);
- **V** = pantalla real de v78;
- **R** = servidor real de ensayo (no hecho);
- **F** = teléfonos físicos (no hecho);
- **U** = usuarios (no hecho).

## 1. Decisiones clínicas implementadas y su evidencia

| Decisión (30-11) | Qué hace la app | Prueba |
|---|---|---|
| 1. Identificada ≠ confirmada | Solo la frecuencia que confirmaste genera: «de hoy», «Empezar», aviso de las 19:00 y adherencia. Lo leído de la dosis va a «Frecuencia por confirmar» con su dosis intacta y, si aporta, «Según tu pauta: Lun · Mié». Se puede documentar si se hizo. | S: `t_etapa1c` §1 (12 comprobaciones), `t_freq`, `t_rxdias` (paridad app/servidor). Mutación: si lo identificado vuelve a ser obligación, 3 comprobaciones fallan. |
| 1. Seis categorías | Confirmada · identificada · desconocida · contradictoria · personalizada · suspendida. Las muestra el panel por ejercicio y en el resumen. | S |
| 1. Confirmación en bloque | Las identificadas llegan al editor como propuesta, marcadas una por una. Se ajusta lo necesario y **un solo guardado** confirma todo, con la fecha desde la que rige. | S: `t_etapa1c` (4 ejercicios, 1 guardado) |
| 1. «Adherencia pendiente de confirmar» | Sin frecuencias confirmadas no se muestra 0 %. | S |
| 2. Sin «Confirmo» | No se publica una pauta contradictoria. Hay dos caminos: «Usar la frecuencia de la dosis» o «Dejar X y cambiar la dosis a: …», con la sugerencia visible. Nada cambia sin tu toque. | S: `t_etapa1c` §2 (7), `t_freq` |
| 3. Ejecución adicional | El botón principal, ya completo, solo responde «Ya completaste las indicaciones de hoy. Recuerda respetar la frecuencia y los descansos indicados por tu kinesiólogo.». Aparte, «Registrar una ejecución adicional que ya hiciste» la documenta como «Ejecución adicional a la frecuencia indicada»: sin XP, sin pasar del 100 %, sin cambiar frecuencia ni progresión, y no se ofrece con pausa. El panel la muestra como información, no como alerta. | S: `t_etapa1c` §3 (7), `t_etapa1b` 02 |
| 9. Adherencia | Rango 2 a 3: hacer 2 cumple, hacer 3 está dentro y lo que pasa de 3 se informa como adicional. Cuentan las ejecuciones de lo que es varias veces al día. Los días de pausa no se esperan. Las correcciones descuentan. El día en curso solo suma lo hecho. Funciona al cruzar mes y año. Personalizada y suspendido no entran al %. | S: `t_etapa1c` §9 (7), `t_freq` |
| 10. Aviso de las 19:00 | Solo lo confirmado, solo si le toca y faltan ejecuciones. Con «cada 8 horas» no avisa si la próxima ya no cabe hoy. No avisa con pausa. Contenido genérico. | S: `t_compat_sql`, `t_push`, `t_push2`, `t_rxdias` |
| Etapa 2 | Ver §4. | S: `t_etapa2` (27). Mutación: sin relaciones fallan 11. |

## 2. Usuarios antiguos y nuevos

| Usuario | Qué ve después del cambio |
|---|---|
| Paciente con pauta antigua sin confirmar | Su pauta completa, con dosis y ejercicios intactos, en «Frecuencia por confirmar» con el mensaje aprobado. Puede documentar. **No ve contador de hoy ni «Empezar» hasta que confirmes.** Sus registros, XP y rachas no cambian. |
| Paciente con pauta confirmada | Contador de hoy, «Empezar», secciones de hoy y de esta semana, varias ejecuciones y aviso de las 19:00. |
| Paciente con Plan Ascenso y un ejercicio propio sin relación definida | La parte del plan que podría superponerse queda «Tu kinesiólogo aún no confirma si puedes hacer… junto con tus ejercicios», sin invitarla y sin afectar la racha. |
| Paciente que sigue en v78 | Con el SQL aplicado: lo confirmado diario o de días fijos, como siempre. Lo demás no se le cuenta hoy y aparece en «Tu pauta» con su frecuencia escrita y «hoy no toca». |
| Kinesiólogo en v79 | Banner por paciente con cada categoría y «Revisar y confirmar». En el editor: propuestas y relación con el plan. |
| Kinesiólogo en v78 | Puede ver. Si intenta editar una pauta nueva, se le pide actualizar y no se cambia nada. |
| Usuario nuevo (cuenta sin datos) | El registro pide año y mes de nacimiento; sin año no entra. No existe la pregunta de rango de edad (comprobado en `t_v43` A0). |

**[Seguro] Consecuencia que debes conocer:** mientras no confirmes, los pacientes con pautas antiguas pierden la guía diaria (contador y «Empezar»). La confirmación en bloque lo resuelve en un guardado por paciente.

## 3. Defectos

### Introducidos por mí en esta iteración y corregidos antes de entregar

1. La sugerencia de dosis dejaba «10 repeticiones, mié y» en «lun, mié y vie». `\b` no reconoce la «é». (S)
2. El panel decía «Las leída de la dosis» con un solo ejercicio.
3. Cambié sin pedírmelo el texto validado en B3 «Esta actividad está en pausa junto con tu plan.». Restituido. (Lo detectó `t_b2b3`.)
4. Contradicción entre tarjetas: el plan decía «aún no confirma la caminata» y el hábito, debajo, «la caminata de tu plan hoy es de 15 minutos». (V en captura; comprobación con mutación.)
5. Error de sintaxis en el SQL (un paréntesis de más).
5b. **Clasificación de la Etapa 2 demasiado amplia:** usaba los grupos de la biblioteca por condición del paciente (muletas, sin carga, postoperatorio), que mezclan ejercicios de todo tipo; una «Extensión de rodilla sentado» quedaba como posible superposición con la caminata. Ahora solo cuentan los grupos por tipo de ejercicio. (Lo detectó `t_v79d` en la regresión; prueba nueva `t_etapa2` 2b.)
6. En pruebas:
   - escribí una comprobación con `||true` (siempre pasaba); la eliminé antes de correrla;
   - un reemplazo no se aplicó y una comprobación quedó sin existir; lo detectó el conteo de «ejecutadas».

### Que ya existían y corregí

7. **Editor: pasar de «3 veces por semana» a «Todos los días» dejaba «3 veces al día».** El número se arrastraba entre tipos de frecuencia. Venía desde la Etapa 1.
8. Un ejercicio identificado con días guardados desaparecía de Mi día los otros días.
9. La adaptación para v78 de 409f458 mostraba «Todos los días» junto a «No es diario». Rehecha y comprobada en la pantalla real de v78.
10. El panel podía contar una ejecución corregida si llegaba una lista vieja. Ahora descuenta las correcciones.
11. **27 archivos de prueba no se corrían y no lo informé.** 13 se incorporaron a la regresión y 14 quedan omitidos con su motivo (al final del resumen de regresión).
12. `t_fix` y `t_tpl` guardaban pautas sin frecuencia: actualizadas a la regla de la Etapa 1. `t_aud2` E revisaba si un botón existía y no si frenaba: ahora prueba el freno real (con dolor 8, tocar un ejercicio no lo abre).

### Que ya existían y quedan ABIERTOS (fallan en la regresión a propósito)

13. `t_aud2` A1: al cerrar sesión quedan en el teléfono `ascenso.alarm` y contadores `ascenso.ux.*`. Privacidad, Etapa 4.
14. `t_aud2` B: quien ingresa una fecha de menor queda en el formulario sin «Cerrar sesión» visible. Puede corregir la fecha, pero no salir. L1 / Etapa 5.
15. `t_aud2` C: una cuenta antigua marcada como menor sigue tratada como menor al cumplir 18. Requiere tu decisión.
16. Accesibilidad automática (`t_axe`, igual que en 409f458):
    - 2 violaciones: el nombre accesible de la barra del plan no incluye su texto visible, y 3 enlaces del editor miden menos de 24 px;
    - 19 controles de menos de 44 px en el modo simple.

    Etapa 5.
17. v78 no puede quitar «Marcar como hecho hoy» de un ejercicio suspendido (limitación de v78).

## 4. Etapa 2 en ensayo

- **Se eliminó la deducción por nombre.** La relación la defines tú por ejercicio: sustituye, complementa, independiente, restringe o pendiente de definir. Las partes que toca son la caminata del plan, la fuerza del plan y los hábitos de actividad física.
- **Sin relación definida:**
  - si el ejercicio puede superponerse, queda **pendiente de definir**. Eso se sabe por el grupo de la biblioteca al que pertenece (solo grupos por tipo de ejercicio: resistencia aeróbica → caminata; marcha y transferencias → caminata y fuerza; glúteos, tren superior, core, cadera y rodilla, tobillo, Aquiles, columna, hombro → fuerza; los grupos por condición —muletas, sin carga, postoperatorio— no se usan) o porque es un ejercicio propio de contenido desconocido;
  - si no hay superposición relevante (vestibular, coordinación, equilibrio, respiración), es independiente sin pedir nada.
- La biblioteca puede proponer (por ejemplo, «Caminata en bloques» → «Sustituye · caminata»), pero la propuesta no rige hasta que tocas «Usar la propuesta».
- **Prioridad:** pausa clínica > restringe > pendiente > sustituye.
- **Hábitos físicos:**
  - con «restringe» o «sustituye» quedan en pausa, visibles y sin borrar;
  - no restan racha, aunque la app no se abra esos días;
  - no avisan, ni en el teléfono ni desde el servidor;
  - los no físicos siguen disponibles.
- Coherencia comprobada antes y después de registrar, al corregir, al cambiar de pestaña y al reabrir la app.

### Esquema de `rel` (cada ejercicio de la pauta, opcional)

```
rel = { t: "sust" | "comp" | "indep" | "restr" | "pend",
        a?: ["caminata" | "fuerza" | "habito"]   (1 a 3; obligatorio en sust, comp y restr)
        hasta?: "AAAA-MM-DD"                      (solo restr)
        nota?: texto ≤ 120                        (solo restr)
        desde?: "AAAA-MM-DD" }                    (lo pone el editor al definirla o cambiarla)
Sin rel: pendiente si el ejercicio puede superponerse (por su grupo de la biblioteca o por ser propio); si no, independiente.
```

Se valida igual en la app (`rxRelOk`) y en el servidor (`app.rx_rel_ok`, llamada desde `pro_assign`).

### Las tres preguntas del documento Recorrido (textuales), con alternativas y recomendación

**Pregunta 1.** «¿Qué partes del plan puede tocar una relación? Propuesta: caminata, fuerza y hábito de actividad física.»

| Alternativa | Consecuencia |
|---|---|
| A. Caminata, fuerza y hábitos (implementado) | Cubre tu ejemplo de tres caminatas. La fuerza incluye la rutina de Ascenso. |
| B. Agregar equilibrio y respiración | Más control, pero esas partes del plan hoy no son sesiones separadas: habría que crearlas. |
| C. Solo caminata y fuerza | Más simple, pero las metas personales podrían contradecir una restricción. |

Recomendación: **A** [Probable]. Es lo que hoy existe en el plan, y B agrega funciones nuevas sin necesidad comprobada.

**Pregunta 2.** «Pautas antiguas: ¿quitar ya la deducción por nombre (más seguro, cambio visible: la caminata del kinesiólogo pasa a convivir con la del plan hasta que marques «Sustituye») o mantenerla hasta que marques la relación?»

**Corrección mía:** con tu regla nueva de «pendiente de definir», la caminata del plan **no pasa a convivir**: queda «por confirmar con tu kinesiólogo», sin invitarla. Es más conservador de lo que escribí en esa pregunta.

| Alternativa | Consecuencia |
|---|---|
| A. Quitarla ya (implementado, como autorizaste) | Ninguna deducción clínica por nombre. El paciente con caminata propia ve su plan «por confirmar» hasta que marques la relación. |
| B. Mantenerla hasta que marques | Menos cambios visibles, pero sigue el error de «Marcha lateral» y «Caminar en punta de pies». |

Recomendación: **A** [Seguro: B mantiene un error conocido].

**Pregunta 3.** «Restringe sin fecha de término: ¿indefinida hasta que la quites, o fecha de revisión obligatoria?»

| Alternativa | Consecuencia |
|---|---|
| A. Indefinida, fecha opcional (implementado) | Rápido de indicar. Riesgo: restricciones olvidadas que frenan el plan por meses. |
| B. Fecha obligatoria | Obliga a revisarla, pero suma un paso cada vez. |
| C. Indefinida, con aviso en el panel a los 30 días | Sin burocracia al indicarla y sin olvidos. No está implementado. |

Recomendación: **C** [Probable]. **Ninguna de las tres está aprobada hasta que la revises.**

**Preguntas nuevas que surgieron (también tuyas):**

4. Ejercicios propios sin relación: hoy dejan **pendiente la caminata y la fuerza del plan**. Es lo más conservador, pero frena el plan hasta que definas la relación. ¿Lo mantienes?
5. ¿Qué grupos de la biblioteca se superponen con qué parte del plan? La tabla está en el código (`RXREL_G`) y en este documento. Es una clasificación clínica que debes revisar.
6. La clasificación de los hábitos del paciente como «físicos» o «de caminar» usa palabras de su nombre: es la misma regla aprobada para la pausa B2. Esto no es deducir la relación clínica, pero lo dejo a la vista.

## 5. Estado de las etapas

| Etapa | Estado |
|---|---|
| 1b · cierre | Implementada y probada en simulación (S, V). Falta R. |
| 2 · coherencia clínica | Implementada en ensayo (S). Pendiente: tu revisión de las preguntas 1 a 6. |
| 3 · persistencia y sincronización | No iniciada: requiere un servidor real de ensayo. |
| 4 · seguridad y privacidad | No iniciada. Abiertos: 13, RLS, permisos, Ley 21.719. |
| 5 · experiencia de usuario | Parcial (Mi día y modo simple). Abiertos: 14, 16. |
| 6 · teléfonos físicos | No iniciada (B3, alarmas, Posponer). |
| 7 · piloto supervisado | No iniciada. |
| 8 · publicación gradual | No iniciada. |
| 9 · evaluación comercial | No iniciada. |

## 6. Bloqueos abiertos

Ninguno se considera aprobado:
- seguridad del backend y RLS, permisos de funciones, aislamiento entre cuentas, acceso profesional y revocación;
- dispositivos compartidos y datos locales tras cerrar sesión (defecto 13);
- recuperación de cuentas;
- datos pendientes de sincronización en un servidor real;
- privacidad de notificaciones, alarma local, «Posponer» y avisos profesionales;
- vista del cuidador;
- respaldos, restauración y gestión de incidentes;
- protección de datos y Ley 21.719;
- compatibilidad v78/v79 en un servidor real;
- pruebas físicas Android e iPhone y B3;
- accesibilidad manual;
- piloto supervisado.

## 7. Recomendación sobre los próximos pasos [Probable]

1. Revisa y decide las preguntas 1 a 6. Mientras no lo hagas, la Etapa 2 queda en ensayo.
2. Etapa 3 primero: un **servidor real de ensayo** (proyecto Supabase aparte o rama, con cuentas ficticias) para comprobar:
   - persistencia de `freq`, `rel` y `rxRun`;
   - el SQL de compatibilidad;
   - la reversión R1 y R2;
   - dos dispositivos.

   Ninguna funcionalidad de las etapas 1b y 2 debería considerarse cerrada sin eso.
3. Corregir los defectos abiertos 13 a 15 antes del piloto: son de privacidad y de acceso, y son pequeños.
4. No agregar funciones nuevas hasta pasar la Etapa 3. Lo que queda es verificación y defectos.
