import type { DocSection } from '../../types';

export const app: DocSection[] = [
  {
    id: 'app-guide',
    category: 'app',
    title: 'Usar la app: módulos y consejos',
    tags: ['app', 'guía', 'inicio', 'entrenar', 'progreso', 'ajustes', 'widget'],
    body: `La app tiene cuatro pestañas abajo. Arriba en cada una hay un libro que abre
**Guías y herramientas** y un menú detrás del engrane. Esta guía recorre cada pestaña en el
orden en que las vas a encontrar y termina con los pequeños hábitos que hacen más rápido el
uso diario.

## Inicio

Inicio es tu día de un vistazo, en el orden en que lo usas. **Comida de hoy** compara las
calorías que llevas con el objetivo de tu fase, con un botón por comida que abre la búsqueda
de alimentos para ella. **Próximo entrenamiento** muestra el siguiente split con **Iniciar**,
o **Continuar** si tienes una sesión abierta. El **calendario** es la tira semanal; toca
**Mes** para ver el mes completo, y cualquier día abre su detalle. Después vienen tus
**fotos de progreso**.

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

Toca **Empezar** en un programa y la app lo valida primero (cada fase necesita splits, cada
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

Tras una serie arranca el **temporizador de descanso**. Puedes sumar **+30 s**, **+1 min**
o **+2 min**, o saltarlo. En Android también publica una notificación en la pantalla de
bloqueo con **cuenta regresiva en vivo** y botones **Saltar**, **+30 s** y **+1 min**, para
que dejes el teléfono en el banco. Tocar la notificación te devuelve a la siguiente serie.
Cuando el descanso termina, la notificación cambia a "Descanso terminado".

## Progreso

El **calendario de constancia** muestra un punto por día: **lima** es que entrenaste,
**rojo** es un día planificado que faltaste, **gris** es descanso. Solo los días
planificados pueden romper una racha; los no planificados son neutros. Toca cualquier día
para abrir la **hoja de detalle** con cada serie que registraste y un botón para **compartir**
cada sesión con la misma tarjeta, para publicarla o guardarla. Desde esa hoja también puedes
marcar a mano un día pasado.

Progreso también sigue tu **peso corporal** (con tu BMR y TDEE de las calculadoras) y tus
**fotos de progreso**, que puedes comparar lado a lado. Las fotos se quedan en el
dispositivo.

## Guías y herramientas

Toca el **libro** arriba en cualquier pestaña. Guías y herramientas abre con las
**respuestas rápidas** y luego reúne todas las **calculadoras** y todas las **guías**,
agrupadas por tema, y los ejercicios. Busca por nombre o por etiqueta. Las calculadoras
pueden guardar su resultado en tu perfil, y así Inicio y Progreso lo recogen.

## Perfil y ajustes

Toca el engrane arriba en una pestaña y abre **Ajustes**. Aquí defines:

- **Unidades**: kg o lb.
- **Reloj**: 12 o 24 horas.
- **Formato de fecha**: sistema, día/mes/año, mes/día/año, año-mes-día, mes corto o completo.
- **Formato de números**: sistema, 1,234.5, 1.234,5 o 1 234,5.
- **Idioma**: español o inglés.
- **Cuenta**: crear una, cerrar sesión o ver dónde se gestiona la contraseña.

El mismo menú tiene:

- **Notificaciones**: un recordatorio de pesaje los días y a la hora que elijas, y un consejo
  al día, cada uno con su propio interruptor. Tus días de entreno planificados también pueden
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
  que pasa sin nada registrado se marca como perdido por ti. Cambia el día de un split en el
  editor del programa y el calendario se mueve con él.
- **¿Dejaste una sesión abierta?** La próxima vez que vuelvas, la app te pregunta si la
  guardas como completada o la descartas.

Relacionado: [Qué significan los iconos y enlaces](/docs/app-conventions),
[Preguntas frecuentes](/docs/app-faq), [Cómo funciona un programa](/docs/how-a-program-works).`,
  },
  {
    id: 'app-conventions',
    category: 'app',
    title: 'Qué significan los iconos y enlaces',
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
| **Anillo alrededor del avatar** | Estado de la sincronización. Solo aparece con Premium. |

Colores del anillo: **verde** es que todo está respaldado, **azul** es que está
sincronizando ahora, **gris** es sin conexión con cambios en cola, **rojo** es que la última
sincronización falló. Toca el avatar para ver detalles y actividad reciente.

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
| **Chevron en el borde de una lista** | Hay más; desplázate para verlo. |
| **Aviso en la parte inferior** | Confirmación de guardar, borrar, empezar o abandonar. Desaparece solo. |

## Movimiento

Nada rebota. Los diálogos se desvanecen, las hojas suben brevemente, la respuesta al toque
es inmediata. Si algo se anima más que un parpadeo, te está pidiendo que esperes (por
ejemplo, mientras se guarda un entrenamiento).

Relacionado: [Usar la app: módulos y consejos](/docs/app-guide),
[Preguntas frecuentes](/docs/app-faq).`,
  },
  {
    id: 'app-faq',
    category: 'app',
    title: 'Preguntas frecuentes',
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
Sí, por completo. La base de datos vive en tu teléfono y cada pantalla lee de ahí. La
sincronización, cuando la tienes, corre en segundo plano cada vez que hay conexión.

## Planes

**¿Qué incluye el plan gratis?**
Todo: programas, registro, calculadoras, guías, calendario, fotos, recordatorios, exportar
e importar. No hace falta cuenta. Una cuenta gratis añade la seguridad de una cuenta y
restaura tu perfil si reinstalas.

**¿Qué añade Premium?**
Sincronización y respaldo automáticos en la nube, para que tu entrenamiento esté seguro e
idéntico en todos tus dispositivos. Necesita una cuenta gratis primero. Durante la beta, el
acceso se concede a petición.

**Empecé sin cuenta. ¿Puedo crear una después?**
Sí. Al iniciar sesión, la app adopta el perfil local que ya tienes; no se copia ni se
duplica nada.

## Tus datos

**¿Dónde viven mis datos y qué sale del dispositivo?**
Todo se guarda en el teléfono. Sin Premium, nada sale de él. Con Premium, tus datos de
entrenamiento (programas, sesiones, series, constancia, métricas corporales) se sincronizan
con tu cuenta. Las fotos y los recordatorios nunca salen del dispositivo en ningún modo. Los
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
Es el indicador de sincronización y solo aparece con Premium. Verde es respaldado, azul es
sincronizando, gris es sin conexión con cambios en cola, rojo es que la última
sincronización falló. Toca el avatar para ver detalles. Fuera de eso, los fallos de
sincronización son silenciosos a propósito.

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
Tiene botones **Saltar**, **+30 s** y **+1 min** que funcionan desde la pantalla de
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
    category: 'app',
    title: 'Registro corporal, fases y diario de comidas',
    tags: ['nutrición', 'fase', 'definición', 'volumen', 'peso', 'medidas', 'diario', 'macros'],
    body: `metri une tres cosas: lo que **comes**, cómo responde tu **cuerpo** y la
**fase** que dice qué debería estar pasando. El diario y la fase viven en la
pestaña Nutrición; el registro corporal vive en Progreso, junto a tus fotos.

## El registro corporal (pestaña Progreso)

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
];
