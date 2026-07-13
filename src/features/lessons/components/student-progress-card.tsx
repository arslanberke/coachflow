import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useThemeColors } from '@/constants/theme';
import { useMyHistory } from '@/features/lessons/hooks/use-lessons';
import { useMyPackages } from '@/features/packages/hooks/use-packages';
import { addDays, startOfWeek } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

/**
 * Consecutive weeks (ending this or last week) with at least one
 * completed lesson.
 */
function weeklyStreak(lessons: Lesson[]): number {
  const weeks = new Set(
    lessons.map((l) => startOfWeek(new Date(l.startsAt)).toDateString()),
  );
  let cursor = startOfWeek(new Date());
  if (!weeks.has(cursor.toDateString())) cursor = addDays(cursor, -7);
  let streak = 0;
  while (weeks.has(cursor.toDateString())) {
    streak += 1;
    cursor = addDays(cursor, -7);
  }
  return streak;
}

function StatTile({
  icon,
  value,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
}) {
  const colors = useThemeColors();
  return (
    <Card className="flex-1 items-center">
      <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-primary-light">
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text className="text-2xl font-bold text-ink">{value}</Text>
      <Text className="text-center text-xs text-ink-secondary">{label}</Text>
    </Card>
  );
}

/** Student dashboard stats: completed lessons, weekly streak, credits left. */
export function StudentProgressCard() {
  const { t } = useI18n();
  const { data: history } = useMyHistory();
  const { data: packages } = useMyPackages();

  const completed = history ?? [];
  const streak = weeklyStreak(completed);
  const remaining = (packages ?? []).reduce(
    (sum, p) => sum + (p.totalLessons - p.usedLessons),
    0,
  );
  const hasPackages = (packages ?? []).length > 0;

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">
        {t('studentProgress.title')}
      </Text>
      <View className="flex-row gap-2">
        <StatTile
          icon="checkmark-done-outline"
          value={String(completed.length)}
          label={t('studentProgress.lessonsDone')}
        />
        <StatTile
          icon="flame-outline"
          value={String(streak)}
          label={t('studentProgress.weekStreak')}
        />
        {hasPackages && (
          <StatTile
            icon="ticket-outline"
            value={String(remaining)}
            label={t('studentProgress.lessonsLeft')}
          />
        )}
      </View>
      {streak >= 3 && (
        <Text className="mt-2 text-sm font-semibold text-primary">
          {t('studentProgress.streakPraise', { count: streak })}
        </Text>
      )}
    </View>
  );
}
