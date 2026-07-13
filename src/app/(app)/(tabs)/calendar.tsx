import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { AddSlotForm } from '@/features/lessons/components/add-slot-form';
import { LessonCard } from '@/features/lessons/components/lesson-card';
import { useLessons } from '@/features/lessons/hooks/use-lessons';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useMyCoaches } from '@/features/students/hooks/use-students';
import { addDays, formatDay, isSameDay, startOfWeek } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';

/**
 * Weekly calendar.
 * Coach: sees their own slots and can publish new ones.
 * Student: picks one of their coaches and sees that coach's slots.
 */
export default function CalendarScreen() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const isCoach = profile?.role === 'coach';

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);

  const { data: coaches } = useMyCoaches(Boolean(profile) && !isCoach);
  const coachId = isCoach ? profile?.id : (selectedCoachId ?? coaches?.[0]?.coachId);

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const { data: lessons, isLoading } = useLessons(coachId, weekStart, weekEnd);

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  return (
    <Screen
      onRefresh={() => void queryClient.refetchQueries({ queryKey: ['lessons'] })}
      refreshing={queryClient.isFetching({ queryKey: ['lessons'] }) > 0}
    >
      <View className="pt-4">
        <Text className="mb-4 text-3xl font-bold text-ink">{t('tabs.calendar')}</Text>

        {!isCoach && coaches && coaches.length > 1 && (
          <View className="mb-4 flex-row flex-wrap gap-2">
            {coaches.map((coach) => (
              <Pressable
                key={coach.coachId}
                onPress={() => setSelectedCoachId(coach.coachId)}
                className={`rounded-button px-4 py-2 ${
                  coach.coachId === coachId ? 'bg-primary' : 'bg-surface'
                }`}
              >
                <Text
                  className={
                    coach.coachId === coachId ? 'font-semibold text-white' : 'text-ink-secondary'
                  }
                >
                  {coach.coachName}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View className="mb-4 flex-row items-center justify-between">
          <Pressable onPress={() => setWeekStart(addDays(weekStart, -7))} className="p-2">
            <Text className="text-lg font-semibold text-primary">{t('calendar.prev')}</Text>
          </Pressable>
          <Text className="text-base font-semibold text-ink">
            {formatDay(weekStart)} – {formatDay(addDays(weekStart, 6))}
          </Text>
          <Pressable onPress={() => setWeekStart(addDays(weekStart, 7))} className="p-2">
            <Text className="text-lg font-semibold text-primary">{t('calendar.next')}</Text>
          </Pressable>
        </View>

        {isCoach && (
          <View className="mb-4">
            {showAddSlot ? (
              <AddSlotForm coachId={profile.id} onDone={() => setShowAddSlot(false)} />
            ) : (
              <Button title={t('calendar.addOpenSlot')} onPress={() => setShowAddSlot(true)} />
            )}
          </View>
        )}

        {!isCoach && !coachId && (
          <Card>
            <Text className="text-base leading-6 text-ink-secondary">
              {t('calendar.notOnRoster')}
            </Text>
          </Card>
        )}

        {days.map((day) => {
          const dayLessons = (lessons ?? []).filter((lesson) =>
            isSameDay(new Date(lesson.startsAt), day),
          );
          if (dayLessons.length === 0) return null;
          return (
            <View key={day.toISOString()} className="mb-4">
              <Text className="mb-2 text-sm font-semibold uppercase text-ink-secondary">
                {formatDay(day)}
              </Text>
              {dayLessons.map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} isCoach={isCoach ?? false} />
              ))}
            </View>
          );
        })}

        {!isLoading && coachId && (lessons ?? []).length === 0 && (
          <Card>
            <Text className="text-base leading-6 text-ink-secondary">
              {isCoach ? t('calendar.noLessonsWeekCoach') : t('calendar.noLessonsWeek')}
            </Text>
          </Card>
        )}
      </View>
    </Screen>
  );
}
