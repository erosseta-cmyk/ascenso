# Evidencia para usar `exN` como indicador de procedencia de un 0 en dolor o esfuerzo

Revisado el 29-11-2026 sobre el historial del repositorio `erosseta-cmyk/ascenso` (archivo `index.html`), sin consultar registros de producción.

## Qué se quiere distinguir

Un 0/10 guardado en una sesión puede ser una respuesta elegida por la persona o un valor por defecto de un formulario que no obligaba a elegir. El valor visible no distingue esos dos casos. El resumen PDF solo trata un 0 como **respuesta explícita demostrable** cuando el propio registro trae evidencia de que lo guardó un formulario que obligaba a elegir. Si no, lo marca como **origen incierto**.

## Hechos comprobados en el repositorio

1. **El formulario exige elegir en todas las versiones del repositorio.** Las 89 versiones de `index.html` (desde f42c25f, 06-10-2026, hasta la candidata actual) contienen la validación `if(l.borg==null||l.pain==null)return toast("Marca tu esfuerzo y tu dolor de 0 a 10.")`, y el formulario parte con `view.log={result:"",borg:null,pain:null}`. En ninguna de ellas se guarda una sesión con dolor o esfuerzo sin elegir.
2. **`exN` aparece en 4363b7b (21-10-2026, v22).** La versión anterior no contiene `exN`. Desde 4363b7b, toda sesión nueva se guarda con la clave `exN` (4 en fuerza en la etapa 2; 0 en caminata).
3. **`exN` se escribe solo al crear la sesión desde ese formulario** (`const exN=tt==="fuerza"?…:0` dentro de `logForm`). Ninguna otra parte del código agrega `exN` a un registro existente. La sincronización une sesiones por `id` sin agregar campos. «Corregir el registro de hoy» borra la sesión y obliga a registrarla de nuevo con el mismo formulario.
4. **El anexo del generador anterior (0527773 y v78) imprimía «N de M ejercicios» solo si `x.exN` era distinto de 0.** Por eso, en un PDF anterior, una fila de fuerza con «4 de 4 ejercicios» demuestra que ese registro tenía `exN`. Una fila de caminata no lo demuestra: con `exN=0` o sin `exN` se ve igual.

Conclusión: un registro que trae la clave `exN` fue guardado por una versión que obligaba a elegir dolor y esfuerzo. Su 0 es una respuesta explícita.

## Lo que esta evidencia no cubre

- **Sin `exN`, la procedencia es desconocida.** No se sabe qué versión guardó el registro, ni si exigía elegir. Puede ser una versión anterior a v22 todavía guardada en el teléfono. La fecha del registro, por sí sola, no lo demuestra.
- **Versiones anteriores al repositorio** (antes del 06-10-2026): no hay código para revisar.
- **Un valor mayor que 0** cuenta como elegido aunque no haya `exN`, porque el valor por defecto que se investiga es 0.
- **No es una prueba contra manipulación.** El estado lo escribe el cliente; alguien que edite su propio estado podría agregar `exN`. Para eso haría falta guardar en el servidor la versión del formulario con cada sesión, y eso es otra decisión.

## Cómo se aplica al caso del 27-11-2026

- **Fuerza (5 sesiones):** el anexo original muestra «4 de 4 ejercicios», así que esos registros tienen `exN`. Su dolor 0/10 y su esfuerzo 0/10 o 1/10 son respuestas explícitas.
- **Caminatas (8 sesiones):** el anexo no permite saber si había `exN`. Sus 0/10 quedan como «origen incierto».
- **Resultado en el resumen:** «valor registrado en 13 de 13 sesiones», «respuesta explícita demostrable en 5 de 13» y «8 ceros de origen incierto», tanto en dolor como en esfuerzo.
