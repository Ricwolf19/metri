import { SYNC_PAUSED } from '@/features/sync/paused';

import type { DocSection, GlossaryTerm } from '../../types';

/** Las frases de la sincronización siguen el interruptor, como en `en/app-only.ts`. */
const SYNC = SYNC_PAUSED
  ? {
      ringRow:
        'Estado de la sincronización, con Premium. La sincronización está en pausa por mantenimiento, así que por ahora se queda como un círculo gris.',
      ringColours:
        'Que esté gris no es un error: todo lo que registras se queda en este teléfono y puedes exportarlo cuando quieras.',
      offline:
        'La sincronización en la nube, lo que añade Premium, está en pausa por mantenimiento por ahora, así que no se envía ni se recibe nada.',
      premium:
        'Sincronización y respaldo automáticos en la nube, para que tu entrenamiento esté seguro e idéntico en todos tus dispositivos. Por ahora está en pausa por mantenimiento: no se envía ni se recibe nada, y un plan Premium sigue igual. Necesita una cuenta gratis primero. Durante la beta, el acceso se concede a petición.',
      data: 'Todo se guarda en el teléfono. La sincronización en la nube está en pausa por mantenimiento por ahora, así que nada sale de él, con o sin Premium. Cuando vuelva, Premium sincroniza tus datos de entrenamiento (programas, sesiones, series, constancia, métricas corporales) con tu cuenta.',
      ring: 'Es el indicador de sincronización, con Premium. La sincronización en la nube está en pausa por mantenimiento, así que por ahora el anillo se queda como un círculo gris. No hay ningún problema: todo lo que registras se queda en este teléfono.',
    }
  : {
      ringRow: 'Estado de la sincronización. Solo aparece con Premium.',
      ringColours:
        'Colores del anillo: **verde** es que todo está respaldado, **azul** es que está sincronizando ahora, **gris** es sin conexión con cambios en cola, **rojo** es que la última sincronización falló. Toca el avatar para ver detalles y actividad reciente.',
      offline:
        'La sincronización, cuando la tienes, corre en segundo plano cada vez que hay conexión.',
      premium:
        'Sincronización y respaldo automáticos en la nube, para que tu entrenamiento esté seguro e idéntico en todos tus dispositivos. Necesita una cuenta gratis primero. Durante la beta, el acceso se concede a petición.',
      data: 'Todo se guarda en el teléfono. Sin Premium, nada sale de él. Con Premium, tus datos de entrenamiento (programas, sesiones, series, constancia, métricas corporales) se sincronizan con tu cuenta.',
      ring: 'Es el indicador de sincronización y solo aparece con Premium. Verde es respaldado, azul es sincronizando, gris es sin conexión con cambios en cola, rojo es que la última sincronización falló. Toca el avatar para ver detalles. Fuera de eso, los fallos de sincronización son silenciosos a propósito.',
    };

/**
 * The guides only the app carries, written here and never generated: its manual
 * (in metri.info's "getting-started") and two training guides. The rest of the
 * knowledge base is generated from metri.info by `scripts/sync-docs.ts`.
 * `es/app-only.ts` keeps the same ids in the same order. @see AGENTS.md "Knowledge base"
 */
export const appOnly: DocSection[] = [
  {
    id: 'app-guide',
    category: 'getting-started',
    order: 101,
    title: 'Usar la app: módulos y consejos',
    description: 'Cada pestaña, qué hace y los pequeños hábitos que agilizan el uso diario.',
    tags: [
      'app',
      'guía',
      'inicio',
      'entrenar',
      'métricas',
      'nutrición',
      'progreso',
      'ajustes',
      'widget',
    ],
    body: `La app tiene cuatro pestañas abajo. Arriba en cada una hay un libro que abre
**Guías y herramientas** y un menú detrás del engrane. Esta guía recorre cada pestaña en el
orden en que las vas a encontrar y termina con los pequeños hábitos que hacen más rápido el
uso diario.

## Inicio

Inicio es tu día de un vistazo, en el orden en que lo usas. **Comida de hoy** compara las
calorías que llevas con el objetivo de tu fase, con un botón por comida que abre la búsqueda
de alimentos para ella. **Próximo entrenamiento** muestra el siguiente split con **Iniciar**,
o **Continuar** si tienes una sesión abierta. El **calendario** es la tira semanal; toca
**Mes** para ver el mes completo, y cualquier día abre su detalle: cada serie que
registraste, la comida y el agua del día, un botón para **compartir** cada sesión y una
forma de marcar a mano un día pasado. Después vienen tus **fotos de progreso**.

Al final, un carrusel cambia cada pocos segundos: guías para la fase en la que estás, un
consejo, el widget de pantalla de inicio y, por la noche, un recordatorio si todavía no
registras nada. Tócalo para detenerlo o deslízalo para recorrerlo.

## Entrenar

En Entrenar viven los programas. Los **planes listos** vienen con la app; **tus programas**
son los que construyes o importas. Un programa es un árbol:

| Nivel | Qué contiene |
| --- | --- |
| **Fase** | Un bloque de semanas con un objetivo (por ejemplo, fuerza y luego volumen) |
| **Split** | Una sesión de la semana: Empuje, Tirón, Pierna, o AM / PM |
| **Ejercicio** | Series, rango de reps, RIR objetivo, descanso |

En los editores, **mantén pulsada una fila y arrastra** para reordenar fases, splits o
ejercicios. Los cambios de estructura (añadir, borrar, reordenar) se guardan al momento;
textos y números se guardan al tocar Guardar.

Toca **Iniciar** en un programa y la app lo valida primero (cada fase necesita splits, cada
split necesita ejercicios). Después te pide **los días que entrenas**: cada fase con el mismo
número de splits entrena esos días, en el orden de sus splits, y la hora la decides tú. Ese
horario mueve tu calendario de constancia (y el de tu teléfono, si lo activas). Solo hay un programa activo a la vez; cambiar
lo reemplaza y abandonar conserva todos los entrenamientos que registraste.

Al final de Entrenar, **Tus datos de entrenamiento** exporta tus programas, sesiones,
series, constancia, notas y ajustes de ejercicios y tus propios calentamientos en un solo
archivo .json, e importa uno: de esta app, de un respaldo completo o de una IA
(**Llénalo con IA** copia un prompt listo que escribe el archivo). Solo se lee el
entrenamiento del archivo, e importar el mismo archivo dos veces lo duplica.

### La pantalla de entrenamiento

Cada ejercicio muestra sus series planificadas y los números de la semana pasada. En cada
serie registras **peso × reps**, opcionalmente el **RIR** que te quedó, y si llegaste al
**fallo**. Añade una serie extra cuando el plan se queda corto. Al terminar, un resumen
muestra volumen, series efectivas, duración y nuevos PR, con tu **tarjeta para compartir**
debajo: tócala, o **Compartir** abajo, para elegir un estilo (el resumen, tus récords o un
sticker sin fondo para ponerlo sobre tu propia foto) y un formato (historia o cuadrado).

Tras una serie arranca el **temporizador de descanso**. Un **−** y un **+** lo mueven según
tu paso (30 s hasta que lo cambies: mantén pulsado cualquiera para elegir otro, una vez o
como tu nuevo paso), y **Omitir** lo termina; ningún descanso pasa de 5:00. En Android
también publica una notificación en la pantalla de bloqueo con **cuenta regresiva en vivo**
y botones **Omitir**, **+30 s** y **+1 min**, para
que dejes el teléfono en el banco. Tocar la notificación te devuelve a la siguiente serie.
Cuando el descanso termina, la notificación cambia a "Descanso terminado".

## Métricas

Métricas lee lo que registraste. El **mapa corporal** muestra a qué músculos llegó tu
entrenamiento, con las series de esta semana por músculo debajo, y las **tendencias por
ejercicio** muestran lo que avanza. **Cuerpo** guarda tus pesajes, juzgados por su promedio
semanal, y la cinta. En Android, **Actividad y sueño** lee tus pasos, tu energía activa y tu
sueño de Health Connect, y no guarda nada.

## Nutrición

Nutrición abre en el día: calorías y macros frente a tu fase, tu **agua** y un bloque por
comida para registrar lo que comes. Debajo vienen los **reportes** de la semana, tu **fase y
metas**, y **Tus datos de alimentación**, para traer un historial o sacar el diario.
[Registro corporal, fases y diario de comidas](/docs/body-and-nutrition) explica cómo
trabajan juntos.

## Guías y herramientas

Toca el **libro** arriba en cualquier pestaña. Guías y herramientas se divide como
metri.info, con los mismos nombres. **Guías** abre con las **respuestas rápidas**, la prueba
de conocimientos y la ruta, y luego lista cada guía bajo las secciones del sitio, con una
descripción de una línea y una palomita cuando la leíste hasta el final. **Herramientas**
reúne las calculadoras en los tres grupos del sitio y los ejercicios. La búsqueda de arriba
encuentra lo que sea, por nombre o por etiqueta. Las calculadoras pueden guardar su
resultado en tu perfil, de donde Inicio lo toma.

La **lista** arriba a la derecha abre todas las guías como un árbol: toca una sección para
desplegarla, una guía para leerla, o la flecha junto a una guía para ver sus secciones y
saltar directo a una. Cada guía muestra **En esta página** bajo su título, y al final las
guías anterior y siguiente de su sección.

## Perfil y ajustes

Toca el engrane arriba en una pestaña y abre **Ajustes**. Aquí defines:

- **Unidades**: kg o lb.
- **Reloj**: 12 o 24 horas.
- **Formato de fecha**: sistema, día/mes/año, mes/día/año, año-mes-día, mes corto o completo.
- **Formato de números**: sistema, 1,234.5, 1.234,5 o 1 234,5.
- **Idioma**: español o inglés.
- **Cuenta**: crear una, cerrar sesión o ver dónde se gestiona la contraseña.

El mismo menú tiene:

- **Notificaciones**: un recordatorio de pesaje los días y a la hora que elijas, uno mensual
  para tomar tus medidas y un consejo al día, cada uno con su propio interruptor. Tus días de entreno planificados también pueden
  ir al calendario del teléfono.
- **Plan**: el respaldo completo (todo en un archivo .json, de ida y de vuelta, sin
  necesidad de cuenta) y el reporte corporal para imprimir. El entrenamiento y la comida
  tienen su propio importar y exportar al final de sus pestañas.

## Consejos prácticos

- **Lo irreversible se confirma manteniendo pulsado.** Los botones de borrar, abandonar y
  descartar se van llenando mientras presionas; si sueltas antes, no pasa nada.
- **Salir de un editor con cambios** pregunta Guardar y salir, Descartar o Cancelar. Nada se
  pierde por accidente.
- **El widget de Android** muestra tu racha y la siguiente sesión en la pantalla de inicio.
  Mantén pulsada la pantalla de inicio, abre Widgets y añade metri.
- **El calendario sigue el horario** que fijaste al empezar el programa: un día planificado
  que pasa sin nada registrado la app lo marca como perdido. Cambia el día de un split en el
  editor del programa y el calendario se mueve con él.
- **¿Dejaste una sesión abierta?** La próxima vez que vuelvas, la app te pregunta si la
  guardas como completada o la descartas.

Relacionado: [Qué significan los iconos y enlaces](/docs/app-conventions),
[Preguntas frecuentes](/docs/app-faq), [Cómo funciona un programa](/docs/how-a-program-works).`,
  },
  {
    id: 'app-conventions',
    category: 'getting-started',
    order: 102,
    title: 'Qué significan los iconos y enlaces',
    description:
      'Los botones, barras, colores y movimientos de la app, para que ningún toque te sorprenda.',
    tags: ['app', 'iconos', 'interfaz', 'convenciones', 'colores'],
    body: `La app usa un conjunto pequeño de señales visuales y las respeta en todas partes. Una
vez que las conoces, no tienes que adivinar qué hace un toque.

## Botones y enlaces

| Señal | Significado |
| --- | --- |
| **Botón lima** | La única acción principal de esa pantalla. Nunca hay más de una. |
| **Texto lima subrayado** | Conocimiento que se puede tocar: "Leer más", "Leer la guía". Abre una guía. |
| **Botón rojo de mantener pulsado** | Irreversible. Mantén hasta que el relleno se complete; suelta antes para cancelar. |
| **Botón con borde o gris** | Acción secundaria: cancelar, saltar, editar. |
| **Leer más después de "…"** | El texto largo se recorta. Toca para expandirlo ahí mismo o abrir la guía completa. |

## La barra superior

| Icono | Significado |
| --- | --- |
| **Libro** | En una pestaña: Guías y herramientas (las respuestas rápidas, Enviar comentarios, todas las guías y calculadoras). En cualquier otra pantalla: la guía de esa pantalla. |
| **Matraz** | Estás en la versión beta. Toca para ver qué hay de nuevo. |
| **Engrane** | El menú: Ajustes, Notificaciones, Plan, y Términos y privacidad. |
| **Anillo alrededor del avatar** | ${SYNC.ringRow} |

${SYNC.ringColours}

## Calendario y tira semanal

| Color | Significado |
| --- | --- |
| **Lima** | Entrenaste ese día. |
| **Rojo** | Un día de entrenamiento planificado que no registraste. |
| **Gris** | Día de descanso, planificado o marcado por ti. |
| **Vacío** | Nada registrado. Los días no planificados nunca cuentan en tu contra. |

Toca cualquier día para abrir su hoja de detalle.

## Señales de diseño

| Elemento | Significado |
| --- | --- |
| **Etiqueta pequeña en mayúsculas y monoespaciada** | Encabezado de sección. Agrupa las tarjetas de abajo. |
| **Chips** | Filtros o etiquetas: días de la semana, grupos musculares, equipamiento. Toca para alternar. |
| **Asa de arrastre en una hoja inferior** | Arrastra hacia abajo para cerrar; toca para expandir. |
| **Asa de arrastre en una fila de lista** | Mantén pulsada la fila y arrastra para reordenar. |
| **Desvanecido en el borde de una lista o tira** | Hay más; desplázate para verlo. |
| **Aviso arriba** | Lo que la pantalla no puede mostrar: un error o algo que pasó fuera de la vista. Se va solo, o deslízalo hacia arriba. |

## Movimiento

Nada rebota. Los diálogos se desvanecen, las hojas suben brevemente, la respuesta al toque
es inmediata. Si algo se anima más que un parpadeo, te está pidiendo que esperes (por
ejemplo, mientras se guarda un entrenamiento).

Relacionado: [Usar la app: módulos y consejos](/docs/app-guide),
[Preguntas frecuentes](/docs/app-faq).`,
  },
  {
    id: 'app-faq',
    category: 'getting-started',
    order: 103,
    title: 'Preguntas frecuentes',
    description:
      'Respuestas cortas sobre la web y la app, los planes, tus datos, la beta y el uso diario.',
    tags: ['app', 'faq', 'planes', 'premium', 'sin conexión', 'datos', 'comentarios'],
    body: `Respuestas cortas a las preguntas que más se repiten. Para un recorrido por cada
pantalla, lee [Usar la app: módulos y consejos](/docs/app-guide).

## Web y app

**¿Cuál es la diferencia entre metri.info y la app?**
La web tiene todas las calculadoras y guías, gratis y sin registro, más tu cuenta opcional
(correo, contraseña, plan). La app es para el entrenamiento diario: registrar series, el
temporizador de descanso, el calendario de constancia, fotos de progreso y recordatorios.
Una sola cuenta sirve en las dos.

**¿La app funciona sin conexión?**
Sí, por completo. La base de datos vive en tu teléfono y cada pantalla lee de ahí.
${SYNC.offline}

## Planes

**¿Qué incluye el plan gratis?**
Todo: programas, registro, calculadoras, guías, calendario, fotos, recordatorios, exportar
e importar. No hace falta cuenta. Una cuenta gratis añade la seguridad de una cuenta y
restaura tu perfil si reinstalas.

**¿Qué añade Premium?**
${SYNC.premium}

**Empecé sin cuenta. ¿Puedo crear una después?**
Sí. Al iniciar sesión, la app adopta el perfil local que ya tienes; no se copia ni se
duplica nada.

## Tus datos

**¿Dónde viven mis datos y qué sale del dispositivo?**
${SYNC.data}
Las fotos y los recordatorios nunca salen del dispositivo en ningún modo. Los
reportes de error llevan solo un id de cuenta, nunca datos personales.

**¿Cómo funcionan exportar e importar?**
Cada módulo tiene los suyos al final de su pestaña, y ninguno necesita cuenta. **Entrenar**
exporta tus programas, sesiones, series, constancia, notas y ajustes de ejercicios, y
calentamientos en un archivo .json e
importa uno; lee solo el entrenamiento del archivo, también de un respaldo completo.
**Nutrición** trae un historial de comidas desde un archivo CSV o JSON (una hoja de cálculo,
otra app, una IA o una exportación de metri): muestra lo que leyó antes de escribir nada,
omite lo que ya está en tu diario y nombra las filas que no puede leer. Exporta el diario
en CSV o JSON y te da una plantilla CSV: una fila por registro, con las columnas date
(AAAA-MM-DD), meal, food, grams, kcal, protein_g, carbs_g, fat_g y fiber_g (también en
español). **Tu plan** guarda el respaldo completo: todo en un solo archivo .json.

Una importación .json añade sus filas con ids nuevos, así que importar el mismo archivo dos
veces lo duplica (la de comida es la excepción: omite lo que ya está). El **Llénalo con IA**
de cada pestaña copia un prompt listo: pégalo en cualquier asistente, describe tu historial
y te escribe un archivo para importar.

**¿Qué significa el anillo alrededor de mi avatar?**
${SYNC.ring}

## La versión beta

**¿Por qué un APK y no la Play Store?**
metri está en beta abierta. Distribuir el APK directamente permite que las actualizaciones
te lleguen el mismo día sin pasar por la revisión de la tienda, y la mayoría llegan por
aire sin reinstalar.

**¿Por qué no hay versión para iOS?**
Apple exige TestFlight para las betas y ese paso aún no está preparado. El código ya corre
en iOS, así que llegará cuando la beta se estabilice.

## Uso diario

**¿Cómo se comportan las notificaciones de descanso con el teléfono bloqueado?**
En Android, el temporizador publica una notificación con cuenta regresiva en vivo dibujada
por el sistema, así que sigue corriendo con la app en segundo plano o la pantalla apagada.
Tiene botones **Omitir**, **+30 s** y **+1 min** que funcionan desde la pantalla de
bloqueo, y tocarla te devuelve a la siguiente serie. Cuando se acaba el tiempo, cambia a
"Descanso terminado".

**¿Cómo cambio el idioma o el formato de fecha, de números o de reloj?**
Toca el engrane arriba en una pestaña y abre **Ajustes**. Idioma, Formato de hora, Formato
de fecha y Formato de números están ahí y se aplican al instante.

**¿Cómo envío comentarios?**
Toca el libro arriba en cualquier pestaña, abre **Respuestas rápidas** y toca **Enviar
comentarios**. Llega directo al equipo y define lo que sigue.

Relacionado: [Qué significan los iconos y enlaces](/docs/app-conventions),
[¿Qué es metri?](/docs/welcome).`,
  },
  {
    id: 'body-and-nutrition',
    category: 'getting-started',
    order: 104,
    title: 'Registro corporal, fases y diario de comidas',
    description:
      'Cómo trabajan juntos en la app el registro corporal, la fase y el diario de comidas.',
    tags: ['nutrición', 'fase', 'definición', 'volumen', 'peso', 'medidas', 'diario', 'macros'],
    body: `metri une tres cosas: lo que **comes**, cómo responde tu **cuerpo** y la
**fase** que dice qué debería estar pasando. El diario y la fase viven en la
pestaña Nutrición; el registro corporal vive en Métricas.

## El registro corporal (pestaña Métricas)

- **Pésate** tan seguido como quieras — a diario es lo mejor. metri juzga el
  **promedio semanal**, nunca una sola lectura, y te avisa cuando un salto es
  solo agua.
- **Check-in** una vez por semana: báscula y cinta en la misma sesión. Elige un
  día pasado en la pantalla de check-in para corregirlo o borrarlo.
- El peso siempre se muestra con tu **zona clave** — cintura en hombres, cadera
  en mujeres — porque juntos dicen lo que ninguno dice solo.

| Pesajes en la semana | Qué hace metri                           |
| -------------------- | ---------------------------------------- |
| 3 o más              | Promedia y juzga la semana               |
| 1–2                  | Muestra el número, no lo juzga           |
| 0                    | Deja la semana pendiente                 |

Activa zonas opcionales en **Elegir qué zonas medir**. Agregar el cuello permite
a metri estimar tu grasa corporal con la cinta; te ofrece el número y tú decides
si guardarlo.

## La fase (pestaña Nutrición)

Elige **definir, mantener, recomp o volumen**. Si guardaste tu % de grasa, metri
sugiere una y explica por qué — siempre puedes cambiarla. Con tus calorías de
mantenimiento y el ritmo que elijas fija calorías y macros, y arma un **peso
objetivo semana a semana**.

- Proteína y grasa se quedan fijas. Cuando las calorías deben cambiar, cambian
  los **carbos**.
- Un ajuste de calorías solo se propone tras **dos semanas seguidas** fuera del
  plan, y es pequeño a propósito. Después espera otras dos semanas.
- Si un ritmo te llevara por debajo de una ingesta segura, las calorías se quedan
  en un mínimo y metri lo dice: alcanza el ritmo con pasos y cardio, no con menos
  comida.

## El diario de comidas (pestaña Nutrición)

Registra por comida. Busca en los alimentos incluidos (español e inglés), reusa
**Recientes**, crea tu **propio alimento** desde la etiqueta del empaque, o usa
**Registro rápido** para escribir las calorías de una comida que no puedes pesar.

- Pesa la comida en **crudo** y regístrala en crudo, salvo que el nombre diga
  cocido.
- El número que importa es el **promedio de 7 días**, contado sobre los días que
  registraste. Un día de más o de menos no cambia nada — en el diario no hay rojo.
- **Trae un historial** desde el final de la pestaña: un archivo CSV o JSON de una hoja de
  cálculo, otra app o una IA. metri muestra lo que leyó (los registros nuevos, sus días, las
  filas que no puede leer) antes de escribir nada, y omite lo que ya está registrado. El
  diario sale en CSV o JSON desde el mismo lugar.
- Todo funciona sin conexión. Los valores nutricionales incluidos vienen de USDA
  FoodData Central.

## Relacionado

- [Medir el progreso](/docs/measuring-progress)
- [Seguimiento del peso](/docs/weight-tracking)
- [Leer tus números](/docs/reading-your-numbers)
- [¿Definir, volumen o mantener?](/docs/choosing-your-phase)
- [Cómo contar macros](/docs/macros)`,
  },
  {
    id: 'records-and-suggestions',
    category: 'training',
    order: 101,
    title: 'Récords, progreso y cargas sugeridas',
    description:
      'Qué cuenta como récord, cómo se lee el progreso en semanas y de dónde sale una carga sugerida.',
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

Relacionado: [intensidad y RIR](/docs/training-intensity),
[cuándo probar un máximo](/docs/when-to-test-rm),
[sobrecarga progresiva](/docs/progressive-overload).`,
  },
  {
    id: 'training-at-home',
    category: 'training',
    order: 102,
    title: 'Entrenar en casa: lo que puede y lo que no',
    description:
      'Lo que construyen en casa unas mancuernas, una banca, una barra y ligas, lo que no, y cuándo toca un gym.',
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
[cuándo probar un máximo](/docs/when-to-test-rm).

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

Relacionado: [sobrecarga progresiva](/docs/progressive-overload),
[intensidad y RIR](/docs/training-intensity),
[volumen, frecuencia y descanso](/docs/volume-frequency),
[cómo funciona un programa](/docs/how-a-program-works).`,
  },
];

/**
 * Terms the app's guides and screens use that metri.info's glossary does not
 * define (a term both define takes the web's words). `glossaryDoc` sorts them
 * in among the web's.
 */
export const appGlossaryTerms: GlossaryTerm[] = [
  {
    term: 'Volumen (bulk)',
    meaning:
      'Fase en superávit calórico para ganar peso, idealmente 0,5–1% del peso corporal al mes',
  },
  {
    term: 'Concéntrica',
    meaning: 'La fase de subida, donde el músculo se acorta; hazla rápido',
  },
  {
    term: 'Definición (cut)',
    meaning: 'Fase en déficit calórico para perder grasa, normalmente 300–500 g por semana',
  },
  {
    term: 'Deload (descarga)',
    meaning: 'Semana ligera planificada para soltar fatiga y ver el progreso real',
  },
  {
    term: 'Densidad',
    meaning: 'Trabajo realizado por unidad de tiempo; descansos más cortos la suben',
  },
  {
    term: 'Series descendentes',
    meaning: 'Mismo peso en todas las series, las reps bajan con la fatiga (p. ej. 8-6-4)',
  },
  {
    term: 'Pausa de dieta (diet break)',
    meaning:
      '1–2 semanas en mantenimiento dentro de una definición larga; una herramienta de adherencia, no un reinicio metabólico',
  },
  {
    term: 'Dirty bulk',
    meaning:
      'Superávit a base de procesados: más grasa, peor sensibilidad a la insulina, no más músculo',
  },
  {
    term: 'Excéntrica',
    meaning: 'La fase de bajada (~3 s)',
  },
  {
    term: 'Proteína de alto valor biológico',
    meaning:
      'Proteína con perfil completo de aminoácidos que el cuerpo aprovecha bien: huevo, lácteos, carne, pescado',
  },
  {
    term: 'Tensión mecánica',
    meaning: 'El principal motor del crecimiento muscular',
  },
  {
    term: 'NEAT',
    meaning:
      'Actividad no deportiva: pasos, escaleras, tareas. Primera palanca cuando una definición se frena',
  },
  {
    term: 'Por mano',
    meaning:
      'El peso de **una** mancuerna (el "peso por mancuerna" de la hoja): lo que registras en un ejercicio con mancuernas. Con una en cada mano, el peso movido (peso × reps) lo cuenta dos veces',
  },
  {
    term: 'Series de aproximación',
    meaning:
      'Series ligeras de calentamiento que no cuentan (~RIR 10), subiendo hasta el peso de trabajo',
  },
  {
    term: 'Recomposición',
    meaning:
      'Perder grasa y ganar músculo con el mismo peso corporal, normalmente en mantenimiento',
  },
  {
    term: 'Prueba de repeticiones',
    meaning:
      'Una serie tope con todas las repeticiones limpias a un peso que puedas repetir; el siguiente bloque, más repeticiones con ese peso es progreso. La prueba de la semana 4 de los programas Metri Casa',
  },
  {
    term: 'Rampa de RIR',
    meaning:
      'Reducir el RIR semana a semana dentro de un bloque hasta llegar al fallo en la última',
  },
  {
    term: 'Series rectas',
    meaning:
      'Mismas reps en todas las series (p. ej. 3×8); baja el peso ~5% por serie para mantenerlas',
  },
  {
    term: 'Fallo técnico',
    meaning:
      'El punto en que la siguiente rep rompería la técnica; la señal de parar en series efectivas',
  },
];
