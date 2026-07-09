import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useLessons } from '@/features/lessons/hooks/use-lessons';
import { addDays, formatDay, formatTime, isSameDay, startOfWeek } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';

/**
 * Coach dashboard: this calendar week (Mon–Sun) at a glance —
 * confirmed lessons grouped per day, plus a total count.
 */
export function WeekSummaryCard({ coachId }: { coachId: string }) {
  const { t } = useI18n();
  const week = useMemo(() => {
    const from = startOfWeek(new Date());
    return { from, to: addDays(from, 7) };
  }, []);
  const { data: lessons } = useLessons(coachId, week.from, week.to);

  const confirmed = (lessons ?? []).filter((l) => l.status === 'confirmed');
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(week.from, i)),
    [week.from],
  );

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">{t('week.thisWeek')}</Text>
      <Card>
        <Text className="mb-2 text-sm text-ink-secondary">
          {confirmed.length === 1
            ? t('week.confirmedOne')
            : t('week.confirmedMany', { count: confirmed.length })}{' · '}
          {formatDay(week.from)} – {formatDay(addDays(week.from, 6))}
        </Text>
        {confirmed.length === 0 && (
          <Text className="text-base leading-6 text-ink-secondary">
            {t('week.none')}
          </Text>
        )}
        {days.map((day) => {
          const dayLessons = confirmed.filter((l) => isSameDay(new Date(l.startsAt), day));
          if (dayLessons.length === 0) return null;
          return (
            <View key={day.toISOString()} className="mb-1">
              <Text className="text-sm font-semibold text-ink">{formatDay(day)}</Text>
              {dayLessons.map((lesson) => (
                <Text key={lesson.id} className="text-sm leading-5 text-ink-secondary">
                  {formatTime(lesson.startsAt)}–{formatTime(lesson.endsAt)}
                  {lesson.studentName ? ` · ${lesson.studentName}` : ''}
                  {lesson.location ? ` · ${lesson.location}` : ''}
                </Text>
              ))}
            </View>
          );
        })}
      </Card>
    </View>
  );
}
