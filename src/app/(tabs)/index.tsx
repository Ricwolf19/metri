import { useRouter } from 'expo-router';

import { ChevronRightIcon } from '@/components/icons';
import { TabScreen } from '@/components/TabScreen';
import { FadeInUp, SectionLabel } from '@/components/ui';
import { useLiveQuery } from '@/db/useLiveQuery';
import { AnnouncementModal } from '@/features/announcements/AnnouncementModal';
import { useAuth } from '@/features/auth/auth-context';
import { activeGoalQuery } from '@/features/body/body-goals.repo';
import { usesDiary } from '@/features/home/carousel-cards';
import { CalendarSection } from '@/features/home/components/CalendarSection';
import { FoodTodayCard } from '@/features/home/components/FoodTodayCard';
import { HomeCarousel } from '@/features/home/components/HomeCarousel';
import { NextTrainingSection } from '@/features/home/components/NextTrainingSection';
import { PhotosSection } from '@/features/home/components/PhotosSection';
import { SectionAction } from '@/features/home/components/SectionAction';
import { useHomeClock } from '@/features/home/useHomeClock';
import { lastEntryDateQuery } from '@/features/nutrition/food-log.repo';
import { useDiary } from '@/features/nutrition/useDiary';
import { PremiumIntroModal } from '@/features/premium/PremiumIntroModal';
import { HomeUpdate } from '@/features/release/components/HomeUpdate';
import { useT } from '@/i18n';
import { dayNumber } from '@/lib/date';

/**
 * Home = today, in the order a day uses it (owner's call, 2026-12-01: the page
 * people stay on): the food diary's quick log, the training up next, the
 * calendar, the progress photos, and a carousel of what is worth a look. An
 * update waiting to install sits above all of it, offered once as a popup when
 * the app opens (never during a workout); announcements and the Premium intro
 * open over it once. Every section is a way into its tab, never
 * a copy of it, and an in-progress session still auto-opens via the tabs
 * layout's focus mode.
 */
const Home = () => {
  const { user } = useAuth();
  const router = useRouter();
  const t = useT();
  const userId = user?.id ?? '';
  const { today, hour } = useHomeClock();
  const diary = useDiary(userId, today);
  // Deps: the user resolves after mount; pinned to '' the target never arrived.
  const { data: goals } = useLiveQuery(activeGoalQuery(userId), [userId]);
  const goal = goals[0] ?? null;
  // Deps: the user resolves after mount (`useLiveQuery`'s rule).
  const { data: lastEntry } = useLiveQuery(lastEntryDateQuery(userId), [userId]);

  if (!user) return null;

  return (
    <TabScreen title={t('tab.home')}>
      <PremiumIntroModal />
      <AnnouncementModal />

      <HomeUpdate userId={user.id} />

      <FadeInUp>
        <SectionLabel
          label={t('home.food')}
          className="mt-0"
          right={
            <SectionAction
              label={t('home.openDiary')}
              Icon={ChevronRightIcon}
              onPress={() => router.navigate('/nutrition')}
            />
          }
        />
        <FoodTodayCard
          meals={diary.meals}
          targetKcal={goal?.targetKcal ?? null}
          onAdd={(meal) => router.push({ pathname: '/food/add', params: { meal, date: today } })}
          onSetTarget={() => router.push('/body/goal')}
        />
      </FadeInUp>

      <FadeInUp delay={30}>
        <NextTrainingSection userId={user.id} today={today} />
      </FadeInUp>

      <FadeInUp delay={60}>
        <CalendarSection today={today} />
      </FadeInUp>

      {/* An entry only, never a thumbnail: the photos sit behind the privacy lock. */}
      <FadeInUp delay={75}>
        <SectionLabel label={t('home.photos')} />
        <PhotosSection />
      </FadeInUp>

      <FadeInUp delay={90}>
        <SectionLabel label={t('home.forYou')} />
        <HomeCarousel
          phase={goal?.phase ?? null}
          loggedToday={diary.entries.length > 0}
          usesDiary={usesDiary({
            hasPhase: goal != null,
            lastEntryDate: lastEntry[0]?.date ?? null,
            today,
          })}
          hour={hour}
          day={dayNumber(today)}
        />
      </FadeInUp>
    </TabScreen>
  );
};

export default Home;
