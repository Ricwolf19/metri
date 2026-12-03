import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScrollArea, Sheet } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { whenNoSheet } from '@/features/plan/sheet-job';
import { SYNC_STATE_KEY } from '@/features/sync/sync-signal';
import { SyncPanel } from '@/features/sync/SyncPanel';
import { useSyncState } from '@/features/sync/useSyncState';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

import { ChevronRightIcon, CloudSyncIcon, FlaskIcon, StarIcon } from './icons';
import type { IconProps } from './icons';

/** The rows' glyphs: ink-300, quiet, as the menu's. */
const GLYPH = tokenHex('--ink-300');
/** The chevron only decorates: the row's words say where it goes. */
const CHEVRON = tokenHex('--ink-500');

/** "paused for maintenance" → "Paused for maintenance": a state read on a line of its own. */
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Where cloud sync stands, in words ("Paused for maintenance"): under the
 * menu's Account & sync entry and its sheet's Sync row. The line over the tab
 * bar is only the glance (`SyncLine`); this is its text equivalent.
 */
export const useSyncWords = () => {
  const t = useT();
  return upperFirst(t(SYNC_STATE_KEY[useSyncState()]));
};

type Row = {
  key: string;
  Icon: React.ComponentType<IconProps>;
  /** The lime star of "Create a free account", the one row that invites. */
  tint?: string;
  label: string;
  detail?: string;
  onPress: () => void;
};

type Props = { visible: boolean; onClose: () => void };

/**
 * The menu's Account & sync entry, as one sheet (owner's call, 2026-12-03:
 * "merge sync, plan, beta program and create free account into one option:
 * many of these aren't important enough to be separate"). Sync, saying where
 * it stands and opening its panel (`SyncPanel`) once this sheet is gone (on iOS
 * a Modal presented while another is still up may never show, `whenNoSheet`);
 * the plan, with its tier; the beta program; and, for a lifter with no account,
 * the way to make a free one.
 */
export const AccountSheet = ({ visible, onClose }: Props) => {
  const t = useT();
  const router = useRouter();
  const { brand } = useTheme();
  const { tier, isLocalOnly } = useAuth();
  const syncWords = useSyncWords();
  const [syncPanel, setSyncPanel] = useState(false);

  const go = (href: Href) => {
    onClose();
    router.push(href);
  };

  const rows: Row[] = [
    {
      key: 'sync',
      Icon: CloudSyncIcon,
      label: t('menu.sync'),
      detail: syncWords,
      onPress: () => {
        onClose();
        whenNoSheet(() => setSyncPanel(true));
      },
    },
    {
      key: 'plan',
      Icon: StarIcon,
      label: t('menu.premium'),
      detail: t(`plan.tier.${tier}`),
      onPress: () => go('/plan'),
    },
    { key: 'beta', Icon: FlaskIcon, label: t('beta.title'), onPress: () => go('/beta') },
    ...(isLocalOnly
      ? [
          {
            key: 'signUp',
            Icon: StarIcon,
            tint: brand,
            label: t('profile.createAccountCta'),
            onPress: () => go('/(auth)/sign-up'),
          },
        ]
      : []),
  ];

  return (
    <>
      <Sheet visible={visible} onClose={onClose} title={t('menu.account')}>
        <ScrollArea inSheet>
          {rows.map(({ key, Icon, tint, label, detail, onPress }) => (
            <Pressable
              key={key}
              onPress={onPress}
              accessibilityRole="button"
              className="min-h-11 flex-row items-center gap-3 rounded-field px-3 py-3.5 active:bg-ink-700"
            >
              <Icon color={tint ?? GLYPH} size={18} />
              <View className="min-w-0 flex-1">
                <Text className="text-base text-ink-50">{label}</Text>
                {detail ? <Text className="mt-0.5 text-sm text-ink-300">{detail}</Text> : null}
              </View>
              <ChevronRightIcon color={CHEVRON} size={16} />
            </Pressable>
          ))}
        </ScrollArea>
      </Sheet>
      <SyncPanel visible={syncPanel} onClose={() => setSyncPanel(false)} />
    </>
  );
};
