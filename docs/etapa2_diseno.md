# Ascenso · Etapa 2 · Diseño (sin implementar)

Relación entre la pauta del kinesiólogo y el Plan Ascenso. Solo diseño: se implementa cuando estén comprobadas, en un servidor real de ensayo, la persistencia de `freq` y la compatibilidad v78/v79.

## 1. Lo que hay hoy, y por qué no sirve

`rxWalkToday()` busca en la pauta un ejercicio que toque hoy y cuyo **nombre contenga «camin»**. Si lo encuentra, la caminata del Plan Ascenso queda «para consulta» y se sigue la del kine. Tiene tres fallas:
- deduce la relación por el nombre (prohibido): «Marcha lateral» no calza aunque restrinja la caminata, y «Caminar en punta de pies» calza aunque sea un ejercicio de fuerza;
- solo cubre caminata, no fuerza ni hábitos;
- no existe «restringe»: una indicación de reposo no frena el plan.

## 2. Modelo: la relación la pone el kinesiólogo, por ejercicio

Campo nuevo en cada ítem, opcional y guardado tal cual por `pro_assign` (comprobado en Etapa 1b: conserva campos nuevos):

```
rel = { t: "sustituye" | "complementa" | "independiente" | "restringe",
        a: ["caminata" | "fuerza" | "habito_actividad"],   // a qué parte del Plan Ascenso afecta
        hasta?: "AAAA-MM-DD",                                // solo «restringe»: fin de la restricción (opcional)
        nota?: texto ≤ 120 }                                 // solo «restringe»: qué se restringe, en palabras del kine
```

- Sin `rel` → **independiente**. Es el valor por defecto seguro: no oculta ni frena nada; el plan y la pauta coexisten.
- El editor pregunta la relación solo si el ejercicio podría tocar el plan: un selector «Relación con el Plan Ascenso» con las 4 opciones y «Independiente» marcado. Sin deducción por nombre ni por patología. Para no sumar burocracia, también se aplica a toda la pauta en bloque.
- Las pautas predeterminadas por patología traen `rel` como propuesta editable, igual que la frecuencia, hasta que la confirmas.

## 3. Comportamiento por relación (lo que ve el paciente)

| Relación | El día que toca el ejercicio del kine | Plan Ascenso | Hábito personal relacionado |
|---|---|---|---|
| Sustituye | Se hace el del kine | La actividad equivalente de ese día queda «para consulta», sin pedirla ni contarla como pendiente | Su meta se conserva, sin aviso ese día |
| Complementa | Se hacen los dos | Sin cambios | Sin cambios |
| Independiente | Sin relación | Sin cambios | Sin cambios |
| Restringe | (puede no tener ejercicio: es una indicación) | La actividad indicada en `a` queda **en pausa** hasta `hasta` o hasta que la quites. Arriba aparece «Tu kinesiólogo pidió no hacer X por ahora», con su nota. | En pausa, con el mismo aviso. No se puede marcar como pendiente, aunque sí documentar lo que realmente se hizo. |

Reglas transversales:
- **Restringe gana siempre**, igual que las pausas clínicas y las urgencias, que siguen por encima de todo.
- La app **nunca aumenta la dosis** de algo indicado por el kine. El progreso automático del Plan Ascenso (`progression`, «Subir un escalón») no se ofrece para actividades sustituidas o restringidas, ni ofrece la del kine.
- Un ejercicio del kine sustituido o restringido no da XP ni racha por «recuperarlo» otro día. Las rachas siguen el cálculo histórico, sin reinicio.
- Si dos pautas (dos kines) se contradicen en `rel`, gana la más restrictiva y el panel de ambos lo muestra.

## 4. Coherencia (lo que hay que probar al implementar)

Se prueba el mismo estado de pantalla en cada uno de estos momentos: antes y después de registrar, tras corregir un registro, al cambiar de pestaña (Mi día, Entreno, Plan, Evolución), al volver la conexión y al reabrir la app. Comprobaciones mínimas:
1. Sustituye: el contador de hoy no cuenta dos veces la caminata, y la del plan no aparece como pendiente.
2. Restringe con `hasta`: el día siguiente a `hasta`, la actividad vuelve sola; antes no aparece en «Empezar».
3. Restringe + hábito «Caminar 30 min»: el hábito queda en pausa y no avisa a las 19:00.
4. Quitar la restricción en el editor: vuelve en el siguiente refresco, sin perder registros.
5. Paciente con v78: `share_mine` adapta (la restricción va escrita en la dosis/nota) y el editor v78 no puede sobrescribir una pauta con `rel` (misma guarda que `freq`).
6. Sin `rel` en todas las pautas antiguas, el comportamiento es idéntico a hoy, salvo que **deja de deducirse por el nombre**. Esto es un cambio clínico visible: una caminata del kine que hoy sustituye a la del plan pasará a convivir con ella hasta que marques «Sustituye». Requiere tu aprobación.

## 5. Servidor (preparar en ensayo cuando toque)

- `app.rx_freq_ok` → `app.rx_item_ok` valida también `rel`.
- `push_rx_pending` y el aviso de hábitos excluyen lo restringido.
- `share_mine` (v78) escribe la restricción en la dosis o la nota.
- `pro_patients` v2: incluir `rxRun` (pendiente desde Etapa 1b) y el estado de las restricciones.

## 6. Preguntas para ti antes de implementar

1. ¿Qué partes del Plan Ascenso puede tocar una relación? Propuesta: caminata, fuerza y hábito de actividad física. ¿Algo más (respiración, equilibrio)?
2. Pautas antiguas: ¿quitar la deducción por nombre de inmediato (más seguro) o mantenerla hasta que marques la relación (sin cambio visible)?
3. «Restringe» sin fecha de término: ¿la dejamos indefinida hasta que la quites, o pedimos siempre una fecha de revisión?
