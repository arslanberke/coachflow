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

/** Total completed lesson time, rounded to whole hours. */
function totalHours(lessons: Lesson[]): number {
  const ms = lessons.reduce(
    (sum, l) => sum + (new Date(l.endsAt).getTime() - new Date(l.startsAt).getTime()),
    0,
  );
  return Math.round(ms / 3_600_000);
}

/**
 * Distribution of focus topics across completed lessons, from the
 * coach's comma-separated focus tags. Percentages are lesson counts —
 * nothing subjective, just "how often did we work on X".
 */
function focusDistribution(lessons: Lesson[]): { topic: string; count: number; pct: number }[] {
  const counts = new Map<string, { topic: string; count: number }>();
  let total = 0;
  for (const lesson of lessons) {
    if (!lesson.focus) continue;
    const topics = new Set(
      lesson.focus
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.toLocaleLowerCase()),
    );
    for (const key of topics) {
      const entry = counts.get(key) ?? { topic: key, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
      total += 1;
    }
  }
  if (total === 0) return [];
  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .map(({ topic, count }) => ({ topic, count, pct: Math.round((count / total) * 100) }));
}

/** Horizontal bars showing how lesson time is split across topics. */
export function FocusBreakdown({ lessons }: { lessons: Lesson[] }) {
  const { t } = useI18n();
  const rows = focusDistribution(lessons);
  if (rows.length === 0) return null;

  return (
    <Card className="mt-2">
      <Text className="mb-1 text-base font-semibold text-ink">{t('focus.title')}</Text>
      <Text className="mb-3 text-xs text-ink-secondary">{t('focus.hint')}</Text>
      {rows.map((row) => (
        <View key={row.topic} className="mb-2">
          <View className="mb-1 flex-row justify-between">
            <Text className="text-sm font-medium capitalize text-ink">{row.topic}</Text>
            <Text className="text-sm text-ink-secondary">
              {row.pct}% · {row.count === 1 ? t('focus.lessonOne') : t('focus.lessonMany', { count: row.count })}
            </Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-primary-light">
            <View className="h-2 rounded-full bg-primary" style={{ width: `${row.pct}%` }} />
          </View>
        </View>
      ))}
    </Card>
  );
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
  const hours = totalHours(completed);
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
        <StatTile
          icon="time-outline"
          value={String(hours)}
          label={t('studentProgress.totalHours')}
        />
        {hasPackages && (
          <StatTile
            icon="ticket-outline"
            value={String(remaining)}
            label={t('studentProgress.lessonsLeft')}
          />
        )}
      </View>
      <FocusBreakdown lessons={completed} />
      {streak >= 3 && (
        <Text className="mt-2 text-sm font-semibold text-primary">
          {t('studentProgress.streakPraise', { count: streak })}
        </Text>
      )}
    </View>
  );
}
