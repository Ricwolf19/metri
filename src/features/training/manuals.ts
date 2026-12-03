import type { Manual } from '@/features/manuals/types';

/**
 * Training's manuals (`ManualButton`): the program on the Train tab, and the
 * calendar on Metrics (`CalendarSection`), which reads the schedule the program set.
 */
export const TRAINING_MANUALS = {
  program: {
    title: 'training.currentProgram',
    what: 'manual.training.program.what',
    how: 'manual.training.program.how',
    read: [
      'manual.training.program.read1',
      'manual.training.program.read2',
      'manual.training.program.read3',
      'manual.training.program.read4',
    ],
    act: 'manual.training.program.act',
    docId: 'how-a-program-works',
  },
  calendar: {
    title: 'home.calendar',
    what: 'manual.training.calendar.what',
    how: 'manual.training.calendar.how',
    read: [
      'manual.training.calendar.read1',
      'manual.training.calendar.read2',
      'manual.training.calendar.read3',
      'manual.training.calendar.read4',
    ],
    act: 'manual.training.calendar.act',
    docId: 'app-guide',
  },
} as const satisfies Record<string, Manual>;
