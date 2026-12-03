import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { TopBar } from '@/components/TopBar';
import { Screen } from '@/components/ui';
import { BODY_TEXT, HINT_TEXT } from '@/components/ui/typography';
import { LeaveTo } from '@/features/photos/components/LeaveTo';
import { buildSharedProgram, canShareProgram } from '@/features/plan/program-share';
import { encodeProgramShare, ShareTooLargeError } from '@/features/plan/program-share-codec';
import { QR_INK, QR_PAPER } from '@/features/plan/qr-colors';
import { getProgram } from '@/features/training/programs.repo';
import { useT, type TranslationKey } from '@/i18n';
import { captureError } from '@/lib/telemetry';

/** Long enough for the scanner to lock a code, short enough that a full sweep takes seconds. */
const FRAME_MS = 400;
/** Its own tag: a session's keep-awake underneath must survive this screen closing. */
const KEEP_AWAKE_TAG = 'program-share';

type Built = { name: string; codes: string[] } | { error: TranslationKey };

/** Null when the program may not travel: gone, or a preset every install already has. */
const build = (programId: string, userProgramId: string | null): Built | null => {
  const program = getProgram(programId);
  if (!program || !canShareProgram(program)) return null;
  try {
    const shared = buildSharedProgram(programId, userProgramId);
    if (!shared) return { error: 'programShare.empty' };
    return { name: shared.name, codes: encodeProgramShare(shared) };
  } catch (e) {
    if (e instanceof ShareTooLargeError) return { error: 'programShare.tooBig' };
    captureError(e);
    return { error: 'programShare.buildFailed' };
  }
};

/**
 * A program as a cycling run of QR codes for another phone's scanner
 * (`/training/scan`). Only the plan travels — the codec's payload rule — and
 * the codes are dark on a white quiet zone whatever the theme: a camera needs
 * the contrast. The screen stays awake while it is shown. Only the lifter's
 * own programs get here: a link to a preset's (every install has it) leaves
 * for the program screen instead of drawing codes.
 */
const ShareProgram = () => {
  const { id, up } = useLocalSearchParams<{ id: string; up?: string }>();
  const t = useT();
  const { width } = useWindowDimensions();
  useKeepAwake(KEEP_AWAKE_TAG, { suppressDeactivateWarnings: true });
  const programId = typeof id === 'string' ? id : '';
  const [built] = useState(() => build(programId, typeof up === 'string' && up ? up : null));
  const [frame, setFrame] = useState(0);
  const total = built && 'codes' in built ? built.codes.length : 0;

  useEffect(() => {
    if (total < 2) return;
    const timer = setInterval(() => setFrame((n) => (n + 1) % total), FRAME_MS);
    return () => clearInterval(timer);
  }, [total]);

  if (!programId) return <Redirect href="/training" />;
  if (!built) {
    return <LeaveTo href={{ pathname: '/training/program/[id]', params: { id: programId } }} />;
  }
  // The screen's gutters (2 × 17.5) and the paper's own p-3 (2 × 10.5); no card around it.
  const size = Math.min(width - 56, 340);

  return (
    <Screen
      scroll
      edges={['top']}
      contentClassName="px-5 pb-10"
      header={
        <TopBar
          showBack
          title={t('programShare.title')}
          subtitle={'codes' in built ? built.name : undefined}
        />
      }
    >
      {'codes' in built ? (
        <>
          {/* The code is the page's one subject: its white paper is its only frame. */}
          <View className="items-center">
            <View
              className="items-center justify-center rounded-field p-3"
              style={{ backgroundColor: QR_PAPER }}
              accessible
              accessibilityRole="image"
              // Static: a label that changes every frame re-announces on its own, and
              // the counter under the code already says where the run is.
              accessibilityLabel={t('programShare.codesLabel', { n: total })}
            >
              <QRCode
                value={built.codes[frame]}
                size={size}
                ecl="L"
                color={QR_INK}
                backgroundColor={QR_PAPER}
                quietZone={12}
              />
            </View>
            <Text className="mt-3 font-mono-medium text-sm text-ink-200">
              {t('programShare.codeOf', { i: frame + 1, n: total })}
            </Text>
          </View>
          <Text className={`mt-4 ${BODY_TEXT}`}>{t('programShare.body')}</Text>
          <Text className={`mt-2 ${HINT_TEXT}`}>{t('programShare.onlyPlan')}</Text>
        </>
      ) : (
        <Text className={BODY_TEXT}>{t(built.error)}</Text>
      )}
    </Screen>
  );
};

export default ShareProgram;
