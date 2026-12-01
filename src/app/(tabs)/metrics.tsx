import { View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Deferred, FadeInUp } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { MetricsDataProvider } from '@/features/metrics/MetricsData';
import { METRICS_SECTIONS } from '@/features/metrics/sections';
import { useT } from '@/i18n';

/**
 * Metrics — everything about *over time*, in one fixed order.
 *
 * The screen owns no content: it renders the sections from the registry.
 * Home stays about *today*.
 */
const Metrics = () => {
  const t = useT();
  const { user } = useAuth();

  if (!user) return null;

  return (
    <TabScreen title={t('tab.metrics')}>
      <MetricsDataProvider>
        {METRICS_SECTIONS.map(({ id, Component }, i) => {
          const block = (
            <FadeInUp delay={Math.min(i * 50, 150)}>
              <View className={i > 0 ? 'mt-7' : ''}>
                <Component />
              </View>
            </FadeInUp>
          );
          // The first two sections paint with the tab; the rest (charts, the
          // body map, the markdown-heavy lists) mount once the transition is over.
          return i < 2 ? (
            <View key={id}>{block}</View>
          ) : (
            <Deferred key={id} order={i - 2}>
              {block}
            </Deferred>
          );
        })}
      </MetricsDataProvider>
    </TabScreen>
  );
};

export default Metrics;
