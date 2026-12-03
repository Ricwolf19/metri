import type { Href } from 'expo-router';

import { roadmapUrl } from '@/features/beta/links';
import type { Locale } from '@/i18n';
import { WEB_URL } from '@/lib/env';

/**
 * What's new, told to the lifter: a curated list, not the changelog —
 * `CHANGELOG.md` is release-please's developer text, in English. CONTENT, like
 * the meal ideas: bilingual copy beside the data, never the dictionaries. A
 * release with something a lifter would notice adds its item at the TOP (newest
 * first); an item may wait for its version until its release is cut. Ids are a
 * contract (the seen marks key on them): never rename or reuse one.
 */

type Copy = { title: string; body: string };

export type WhatsNewItem = {
  id: string;
  /** `app`: shipped in a release. `web`: new on metrifitness.com, opened in the browser. */
  kind: 'app' | 'web';
  /** The release that shipped it ('1.27.0'); none for the web, or before the release is cut. */
  version?: string;
  /** 'YYYY-MM-DD'. */
  date: string;
  copy: Record<Locale, Copy>;
  /** Where a tap leads: a screen of the app, or a page of metrifitness.com in each language. */
  link?: { href: Href } | { url: Record<Locale, string> };
};

export const WHATS_NEW: readonly WhatsNewItem[] = [
  {
    id: 'inbox',
    kind: 'app',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'Your inbox',
        body: "The bell at the top of every tab keeps what metri notices in your training, food and weigh-ins, and what's new. It is all worked out on your phone, and nothing is sent anywhere.",
      },
      es: {
        title: 'Tu buzón',
        body: 'La campana en el encabezado de cada pestaña guarda lo que metri nota en tu entrenamiento, tu alimentación y tus pesajes, y lo nuevo de la app. Todo se calcula en tu teléfono y nada se envía a ningún lado.',
      },
    },
  },
  {
    id: 'update-popup',
    kind: 'app',
    version: '1.27.0',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'Updates in one tap',
        body: 'When an update is ready, metri offers it once as you open the app: restart to apply it, or download the new version. "Later" leaves its card on Home.',
      },
      es: {
        title: 'Actualizaciones en un toque',
        body: 'Cuando hay una actualización lista, metri te la ofrece una vez al abrir la app: reinicia para aplicarla o descarga la nueva versión. «Más tarde» deja su tarjeta en Inicio.',
      },
    },
  },
  {
    id: 'week-sets',
    kind: 'app',
    version: '1.26.0',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'Sets per muscle this week',
        body: "Metrics shows each muscle's working sets since Monday against the 10–20 range. Tap one to see what trained it.",
      },
      es: {
        title: 'Series por músculo esta semana',
        body: 'Métricas muestra las series efectivas de cada músculo desde el lunes frente al rango de 10–20. Toca uno para ver qué lo entrenó.',
      },
    },
    link: { href: '/(tabs)/metrics' },
  },
  {
    id: 'water-reports',
    kind: 'app',
    version: '1.26.0',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'Water and weekly reports',
        body: 'Log water against a daily target, and read your week in Nutrition: calories per day, the split by meal, and macros and nutrients against your goals.',
      },
      es: {
        title: 'Agua y reportes semanales',
        body: 'Registra el agua frente a una meta diaria y revisa tu semana en Nutrición: calorías por día, el reparto por comida, y macros y nutrientes frente a tus metas.',
      },
    },
    link: { href: '/(tabs)/nutrition' },
  },
  {
    id: 'phone-calendar',
    kind: 'app',
    version: '1.26.0',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'Training days in your calendar',
        body: "Turn it on in Notifications and your plan's training days appear in your phone's calendar as all-day events.",
      },
      es: {
        title: 'Tus días de entrenamiento en el calendario',
        body: 'Actívalo en Notificaciones y los días de entrenamiento de tu plan aparecen en el calendario de tu teléfono como eventos de todo el día.',
      },
    },
    link: { href: '/notifications' },
  },
  {
    id: 'guides-from-web',
    kind: 'app',
    version: '1.26.0',
    date: '2026-12-02',
    copy: {
      en: {
        title: 'The guides from metrifitness.com',
        body: "Guides & tools carries the same guides as the website, the app manual included, and every calculator now has the web's slider and a lb ↔ kg converter.",
      },
      es: {
        title: 'Las guías de metrifitness.com',
        body: 'Guías y herramientas trae las mismas guías que el sitio web, el manual de la app incluido, y cada calculadora tiene ahora el control deslizante de la web y un conversor de lb ↔ kg.',
      },
    },
    link: { href: '/explore' },
  },
  {
    id: 'web-search',
    kind: 'web',
    date: '2026-12-01',
    copy: {
      en: {
        title: 'Instant search on metrifitness.com',
        body: 'Search every guide and tool from any page of the website, on your phone too.',
      },
      es: {
        title: 'Búsqueda instantánea en metrifitness.com',
        body: 'Busca cualquier guía o herramienta desde cualquier página del sitio, también en tu teléfono.',
      },
    },
    link: { url: { en: WEB_URL, es: `${WEB_URL}/es` } },
  },
  {
    id: 'session-dock',
    kind: 'app',
    version: '1.25.0',
    date: '2026-12-01',
    copy: {
      en: {
        title: 'Workout controls within reach',
        body: "During a session, the set's controls and the rest timer sit at the bottom of the screen, under your thumb.",
      },
      es: {
        title: 'Los controles del entrenamiento, a la mano',
        body: 'Durante una sesión, los controles de la serie y el temporizador de descanso quedan abajo en la pantalla, al alcance del pulgar.',
      },
    },
  },
  {
    id: 'train-at-home',
    kind: 'app',
    version: '1.24.0',
    date: '2026-11-29',
    copy: {
      en: {
        title: 'Train at home',
        body: 'The Metri Home plans and their exercises, resistance bands included, are on the Train tab.',
      },
      es: {
        title: 'Entrena en casa',
        body: 'Los planes Metri Casa y sus ejercicios, bandas elásticas incluidas, están en la pestaña Entrenar.',
      },
    },
    link: { href: '/(tabs)/training' },
  },
  {
    id: 'food-import',
    kind: 'app',
    version: '1.24.0',
    date: '2026-11-29',
    copy: {
      en: {
        title: 'Bring your food diary',
        body: 'Import your food history as CSV or JSON from another app or an AI assistant, and export it whenever you like, in Nutrition\'s "Your food data".',
      },
      es: {
        title: 'Trae tu diario de comidas',
        body: 'Importa tu historial de comidas en CSV o JSON desde otra app o un asistente de IA, y expórtalo cuando quieras, en «Tus datos de alimentación» de Nutrición.',
      },
    },
    link: { href: '/(tabs)/nutrition' },
  },
  {
    id: 'web-roadmap',
    kind: 'web',
    date: '2026-11-17',
    copy: {
      en: {
        title: 'The roadmap on metrifitness.com',
        body: 'Ten questions, then a phase to start from and the steps to take, in order. Retake it whenever you like; your result stays.',
      },
      es: {
        title: 'La ruta en metrifitness.com',
        body: 'Diez preguntas y luego una fase para empezar y los pasos a seguir, en orden. Repítela cuando quieras; tu resultado se guarda.',
      },
    },
    link: { url: { en: roadmapUrl('en'), es: roadmapUrl('es') } },
  },
];

/** Newest first; items of one day keep the list's order (the curated one). */
export const whatsNewList = (items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewItem[] =>
  items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => b.item.date.localeCompare(a.item.date) || a.i - b.i)
    .map(({ item }) => item);

/**
 * What counts as seen before the lifter ever opens the inbox: everything but
 * the newest item, so a first look shows one piece of news, not a backlog.
 */
export const seedSeenNews = (items: readonly WhatsNewItem[] = WHATS_NEW): string[] =>
  whatsNewList(items)
    .slice(1)
    .map((item) => item.id);
