import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { MonthView } from '@/features/lessons/components/month-view';
import { useLessons } from '@/features/lessons/hooks/use-lessons';
import { addMonths, startOfMonth } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';

/** Dashboard mini calendar: this month at a glance; tapping a day opens the calendar tab. */
export function MiniMonthCard({ coachId }: { coachId: string | undefined }) {
  const { t } = useI18n();
  const router = useRouter();

  const monthStart = useMemo(() => startOfMonth(new Date()), []);
  const monthEnd = useMemo(() => addMonths(monthStart, 1), [monthStart]);
  const { data: lessons } = useLessons(coachId, monthStart, monthEnd);

  if (!coachId) return null;

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">
        {t('dashboard.thisMonthCalendar')}
      </Text>
      <MonthView
        monthStart={monthStart}
        lessons={lessons ?? []}
        selectedDay={null}
        onSelectDay={() => router.push('/calendar')}
      />
    </View>
  );
}
