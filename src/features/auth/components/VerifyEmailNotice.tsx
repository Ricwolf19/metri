import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { BODY_TEXT, CARD_TITLE, HINT_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { captureError } from '@/lib/telemetry';

import { AuthRejectedError, authErrorProblem, isExpectedRefusal } from '../auth-errors';
import { clock, RESEND_COOLDOWN_S } from '../cooldown';
import { sendVerificationLink, VERIFY_COOLDOWN } from '../email-links';
import { useCooldown } from '../useCooldown';

type Props = {
  email: string;
  /** `signedUp`: the first link just went out. `unverified`: a sign-in found the address unconfirmed. */
  reason: 'signedUp' | 'unverified';
};

/**
 * "Confirm your email" on the sign-in screen, with a way to get a new link: the
 * server sends none on sign-in, and each link lasts an hour. The button waits
 * `RESEND_COOLDOWN_S` between sends (or as long as a 429 asks), and its result
 * is worded the same whether or not the address has an account.
 */
export const VerifyEmailNotice = ({ email, reason }: Props) => {
  const t = useT();
  const { left, start } = useCooldown(VERIFY_COOLDOWN);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  // Shut from the press until the answer: a double tap sent two emails.
  const busy = useRef(false);

  const resend = async () => {
    if (busy.current || left > 0) return;
    busy.current = true;
    setSending(true);
    try {
      await sendVerificationLink(email);
      start(RESEND_COOLDOWN_S);
      const text = t('auth.verifyResent', { email });
      setStatus({ ok: true, text });
      announce(text);
    } catch (e) {
      if (!isExpectedRefusal(e)) captureError(e);
      if (e instanceof AuthRejectedError && e.status === 429) {
        start(e.retryAfter ?? RESEND_COOLDOWN_S);
      }
      const problem = authErrorProblem(e, 'auth.errGeneric');
      const text = t(problem.key, problem.vars);
      setStatus({ ok: false, text });
      announce(text);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return (
    <Card className="mb-6">
      <Text accessibilityRole="header" className={CARD_TITLE}>
        {t('auth.verifyTitle')}
      </Text>
      <Text className={`mt-2 ${BODY_TEXT}`}>
        {reason === 'signedUp' ? t('auth.verifySent', { email }) : t('auth.errEmailNotVerified')}
      </Text>
      <Text className={`mt-2 ${HINT_TEXT}`}>{t('auth.verifySpam')}</Text>
      <View className="mt-4">
        <Button
          label={left > 0 ? t('auth.sendNewLinkIn', { time: clock(left) }) : t('auth.sendNewLink')}
          onPress={() => void resend()}
          loading={sending}
          disabled={left > 0}
        />
      </View>
      {status ? (
        <Text className={`mt-2 text-sm ${status.ok ? 'text-ink-200' : 'text-red-400'}`}>
          {status.text}
        </Text>
      ) : null}
    </Card>
  );
};
