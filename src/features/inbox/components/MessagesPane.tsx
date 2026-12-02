import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import {
  ActivityIcon,
  CameraIcon,
  CheckIcon,
  CutleryIcon,
  DumbbellIcon,
  FlameIcon,
  ListIcon,
  RulerIcon,
  ScaleIcon,
  SparksIcon,
  TimerIcon,
} from '@/components/icons';
import { Button, EmptyState } from '@/components/ui';
import { CONTROL_FONT_SCALE, LABEL_TEXT } from '@/components/ui/typography';
import { useI18n, useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { useDateFormat } from '@/lib/useDateFormat';
import { useTheme } from '@/theme/theme-context';

import { KIND_LABEL, messageCopy, startCopy, targetLink, type InboxLink } from '../copy';
import {
  dismissedTasks,
  START_STEPS,
  START_TARGET,
  startList,
  startProgress,
  startTaskId,
  type StartStep,
  type StartTask,
} from '../start';
import { dismissedMessages, inboxList } from '../state';
import {
  dismissMessage,
  markMessagesRead,
  markMessageUnread,
  restoreMessage,
  useInboxState,
} from '../store';
import { RULE_META, type InboxKind, type InboxMessage, type InboxTarget } from '../types';
import { DismissedRow } from './DismissedRow';
import { InboxRow, type RowAction } from './InboxRow';
import { StartHeader } from './StartHeader';

const KIND_GLYPH: Record<InboxKind, typeof ActivityIcon> = {
  insight: ActivityIcon,
  reminder: TimerIcon,
  news: SparksIcon,
};

/** Each first step's glyph while it is to do; a done one shows a check instead. */
const STEP_GLYPH: Record<StartStep, typeof ActivityIcon> = {
  profile: RulerIcon,
  program: ListIcon,
  workout: DumbbellIcon,
  'weigh-in': ScaleIcon,
  phase: FlameIcon,
  food: CutleryIcon,
  photo: CameraIcon,
};

type Props = {
  userId: string;
  /** Ids dismissed during this visit: drawn in place with Undo until the inbox closes. */
  visit: ReadonlySet<string>;
  /** A note dismissed (true) or brought back (false) during this visit. */
  onVisit: (id: string, dismissed: boolean) => void;
  /** Goes where a note leads (the sheet closes first for a screen of the app). */
  onFollow: (link: InboxLink) => void;
};

/**
 * The Messages segment: the first steps while any is left to do ("Getting
 * started · 3 of 7 done"), then the notes, then what was dismissed, on demand.
 * Every row carries its actions as buttons — Do it (or Open), Mark as read /
 * unread, the cross — and a row dismissed now leaves an Undo in its place.
 */
export const MessagesPane = ({ userId, visit, onVisit, onFollow }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const { muted, brand } = useTheme();
  const { dateKey } = useDateFormat();
  const { messages, tasks, read, dismissed } = useInboxState(userId);
  const [showDismissed, setShowDismissed] = useState(false);

  // Dismissed before this visit: out of the list. This visit's stay in place, with Undo.
  const hidden = useMemo(
    () => new Set([...dismissed].filter((id) => !visit.has(id))),
    [dismissed, visit],
  );
  const notes = inboxList(messages, hidden);
  const steps = startList(tasks, hidden);
  const progress = startProgress(tasks, dismissed);
  const awaySteps = dismissedTasks(tasks, hidden);
  const awayNotes = dismissedMessages(messages, hidden);
  const awayCount = awaySteps.length + awayNotes.length;

  const open = (id: string, target: InboxTarget) => {
    markMessagesRead([id]);
    onFollow(targetLink(target, locale));
  };
  const toggleRead = (id: string) => {
    if (read.has(id)) {
      markMessageUnread(id);
      announce(t('inbox.markedUnread'));
    } else {
      markMessagesRead([id]);
      announce(t('inbox.markedRead'));
    }
  };
  const dismiss = (id: string) => {
    dismissMessage(id);
    onVisit(id, true);
    announce(t('inbox.dismissed'));
  };
  const undo = (id: string) => {
    restoreMessage(id);
    onVisit(id, false);
    announce(t('inbox.restored'));
  };
  const restore = (id: string) => {
    restoreMessage(id);
    announce(t('inbox.restored'));
  };

  const readAction = (id: string, title: string): RowAction =>
    read.has(id)
      ? {
          label: t('inbox.markUnread'),
          accessibilityLabel: t('inbox.markUnreadNamed', { title }),
          onPress: () => toggleRead(id),
        }
      : {
          label: t('inbox.markRead'),
          accessibilityLabel: t('inbox.markReadNamed', { title }),
          onPress: () => toggleRead(id),
        };
  const goAction = (doIt: boolean, title: string, onPress: () => void): RowAction => ({
    label: t(doIt ? 'inbox.doIt' : 'inbox.open'),
    accessibilityLabel: t(doIt ? 'inbox.doItNamed' : 'inbox.openNamed', { title }),
    onPress,
    primary: true,
  });
  const restoreAction = (id: string, title: string): RowAction => ({
    label: t('inbox.restore'),
    accessibilityLabel: t('inbox.restoreNamed', { title }),
    onPress: () => restore(id),
    primary: true,
  });

  const stepMeta = (step: StartStep) => t('inbox.start.step', { n: START_STEPS.indexOf(step) + 1 });
  const noteMeta = (m: InboxMessage) =>
    `${t(KIND_LABEL[RULE_META[m.rule].kind])} · ${dateKey(m.date)}`;

  const stepRow = (task: StartTask) => {
    const id = startTaskId(task.step);
    const { title, body } = startCopy(task.step, t);
    if (visit.has(id)) return <DismissedRow key={id} title={title} onUndo={() => undo(id)} />;
    const Glyph = task.done ? CheckIcon : STEP_GLYPH[task.step];
    const go = () => open(id, START_TARGET[task.step]);
    return (
      <InboxRow
        key={id}
        glyph={<Glyph color={task.done ? brand : muted} size={17} />}
        // Done is a check AND the word, never the colour alone.
        meta={task.done ? `${stepMeta(task.step)} · ${t('inbox.done')}` : stepMeta(task.step)}
        title={title}
        body={body}
        unread={!task.done && !read.has(id)}
        unreadLabel={t('inbox.unread')}
        onOpen={go}
        onDismiss={() => dismiss(id)}
        // A done step has nothing left to read or do: it only opens.
        actions={
          task.done
            ? [goAction(false, title, go)]
            : [goAction(true, title, go), readAction(id, title)]
        }
      />
    );
  };

  const noteRow = (m: InboxMessage) => {
    const { title, body } = messageCopy(m, t);
    if (visit.has(m.id)) return <DismissedRow key={m.id} title={title} onUndo={() => undo(m.id)} />;
    const { kind, target } = RULE_META[m.rule];
    const Glyph = KIND_GLYPH[kind];
    const go = () => open(m.id, target);
    return (
      <InboxRow
        key={m.id}
        glyph={<Glyph color={muted} size={17} />}
        meta={noteMeta(m)}
        title={title}
        body={body}
        unread={!read.has(m.id)}
        unreadLabel={t('inbox.unread')}
        external={'url' in targetLink(target, locale)}
        onOpen={go}
        onDismiss={() => dismiss(m.id)}
        // A reminder is something to do; an insight or a page is something to look at.
        actions={[goAction(kind === 'reminder', title, go), readAction(m.id, title)]}
      />
    );
  };

  return (
    <>
      {steps.length ? (
        <>
          <StartHeader done={progress.done} total={progress.total} />
          {steps.map(stepRow)}
        </>
      ) : null}
      {steps.length && notes.length ? (
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className={`pb-1 pt-6 ${LABEL_TEXT}`}
        >
          {t('inbox.notesTitle')}
        </Text>
      ) : null}
      {notes.map(noteRow)}
      {!steps.length && !notes.length ? <EmptyState hint={t('inbox.empty')} /> : null}
      {awayCount ? (
        <View className="mt-4">
          <Button
            label={
              showDismissed
                ? t('inbox.hideDismissed')
                : t('inbox.showDismissed', { count: awayCount })
            }
            accessibilityState={{ expanded: showDismissed }}
            variant="ghost"
            size="md"
            fullWidth={false}
            onPress={() => setShowDismissed((shown) => !shown)}
          />
          {showDismissed ? (
            <>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className={`pb-1 pt-3 ${LABEL_TEXT}`}
              >
                {t('inbox.dismissedTitle')}
              </Text>
              {awaySteps.map((task) => {
                const id = startTaskId(task.step);
                const { title, body } = startCopy(task.step, t);
                const Glyph = STEP_GLYPH[task.step];
                return (
                  <InboxRow
                    key={id}
                    glyph={<Glyph color={muted} size={17} />}
                    meta={stepMeta(task.step)}
                    title={title}
                    body={body}
                    unread={false}
                    unreadLabel={t('inbox.unread')}
                    actions={[restoreAction(id, title)]}
                  />
                );
              })}
              {awayNotes.map((m) => {
                const { title, body } = messageCopy(m, t);
                const Glyph = KIND_GLYPH[RULE_META[m.rule].kind];
                return (
                  <InboxRow
                    key={m.id}
                    glyph={<Glyph color={muted} size={17} />}
                    meta={noteMeta(m)}
                    title={title}
                    body={body}
                    unread={false}
                    unreadLabel={t('inbox.unread')}
                    actions={[restoreAction(m.id, title)]}
                  />
                );
              })}
            </>
          ) : null}
        </View>
      ) : null}
    </>
  );
};
