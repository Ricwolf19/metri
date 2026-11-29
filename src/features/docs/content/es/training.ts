import type { DocSection } from '../../types';

export const training: DocSection[] = [
  {
    id: 'progressive-overload',
    category: 'training',
    title: 'Sobrecarga progresiva',
    tags: [
      'sobrecarga progresiva',
      'hipertrofia',
      'fuerza',
      'programación',
      'aproximación',
      'registro',
    ],
    body: `El músculo y la fuerza solo crecen cuando le pides al cuerpo más de lo que está
acostumbrado. Eso es la **sobrecarga progresiva**: un aumento gradual y sostenido
de la demanda de entrenamiento en el tiempo. Lo demás son detalles.

## Formas de añadir carga

No solo progresas añadiendo peso. En orden aproximado de prioridad:

1. **Añade repeticiones** con el mismo peso.
2. **Añade peso** al llegar al tope de tu rango de reps.
3. **Añade series** (más volumen semanal).
4. **Mejora técnica / rango de movimiento.**
5. **Reduce el descanso** o acércate más al fallo.

> **Consejo:** Elige *una* palanca por bloque. Intentar subir peso, reps y series a la vez es como te estancas y te lesionas sin motivo.

## Encuentra el peso con series de aproximación

Nunca llegues al peso de trabajo en frío. Las series de aproximación
(calentamiento) hacen dos cosas: calientan las articulaciones y te dicen cuál es
el peso de trabajo de hoy. Cada una se queda lejos del fallo — unas **10 reps en
reserva** — y ninguna cuenta como volumen.

| Serie de aproximación | Carga (del peso de trabajo) |
| --------------------- | --------------------------- |
| 1                     | ~20%                        |
| 2                     | ~40%                        |
| 3                     | ~60%                        |
| 4                     | ~80%                        |
| Serie efectiva        | 100%                        |

Si la serie al 80% pesa más de lo normal, quita un poco al peso de trabajo de hoy:
la aproximación ya te avisó. En un ejercicio nuevo, la aproximación es también la
forma de descubrir el peso correcto desde el principio.

## Series fijas vs series descendentes

| Esquema             | Ejemplo | Peso                                   |
| ------------------- | ------- | -------------------------------------- |
| Series fijas        | 3×8     | quita ~5% por serie para seguir en 8   |
| Series descendentes | 8-6-4   | el mismo peso; la fatiga baja las reps |

Con series fijas, si mantienes el peso sacas 8, luego 7, luego 6. Recortar ~5%
por serie mantiene cada serie en el objetivo. En las descendentes la caída *es* el
plan, así que el peso no se toca.

## Doble progresión

Un esquema simple y duradero para hipertrofia:

- Elige un rango de reps, p. ej. **8–12**.
- Mantén el peso hasta llegar a **12 reps en todas las series**.
- Entonces sube el incremento más pequeño y vuelve hacia 8.

## El ciclo del registro

No puedes sobrecargar lo que no mides. Anota **peso × reps** de cada serie y en la
siguiente sesión supera esa entrada: mismo peso con una rep más, o un poco más de
peso con las mismas reps. ¿Te pasaste del objetivo (14 donde tocaban 12)? Sube el
peso un poco. ¿Te quedaste corto? Bájalo un poco. Solo llevar el registro ya
mejora el rendimiento por sí mismo. Usa la
[calculadora de 1RM](/es/herramientas/calculadora-1rm) para comparar series
duras en distintos rangos de reps.

## Ajusta despacio

El cuerpo responde mejor a cambios pequeños semana a semana que a cambios
grandes. Modifica el plan — ejercicios, series, rangos — solo tras un **estancamiento
real de 3–4 semanas**, no tras una mala sesión.

## Cuándo bajar el pie

El progreso no es lineal. Cuando el rendimiento cae 2–3 sesiones seguidas pese a
dormir y comer razonablemente, el problema suele ser la fatiga, no el plan: haz una
semana de **descarga** más ligera — mira
[sueño, descargas y recuperación](/es/docs/sleep) — y retoma. La fatiga enmascara
la forma; la descarga la revela.

Relacionado: [intensidad y RIR](/es/docs/training-intensity),
[volumen y frecuencia](/es/docs/volume-frequency),
[cómo funciona un programa](/es/docs/how-a-program-works).`,
  },
  {
    id: 'training-intensity',
    category: 'training',
    title: 'Intensidad, RIR y cercanía al fallo',
    tags: ['intensidad', 'rir', 'fallo', 'tensión', 'esfuerzo'],
    body: `Lo cerca que llegue una serie del fallo decide si cuenta. La tensión mecánica es
el principal motor del crecimiento muscular, y la tensión es máxima en las últimas
reps duras de la serie. El **RIR (reps en reserva)** es cómo mides esa cercanía.

## Qué significa el RIR

El RIR es el número de reps que aún podrías hacer antes de fallar. "RIR 2"
significa que paras dos reps antes de tu límite.

Ejemplo práctico: **4×4 a RIR 2–3** es un peso con el que podrías hacer **6–7
reps**, pero haces 4 y dejas 2–3 en la recámara.

| Prescripción | Peso con el que podrías hacer | Reps que haces |
| ------------ | ----------------------------- | -------------- |
| 4×4 RIR 2–3  | 6–7                           | 4              |
| 4×6 RIR 3–4  | 9–10                          | 6              |
| 3×8 RIR 1–2  | 9–10                          | 8              |
| 4×12         | 12 (al fallo)                 | 12             |

> **Consejo:** Si no se indica RIR, la serie va al fallo técnico. "4×12" se lee como "4×12 al fallo".

## Subir la intensidad a lo largo del bloque

Un bloque típico de 4 semanas recorta el RIR cada semana, así que la intensidad
sube a medida que te adaptas:

| Semana | Series                              |
| ------ | ----------------------------------- |
| 1      | 4×6 RIR 3–4                         |
| 2      | 4×6 RIR 2–3                         |
| 3      | 4×6 RIR 1–2                         |
| 4      | 1×6 RIR 0 (fallo) + 3×6 RIR 3–4     |

En la semana 4, tras la serie al fallo, baja a un peso con el que podrías hacer
**9–10 reps** en fresco — alrededor de un 10% menos que la serie al fallo — para
que las series restantes caigan de verdad en RIR 3–4. Entre series, quitar ~5%
está bien siempre que la fatiga te acerque al fallo más de lo prescrito.

## Fallo técnico vs fallo absoluto

- **Fallo técnico:** no puedes hacer otra rep *con la misma técnica*; la forma
  empieza a romperse. Aquí termina una serie efectiva.
- **Fallo absoluto:** el peso no se mueve, con la técnica que sea. Rara vez
  compensa la fatiga ni el riesgo de lesión, sobre todo en multiarticulares.

## Principiantes: todo al fallo técnico

Los principiantes calculan mal el RIR de forma sistemática: sienten que les
quedan 1–2 reps cuando les quedan 5. Hasta que tu percepción del esfuerzo se
calibre (meses, no semanas), lleva cada serie efectiva al fallo técnico. Una serie
parada en 15 que podía llegar a 20 fue un calentamiento, no un estímulo.

## 3–5 RIR es trabajo perdido

Una serie que termina con 3–5 reps en reserva genera poca fatiga, pero también
poco resultado: las fibras que crecen se reclutan en las últimas reps duras. O
aprietas la serie o la aceptas como calentamiento. La única excepción es una
semana submáxima planificada dentro de una progresión como la de arriba — e
incluso ahí el bloque termina en el fallo.

## Ajustar el peso

¿Superaste las reps prescritas al RIR prescrito? Sube el peso un poco la semana
siguiente. ¿Te quedaste corto? Bájalo un poco. Ese es todo el ciclo — mira la
[sobrecarga progresiva](/es/docs/progressive-overload).

Relacionado: [volumen y frecuencia](/es/docs/volume-frequency),
[técnica](/es/docs/lifting-technique), [glosario](/es/docs/glossary).`,
  },
  {
    id: 'volume-frequency',
    category: 'training',
    title: 'Volumen, frecuencia y descanso',
    tags: ['volumen', 'frecuencia', 'series', 'hipertrofia', 'descanso', 'densidad'],
    body: `El volumen es cuántas series duras recibe un músculo por semana; la frecuencia,
en cuántas sesiones se reparten; la densidad, cuánto descanso hay entre ellas. Los
tres interactúan, y el primero es el que impulsa el crecimiento.

## Volumen: 10–20 series duras por músculo por semana

| Series semanales por músculo | Significado                                  |
| ---------------------------- | -------------------------------------------- |
| menos de 10                  | Mantenimiento, o una descarga                |
| 10–20                        | El rango productivo respaldado por evidencia |
| más de 20                    | Solo si te recuperas y sigues mejorando      |

Una "serie dura" es una cercana al fallo (mira [intensidad](/es/docs/training-intensity)).
Las series de aproximación no cuentan. El rango no es un precipicio — 8 o 22
series también hacen algo — pero la recuperación, y si tus números siguen
subiendo, te dicen dónde estás. Más no es mejor; *mejor* es mejor: más peso, o
más reps con el mismo peso.

## Frecuencia: cómo repartirlo

- Varios estudios encuentran que **2 sesiones por músculo por semana** es lo mejor
  para crecer.
- Otros encuentran que, a **igual volumen semanal**, 1, 2 o 3 sesiones rinden
  igual (12 series de pecho en un día ≈ 4 series en tres días).
- Regla práctica: **reparte cuando un día sea demasiado**. Si de dieciséis series
  de cuádriceps en una sesión las últimas seis son basura, pásalas a un segundo
  día.

| Series semanales | Sesiones | Series por sesión |
| ---------------- | -------- | ----------------- |
| 10               | 1–2      | 5–10              |
| 16               | 2        | 8                 |
| 20               | 2–3      | 7–10              |

## Densidad: descansa lo suficiente para mover peso

Descansos cortos reducen la carga que puedes mover, y la carga es lo que crea
tensión. No construyas un programa sobre descansos de 30–60 s, circuitos ni
superseries.

| Tipo de ejercicio                                  | Descanso entre series |
| -------------------------------------------------- | --------------------- |
| Multiarticulares (sentadilla, press, remo, peso muerto) | ~3 min           |
| Accesorios (curls, extensiones, elevaciones)       | ~2 min                |
| Abdominales, gemelos, extensiones lumbares         | ~1,5 min              |

> **Consejo:** Deja correr el temporizador de descanso en la pantalla de entreno: cuenta hacia atrás y luego te dice la siguiente serie, así descansas completo sin perder el hilo.

## Días de entreno por semana

Tope: **2 días de entreno consecutivos**, luego uno de descanso. Tres días (lun /
mié / vie) o cuatro (lun–mar / jue–vie) encajan igual. Entrenar tres días por
semana no es "cosa de principiantes": el volumen semanal, la intensidad de las
series y la selección de ejercicios importan mucho más que cuántos días vayas.

Relacionado: [sobrecarga progresiva](/es/docs/progressive-overload),
[cómo funciona un programa](/es/docs/how-a-program-works),
[sueño y descargas](/es/docs/sleep).`,
  },
  {
    id: 'lifting-technique',
    category: 'training',
    title: 'Técnica: ROM, tempo y colocación',
    tags: ['técnica', 'rom', 'tut', 'tempo', 'ejecución', 'colocación'],
    body: `La técnica decide si la carga cae sobre el músculo o sobre una articulación.
También mantiene honesto tu registro: una rep solo cuenta como progreso si se
hizo igual que la vez anterior.

## Orden de prioridad

Cuando algo tiene que ceder, cede en este orden — lo de arriba importa más:

| Prioridad | Palanca     | Regla                                          |
| --------- | ----------- | ---------------------------------------------- |
| 1         | Intensidad  | Lleva las series efectivas cerca del fallo     |
| 2         | Volumen     | 10–20 series duras por músculo por semana      |
| 3         | Técnica     | Carga solo lo que puedas mover con forma limpia |
| 4         | ROM         | Recorrido completo, siempre                    |
| 5         | TUT / tempo | ~3 s de excéntrica, concéntrica rápida         |

Intensidad y volumen son el estímulo. Técnica, recorrido y tempo son cómo lo
aplicas sin lesionarte — y cómo mantienes el progreso medible.

## ROM: recorrido completo, nunca negociable

Más recorrido significa más músculo trabajado. Media sentadilla porque la barra
pesa no es una sentadilla más pesada; es otro ejercicio con peores números. Nunca
cambies recorrido por más peso ni por más reps.

## Tempo y tiempo bajo tensión

- **Excéntrica (bajada): ~3 segundos**, con control.
- **Concéntrica (subida): lo más rápido que puedas** manteniendo el control.
- **TUT por serie: 20–40 s** es la ventana productiva para hipertrofia.

Con rangos por encima de 6 reps, controlar la bajada ya te deja ahí; no hace
falta metrónomo. El TUT es la menos importante de las cinco palancas; no lo
persigas.

## Misma colocación, cada sesión

La anchura de pies, el agarre, la posición de la barra y la profundidad forman
parte del ejercicio. Si cambian entre sesiones, tus números dejan de ser
comparables: 100 kg con los pies más abiertos y menos profundidad no es progreso
sobre 95 kg bien hechos. Fija tu colocación una vez y repítela. Grabarte una serie
de vez en cuando es la forma más fácil de detectar desvíos.

> **Consejo:** Apunta la colocación en las notas del ejercicio (agarre, pies, altura del asiento) para que sobreviva a un parón o a un cambio de gimnasio.

## Técnica y lesiones

Una mala posición — hombros adelantados en un press, lumbar redondeada en un
remo — frena la carga y traslada el estrés a tejidos que se adaptan más despacio
que el músculo. La técnica es lo que permite que la intensidad siga subiendo
durante años.

Relacionado: [sobrecarga progresiva](/es/docs/progressive-overload),
[intensidad y RIR](/es/docs/training-intensity), [glosario](/es/docs/glossary).`,
  },
  {
    id: 'how-a-program-works',
    category: 'training',
    title: 'Cómo funciona un programa',
    tags: ['programa', 'bloques', 'splits', 'horario', 'registro', 'orden de ejercicios'],
    body: `Un programa es un plan que repites unas semanas mientras los números se mueven.
Casi todos los programas de fuerza e hipertrofia comparten la misma forma, y
metri está construido alrededor de ella.

## La forma de un programa

| Parte           | Qué es                                        | En metri  |
| --------------- | --------------------------------------------- | --------- |
| Bloque          | ~4 semanas bajo una misma prescripción        | Fase      |
| Lado (A/B/C/D)  | Un día de entreno                             | Split     |
| Columna         | Una semana de ese lado                        | Semana    |
| Fila            | Un ejercicio con series × reps (y RIR)        | Ejercicio |

Un programa de 3 días tiene tres splits. El lunes va el split A, el miércoles el
B, el viernes el C, y la semana siguiente cada split pasa a su siguiente columna.
Un bloque termina cuando has hecho todas las columnas de todos los splits; el
siguiente bloque cambia la prescripción (o unos pocos ejercicios), no todo el
plan.

## Cómo ejecutar una sesión

1. Calienta con series de aproximación: no cuentan como series efectivas.
2. Haz **todas las series de un ejercicio antes de pasar** al siguiente.
3. **Respeta el orden de los ejercicios.** Un movimiento hecho primero rinde más
   que el mismo movimiento hecho tercero; si reordenas, tus números dejan de ser
   comparables.
4. Nada de superseries, triseries ni circuitos: descansa completo para que la
   carga siga siendo alta.
5. Anota **peso y reps de cada serie**, incluidas las que fallaste.

> **Consejo:** El temporizador de descanso arranca al terminar una serie y te dice cuál es la siguiente, así nunca pierdes el hilo entre ejercicios.

## Organizar la semana

- **Máximo 2 días de entreno consecutivos.** Cuatro días significa lun–mar +
  jue–vie o mar–mié + vie–sáb.
- La hora del día no importa; entrena cuando puedas ser constante.
- Asigna a cada split un día de la semana al iniciar el programa. La pantalla de
  inicio sabrá entonces qué split toca, y solo esos días cuentan para tu racha.

## Los números son una guía

Las reps de la hoja son un objetivo, no una ley. Sacar 10 donde ponía 8, o 7, no
cambia nada — lo que importa es que la serie fuera dura de verdad. Ajusta el peso
la semana siguiente para caer cerca de la prescripción: si te pasas → un poco más
de peso; si te quedas corto → un poco menos. Mira
[intensidad y RIR](/es/docs/training-intensity).

## Cambia de ejercicios pocas veces

El cuerpo se adapta a un movimiento concreto. Si cambias un ejercicio, pasas
semanas reaprendiéndolo antes de que construya algo. Mantén un movimiento hasta
que deje de progresar; cambia **unos pocos ejercicios cada 4–6 meses**, nunca la
lista entera.

## En metri

- Un **programa** contiene una o más **fases** (bloques de N semanas, 4 por
  defecto).
- Cada fase tiene **splits** (sesiones); cada split lista ejercicios con una
  prescripción por semana (series, reps o rango de reps, RIR, descanso).
- **Iniciar** un programa te inscribe en una copia y te pide un horario: los días
  que entrenas, que los splits toman en orden. La hora la decides tú cada día.
- La pantalla de entreno recorre los ejercicios en orden, registra cada serie y
  corre el temporizador con el descanso que fijes por ejercicio.

Relacionado: [sobrecarga progresiva](/es/docs/progressive-overload),
[volumen, frecuencia y descanso](/es/docs/volume-frequency),
[técnica](/es/docs/lifting-technique).`,
  },
  {
    id: 'when-to-test-rm',
    category: 'training',
    title: 'Cuándo probar un máximo',
    tags: ['1rm', 'rm', 'máximo', 'test', 'pico', 'descarga', 'bloque', 'e1rm'],
    body: `Probar un máximo es una habilidad y un estrés, no un entrenamiento. En el
momento correcto te dice dónde estás y fija los números del siguiente bloque; en
el momento equivocado cuesta una semana de recuperación y devuelve un número
que la fatiga ya había descontado.

## Qué probar

| Test      | Qué da                           | Quién                                                         |
| --------- | -------------------------------- | ------------------------------------------------------------- |
| 1RM real  | una repetición máxima            | quien lleva años bajo la barra, con seguros y ayudante        |
| 3–5RM     | un triple o un quíntuple pesado, convertido | el resto — la [calculadora de 1RM](/tools/calculadora-1rm) hace la cuenta |

Un máximo de 3 a 5 repeticiones da casi toda la información de un 1RM real con
una fracción del riesgo, y su estimación cae dentro de un pequeño margen:

e1RM = peso × (1 + reps / 30)

La estimación de metri cuenta las reps que te quedaban: 100 × 5 con 2 en reserva
equivale a un máximo de 7 reps.

## Cuándo

- **La última semana de un bloque**, o la primera tras una descarga, cuando la
  fatiga de las semanas anteriores ya se fue. metri marca esa semana en la rutina
  ("semana de test de RM").
- **Antes de una fase con porcentajes**: el número que pruebas es el número
  sobre el que se construyen las semanas siguientes.
- **Nunca a mitad de bloque ni cansado**: un test encima del volumen acumulado
  sale un 5–10% bajo y arrastra todos los porcentajes.
- **No tras un parón**: primero dos semanas de vuelta. Un test el primer día
  mide la oxidación, no la fuerza.
- Una vez por bloque basta. Más seguido y el test se convierte en el
  entrenamiento.

## Cómo

| Serie    | Carga  | Reps | Descanso |
| -------- | ------ | ---- | -------- |
| 1        | ~40%   | 5    | 2 min    |
| 2        | ~60%   | 3    | 2–3 min  |
| 3        | ~75%   | 2    | 3 min    |
| 4        | ~85%   | 1    | 3–5 min  |
| 5        | ~92%   | 1    | 3–5 min  |
| intentos | +2–5%  | 1    | 3–5 min  |

Tres intentos como máximo. Seguros o ayudante en todo lo que vaya sobre la
cabeza o sobre la espalda. El test ES la sesión de ese ejercicio: regístralo y
deja ligero el resto del día.

## Qué hacer con el número

Anótalo donde lo lea el siguiente bloque y olvídalo cuatro semanas: las
prescripciones y el RIR hacen el trabajo. Si la estimación de tu serie efectiva
más pesada (metri la muestra en cada ejercicio como e1RM) ya está por encima del
test, confía en el entrenamiento, no en el día del test.

## En casa

Un 1RM con barra necesita barra, discos pesados y seguros. Con mancuernas o con
tu peso corporal, prueba **repeticiones con un peso que puedas repetir**: en la
semana 4, toma el peso de tus series de la semana 3 y haz todas las repeticiones
limpias que puedas en la serie tope. En el siguiente bloque, más repeticiones con
ese peso es tu progreso: compara repeticiones con el mismo peso, no máximos
estimados, que se desvían pasadas unas diez repeticiones. Ver
[entrenar en casa](/docs/training-at-home).

Relacionado: [sobrecarga progresiva](/docs/progressive-overload),
[intensidad y RIR](/docs/training-intensity),
[cómo funciona un programa](/docs/how-a-program-works),
[récords y cargas sugeridas](/docs/records-and-suggestions).`,
  },
  {
    id: 'records-and-suggestions',
    category: 'training',
    title: 'Récords, progreso y cargas sugeridas',
    tags: ['récords', 'pr', 'e1rm', 'progreso', 'sugerencia', 'rir', 'punto de partida'],
    body: `Un récord es algo nuevo en la barra, el progreso es una tendencia de semanas y la
carga que se sugiere en cada serie es una estimación que puedes usar o no. Las tres
leen el mismo número: un máximo estimado que cuenta las reps que te quedaban.

## Qué cuenta como récord

Una serie es récord cuando ninguna serie anterior del ejercicio la igualó a la vez
en peso y en reps. Hay tres tipos, y la estrella siempre dice cuál:

| Récord                       | Cuándo                                      | Ejemplo                               |
| ---------------------------- | ------------------------------------------- | ------------------------------------- |
| El peso más alto hasta ahora | más peso que cualquier serie anterior       | 102.5 × 1 tras un mejor de 100 × 5    |
| Más reps con un peso         | más reps que nunca con ese peso o con más   | 40 × 13 tras 40 × 12                  |
| Mejor máximo estimado        | también la serie más fuerte, por estimación | 97.5 × 8 tras 100 × 5, ambas al fallo |

"Más reps" cuenta lo que podías hacer, no solo lo que hiciste: 80 × 9 al fallo
tras 80 × 8 con 3 en reserva no es récord, porque aquel 80 × 8 tenía 11 dentro.
Un peso que nunca habías usado, más ligero que tu mejor marca, solo es récord como
mejor máximo estimado: tiene que ser la serie más fuerte que hayas registrado.

Nada más es récord. Ni un empate. Ni una valoración mejor de la misma serie:
100 × 8 al fallo una semana y 100 × 8 a RIR 2 la siguiente es la misma barra,
valorada distinto. Tampoco el volumen: más series o más kilos totales premian
hacer más, no levantar más. Los ejercicios con peso corporal registran reps y la
carga añadida si van lastrados; los de banda, reps y el peso nominal de la banda.
Ninguno reclama nunca un máximo estimado.

Cada ejercicio tiene un récord por sesión, primero el motivo más fuerte: mejor
máximo estimado, luego el peso más alto, luego más reps. La misma estrella y las
mismas palabras salen en el resumen, en la tarjeta para compartir y en la página
del ejercicio.

## Las dos primeras sesiones son el punto de partida

Las primeras sesiones de un ejercicio nuevo son sobre todo aprendizaje: el
recorrido, la colocación, el peso que encaja. Los números saltan por motivos que
aún no son fuerza. Por eso las dos primeras sesiones de un ejercicio marcan su
punto de partida y los récords empiezan en la tercera.

## El máximo estimado

e1RM = peso × (1 + (reps + RIR) / 30)

Una repetición al fallo es el propio peso, y una serie al fallo tiene 0 en
reserva. Una serie registrada sin esfuerzo se lee como si fuera al fallo, con las
menos reps que permite, así que solo puede quedarse corta. "5+" es solo un mínimo
y se deja fuera.

| Serie                         | Reps hasta el fallo | Máximo estimado |
| ----------------------------- | ------------------- | --------------- |
| 100 × 5 al fallo              | 5                   | 116.7 kg        |
| 100 × 5 a RIR 2               | 7                   | 123.3 kg        |
| 120 × 1 al fallo              | 1                   | 120 kg          |
| 60 × 10, sin esfuerzo anotado | 10                  | 80 kg           |

100 × 5 con 2 en reserva equivale a un máximo de 7 reps; por eso el e1RM de un
ejercicio sube cuando anotas tu reserva: la serie era más fuerte que sus reps. Y
por eso una valoración sola nunca hace un récord: mueve la estimación, pero la
barra llevó el mismo peso las mismas reps. El mejor máximo estimado solo cuenta
series de hasta 12 reps hasta el fallo con 3 en reserva como mucho; más allá, la
fórmula y la valoración se desvían demasiado para hablar de un máximo. El
progreso y las sugerencias aceptan hasta 20 reps hasta el fallo y 4 en reserva,
porque solo comparan series parecidas.

> **Consejo:** Anota el esfuerzo de cada serie que puedas. Una serie sin él se lee como si fuera al fallo, así que solo puede bajar tus números.

## Progreso, no el día

Un máximo se mueve alrededor de un 3% de una sesión a otra solo por el sueño, la
comida y el estrés, y más en principiantes. Lo que quede por debajo del 3% es
variación normal: metri nunca lo llama progreso, ni un paso atrás.

El progreso compara la mejor estimación de la sesión con la **mediana** de las
sesiones comparables del ejercicio en las 8 semanas anteriores:

| Regla                         | Valor                                         |
| ----------------------------- | --------------------------------------------- |
| Ventana                       | las 8 semanas antes de la sesión              |
| Sesiones necesarias           | al menos 3, la más antigua de hace 3+ semanas |
| Reps hasta el fallo parecidas | a 3 o menos de distancia                      |
| Reserva parecida              | a 2 o menos, valoradas con valoradas          |
| Progreso                      | un 3% o más por encima de la mediana          |

La mediana de unas cuantas sesiones a lo largo de unas semanas es donde estabas
hace un mes o así; una sesión contra la siguiente mide sobre todo el día, y el
mínimo de 3 semanas evita que las semanas de aprendizaje de un ejercicio nuevo
pasen por fuerza. Comparar solo series parecidas evita que una semana de test al
fallo "progrese" frente a semanas a RIR 3 (las valoraciones suelen quedarse
cortas con la reserva) y deja fuera una descarga por sí sola. El ejercicio
destacado del resumen lee el progreso así; "Los que más mejoran", en Métricas,
compara las dos primeras y las dos últimas sesiones de 90 días a reps parecidas,
con el mismo mínimo del 3%.

## Cómo se calcula la carga sugerida

La serie en la que estás muestra una línea, por ejemplo "≈ 62.5 kg × 8 @ RIR 2 ·
según tu serie 1 de hoy". **Usar** rellena el peso y las reps, nunca el esfuerzo.
La línea nunca rellena la serie por sí sola, tengas activado o no "Rellenar la
siguiente serie": es una pista.

- **La serie 1** lee tus 3 sesiones más recientes del ejercicio a reps parecidas
  de las últimas 16 semanas, y la más nueva pesa más. Cada una se lleva primero a
  fresco: las series anteriores, el descanso entre ellas y el trabajo que ya
  llevabas ese día con los mismos músculos. Después se descuenta el trabajo de
  hoy con esos músculos.
- **De la serie 2 en adelante** lee la serie que acabas de registrar. Si cumplió
  el objetivo y la prescripción no cambia, el peso se queda: las series fijas
  mantienen un peso mientras sigan cumpliendo. Más fácil de lo pedido, sube; más
  difícil, baja.
- **Una indicación "Mismo peso"** (una pirámide falsa) mantiene el peso de la
  serie 1.
- **Redondeada hacia abajo** a lo que tiene tu gimnasio — tu barra más 1.25 kg
  (2.5 lb) por lado, tus mancuernas, los pines de tu máquina — con un 1% de
  margen: 42.4 pasa a 42.5, no a 40.
- **Si el siguiente salto es demasiado grande** (más de un 5% por debajo del
  objetivo), propone más reps con el peso más ligero en vez de una carga que no
  puedes levantar.

| Situación                                                | La línea                                               |
| -------------------------------------------------------- | ------------------------------------------------------ |
| 4×6 a RIR 2–3; la semana pasada, 90 × 6 con 4 en reserva | ≈ 92.5 kg × 6 @ RIR 2-3                                |
| Lo mismo, pero aquella serie dejó 3                      | ≈ 90 kg × 6 @ RIR 2-3                                  |
| Series a RIR 3–4 tras un 100 × 6 al fallo                | ≈ 87.5 kg × 6 @ RIR 3-4 · según tu serie 1 de hoy      |
| Ejercicio nunca entrenado, 8 reps a RIR 2                | empieza con un peso que podrías levantar unas 11 veces |
| Último entreno hace más de 16 semanas                    | la serie de la última vez y "Empieza más ligero"       |

Sin historial, te dice cuántas veces deberías poder levantar tu primer peso, y la
siguiente serie se adapta. Los ejercicios con peso corporal o con banda reciben
reps en vez de una carga, y una semana de porcentajes parte de tu máximo estimado. "Estimación
aproximada" marca un número que ha tenido que estirarse: historial lejos de las
reps de hoy, o de hace más de 4 semanas.

## El objetivo de la semana

Cuando la prescripción de un ejercicio cambia respecto a la semana pasada, aparece
una línea bajo "Último entreno": "Esta semana RIR 2-3 (la semana pasada RIR 3-4):
sube un poco el peso". La primera semana de una fase se compara con el final de la
anterior ("al final de Fase 1: …").

Compara solo el plan, nunca lo que hiciste: sin flechas, sin colores, sin nota. La
dirección — mantén el peso, sube un poco el peso, sube el peso, baja un poco el
peso, baja el peso — solo aparece cuando la sugerencia de la serie 1 va en el
mismo sentido. Si tus series de la semana pasada ya dejaron la reserva que pide
esta, el plan dice "más peso" mientras tus números dicen "el mismo", y la línea
se queda en el cambio.

## Lo que no puede saber

- **Tu forma de hoy.** El sueño, la comida y el estrés mueven un máximo alrededor
  de un 3%. La serie 1 no puede verlo: por eso la serie 2 escucha a la serie 1, y
  cada número lleva "≈".
- **El error de tu valoración.** Las reps en reserva las estimas tú: alrededor de
  una rep de error cerca del fallo, más lejos de él, y casi todo el mundo se queda
  corto por una rep. Las estimaciones de series valoradas salen un poco bajas.
- **La fórmula es un promedio.** Una máquina, una prensa, una serie de muchas
  reps o una persona pueden quedar unos puntos porcentuales por encima o por
  debajo. Las reps parecidas anulan casi todo eso; un número llevado de un rango
  de reps a otro se rebaja y se marca como aproximado.
- **La destreza en cada rango.** Entrenar a 4 reps te hace mejor en series de 4:
  un número llevado de series de 8 a series de 4 la subestima, y al revés.
- **Lo que no se registra.** Tempo, pausas, recorrido, agarre, otra barra,
  máquina o gimnasio, superseries, dolor. Una pausa o un cambio de técnica pueden
  parecer debilidad: un número más bajo no siempre es un paso atrás.
- **La masa corporal y las bandas.** Los ejercicios con peso corporal no tienen
  estimación: tu peso no está en el número. Los de banda tampoco: su tensión cambia
  a lo largo de la repetición, así que su peso nominal no es una carga de la que
  estimar.
- **Las primeras semanas.** Los primeros récords llegan rápido: son reales, pero
  en parte aprendizaje. El punto de partida y el mínimo de 3 semanas evitan que
  signifiquen más que eso.
- **La fatiga y el orden.** Una curva por descanso y reserva, un ajuste por cada
  serie anterior con los mismos grupos musculares: un modelo, no una medición.
- **Otros ejercicios.** Las cargas nunca pasan de una variante a otra: una
  variante nueva empieza con "Sin historial".
- **Los récords se mueven.** Se leen de tu historial, nunca se guardan: borra o
  corrige una sesión y cada estrella posterior se vuelve a leer.

Relacionado: [intensidad y RIR](/es/docs/training-intensity),
[cuándo probar un máximo](/es/docs/when-to-test-rm),
[sobrecarga progresiva](/es/docs/progressive-overload).`,
  },
  {
    id: 'training-at-home',
    category: 'training',
    title: 'Entrenar en casa: lo que puede y lo que no',
    tags: ['casa', 'mancuernas', 'bandas', 'peso corporal', 'equipo', 'gimnasio'],
    body: `Unas mancuernas, un banco, una barra de dominadas y unas bandas construyen
músculo de verdad. Lo que no construyen es una sentadilla, un press banca o un
peso muerto máximos con barra, y las piernas son lo primero que las supera.
Saber qué es qué te deja entrenar en casa por buenas razones, y te dice cuándo
el siguiente paso es un gimnasio.

## Lo que el entreno en casa hace bien

- **Músculo.** En un rango amplio de cargas, el músculo crece casi igual con
  pesos ligeros que con pesados, siempre que cada serie termine cerca del
  fallo. Ahí está la trampa en casa: una serie ligera que se corta pronto
  construye poco, así que aquí casi todas las series terminan en el fallo o
  muy cerca.
- **Lagartijas.** Hechas duras, hicieron crecer pecho y tríceps como un press
  banca con el mismo esfuerzo.
- **Bandas, para algunas cosas.** Las bandas suben la fuerza casi tanto como
  las pesas, sobre todo en quien empieza; sobre el tamaño del músculo hay pocos
  datos. Sirven para remos, jalones, face pulls y pull-aparts.
- **Una pierna a la vez.** Una sentadilla búlgara con la mitad del peso de una
  sentadilla con barra le exige casi lo mismo a la pierna de delante, y
  entrenarla subió la fuerza en sentadilla tanto como entrenar sentadilla.

## Lo que no puede hacer

| Límite | Por qué | Qué hacen los programas |
| --- | --- | --- |
| Un levantamiento máximo con barra | La fuerza es específica: el 1RM crece más con cargas pesadas (80 % o más) y practicando ese levantamiento; empujar mancuernas sobre todo mejora empujar mancuernas | La semana 4 prueba repeticiones con un peso fijo, no un 1RM |
| Piernas y espalda pesadas | Las mancuernas tienen un peso tope, y las piernas lo pasan en meses | Búlgaras, rumano a una pierna, pausas, más recorrido |
| Carga en el estiramiento | La banda va más floja donde el músculo está más largo, y su tensión no se puede pesar | Bandas solo para espalda alta y hombro |
| Saltos pequeños | Las mancuernas ajustables suelen saltar 2–2,5 kg por mano, un 10 % a 24 kg | Rangos de repeticiones: suma repeticiones antes que peso |
| Seguros | Fallar un press pesado necesita ayudante o seguros | Solo mancuernas: siempre puedes dejarlas en el suelo |

En un estudio de seis semanas, entrenar con material mínimo construyó tanto
músculo como el gimnasio, pero menos fuerza en peso muerto y press banca.

## El equipo

| Equipo | Para qué | Costo aprox. (USD) |
| --- | --- | --- |
| Mancuernas ajustables, un par | Presses, remos, búlgaras, peso muerto rumano | 150–450 hasta ~24 kg por mano; 400–800 hasta ~40 kg |
| Banco ajustable, de plano a inclinado | Presses, remos, búlgaras | 80–250 |
| Barra de dominadas para puerta | Dominadas, elevaciones de rodillas | 20–50 |
| Bandas de circuito, de ligera a fuerte, y bandas con agarres y anclaje de puerta | Face pulls, remos, pull-aparts, dominadas asistidas | 30–80 |
| Kettlebell (opcional) | Swings, sentadilla goblet | 30–90 |

Los precios cambian mucho según el país y la marca; todo el equipo cuesta más
o menos lo que uno o dos años de un gimnasio económico. Compra mancuernas más
pesadas de lo que necesitas hoy: las piernas las pedirán primero.

> **Cerca de ti:** [Tiendas de deportes](/nearby/sporting-goods). Se abre Google Maps; metri no ve ni guarda tu ubicación, y los resultados son de Google, no recomendaciones nuestras.

## Cómo hacer que un peso ligero cueste

Una palanca a la vez, en este orden, con la misma colocación en cada sesión
para que el registro siga siendo comparable:

1. **Repeticiones.** Sube dentro del rango; cuando llegues arriba en todas las
   series, toma la siguiente mancuerna y vuelve a empezar desde abajo.
2. **¿No hay mancuerna más pesada?** Sigue sumando repeticiones, hasta unas
   20 en torso y 25 en piernas, elevaciones y bandas, con el mismo esfuerzo.
3. **Bajada más lenta.** 3–4 s abajo: repeticiones de hasta unos 8 s siguen
   construyendo músculo.
4. **Pausas.** 1 s y luego 2 s abajo; los programas las piden en las fases 1
   y 2.
5. **Un lado, o más recorrido.** Sentadilla goblet, luego desplante estático,
   búlgara, pie delantero elevado; rumano, luego rumano a una pierna;
   lagartija, luego con déficit, luego declinada.
6. **Carga añadida.** Una mochila con peso en lagartijas y dominadas; registra
   lo que pesa.

> **Consejo:** Describe tus mancuernas una vez en la hoja de peso (dónde empiezan, cuánto suben, las que no sigan la escala) para que los botones ± recorran tu propio juego.

Cuando un ejercicio ya usó todas las palancas (la variante más difícil, el
tope del rango, todavía con el esfuerzo pedido), ese músculo ya superó lo que
tu equipo le puede dar.

## Probar en casa

Un 1RM con barra necesita barra y seguros. En casa, la semana 4 de cada fase es
una **prueba de repeticiones**: en la serie tope, toma el peso de tus series de
la semana 3 y haz todas las repeticiones limpias que puedas; luego regístralas.
El progreso es hacer más repeticiones con el mismo peso, así que compara eso, no
máximos estimados, que se desvían pasadas unas diez repeticiones. Ver
[cuándo probar un máximo](/es/docs/when-to-test-rm).

## Cuándo pasar a un gimnasio

- Tus piernas pasan el tope del rango con tus mancuernas más pesadas en la
  variante más difícil: más de unas 20 repeticiones por pierna en la búlgara
  con el esfuerzo pedido.
- Quieres una sentadilla, un press banca o un peso muerto más grandes, o
  competir. Eso pide barra, cargas pesadas y practicar esos levantamientos.
- Varios ejercicios llevan 3–4 semanas estancados después de usar todas las
  palancas de arriba.
- Entrenarías más duro con máquinas que hacen seguro llevar la pierna al fallo
  con peso, o con alguien que te asista.

El músculo que construiste en casa se va contigo: empieza Metri Progresión (o
Metri Cimientos si la barra es nueva para ti) y cuenta con unas semanas
aprendiendo los levantamientos con barra.

> **Cerca de ti:** [Busca un gimnasio](/nearby/gym). Se abre Google Maps; metri no ve ni guarda tu ubicación, y los resultados son de Google, no recomendaciones nuestras.

## Fuentes

- Lopez P et al. 2021. Resistance training load effects on muscle hypertrophy and strength gain. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000002585](https://doi.org/10.1249/MSS.0000000000002585)
- Schoenfeld BJ et al. 2017. Strength and hypertrophy adaptations between low- vs. high-load resistance training. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000002200](https://doi.org/10.1519/JSC.0000000000002200)
- Lasevicius T et al. 2022. Muscle failure promotes greater muscle hypertrophy in low-load but not in high-load resistance training. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000003454](https://doi.org/10.1519/JSC.0000000000003454)
- Currier BS et al. 2026. ACSM position stand: resistance training prescription for muscle function, hypertrophy, and physical performance in healthy adults. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897)
- Kikuchi N, Nakazato K 2017. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. *J Exerc Sci Fit*. [doi:10.1016/j.jesf.2017.06.003](https://doi.org/10.1016/j.jesf.2017.06.003)
- Calatayud J et al. 2015. Bench press and push-up at comparable levels of muscle activity results in similar strength gains. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000000589](https://doi.org/10.1519/JSC.0000000000000589)
- Ebben WP et al. 2011. Kinetic analysis of several variations of push-ups. *J Strength Cond Res*. [doi:10.1519/JSC.0b013e31820c8587](https://doi.org/10.1519/JSC.0b013e31820c8587)
- Lopes JSS et al. 2019. Effects of training with elastic resistance versus conventional resistance on muscular strength. *SAGE Open Med*. [doi:10.1177/2050312119831116](https://doi.org/10.1177/2050312119831116)
- Iversen VM et al. 2017. Multiple-joint exercises using elastic resistance bands vs. conventional resistance-training equipment. *Eur J Sport Sci*. [doi:10.1080/17461391.2017.1337229](https://doi.org/10.1080/17461391.2017.1337229)
- DeForest BA et al. 2014. Muscle activity in single- vs. double-leg squats. *Int J Exerc Sci*. [doi:10.70252/MXVZ7653](https://doi.org/10.70252/MXVZ7653)
- Speirs DE et al. 2016. Unilateral vs. bilateral squat training for strength, sprints, and agility in academy rugby players. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000001096](https://doi.org/10.1519/JSC.0000000000001096)
- Saeterbakken AH et al. 2016. Resistance-training exercises with different stability requirements: time course of task specificity. *Eur J Appl Physiol*. [doi:10.1007/s00421-016-3470-3](https://doi.org/10.1007/s00421-016-3470-3)
- Mattocks KT et al. 2017. Practicing the test produces strength equivalent to higher volume training. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000001300](https://doi.org/10.1249/MSS.0000000000001300)
- Cintineo HP et al. 2024. Effects of minimal-equipment resistance training and blood flow restriction on military-relevant performance outcomes. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000004596](https://doi.org/10.1519/JSC.0000000000004596)
- Schoenfeld BJ et al. 2015. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med*. [doi:10.1007/s40279-015-0304-0](https://doi.org/10.1007/s40279-015-0304-0)
- Reynolds JM et al. 2006. Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry. *J Strength Cond Res*. [doi:10.1519/R-15304.1](https://doi.org/10.1519/R-15304.1)

Relacionado: [sobrecarga progresiva](/es/docs/progressive-overload),
[intensidad y RIR](/es/docs/training-intensity),
[volumen, frecuencia y descanso](/es/docs/volume-frequency),
[cómo funciona un programa](/es/docs/how-a-program-works).`,
  },
];
