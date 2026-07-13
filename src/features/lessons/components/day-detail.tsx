import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { LessonCard } from '@/features/lessons/components/lesson-card';
import { useCreateSlot } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';
import { formatDay, isSameDay } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

interface DayDetailProps {
  day: Date;
  lessons: Lesson[];
  isCoach: boolean;
  coachId: string | undefined;
  workStartHour: number;
  workEndHour: number;
}

/**
 * Hour-by-hour boxes for one day (coach view). Each hour within working
 * hours is either a lesson, an open slot, or closed — closed hours open
 * with a single tap. Students see the day's slots as regular lesson cards.
 */
export function DayDetail({
  day,
  lessons,
  isCoach,
  coachId,
  workStartHour,
  workEndHour,
}: DayDetailProps) {
  const { t } = useI18n();
  const createSlot = useCreateSlot();
  const [now] = useState(() => Date.now());

  const dayLessons = lessons.filter(
    (l) => l.status !== 'cancelled' && isSameDay(new Date(l.startsAt), day),
  );

  if (!isCoach) {
    return (
      <View className="mt-4">
        <Text className="mb-2 text-sm font-semibold uppercase text-ink-secondary">
          {formatDay(day)}
        </Text>
        {dayLessons.length === 0 ? (
          <Card>
            <Text className="text-base leading-6 text-ink-secondary">{t('day.noSlots')}</Text>
          </Card>
        ) : (
          dayLessons.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} isCoach={false} />)
        )}
      </View>
    );
  }

  const hours = Array.from({ length: workEndHour - workStartHour }, (_, i) => workStartHour + i);
  const lessonAt = (hour: number) =>
    dayLessons.find((l) => {
      const start = new Date(l.startsAt);
      const end = new Date(l.endsAt);
      const slotStart = new Date(day);
      slotStart.setHours(hour, 0, 0, 0);
      return start < new Date(slotStart.getTime() + 60 * 60_000) && end > slotStart;
    });

  const openHour = (hour: number) => {
    if (!coachId) return;
    const startsAt = new Date(day);
    startsAt.setHours(hour, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + 60 * 60_000);
    createSlot.mutate(
      { coachId, startsAt, endsAt },
      { onError: (error) => showAlert(t('slot.couldNotCreate'), error.message) },
    );
  };

  const hourLabel = (hour: number) =>
    `${String(hour).padStart(2, '0')}:00 – ${String(hour + 1).padStart(2, '0')}:00`;

  const statusStyle: Record<string, { box: string; label: string }> = {
    available: { box: 'bg-success-light', label: 'text-success' },
    requested: { box: 'bg-warning-light', label: 'text-warning' },
    confirmed: { box: 'bg-primary-light', label: 'text-primary' },
    completed: { box: 'bg-background', label: 'text-ink-secondary' },
  };

  const isPast = (hour: number) => {
    const end = new Date(day);
    end.setHours(hour + 1, 0, 0, 0);
    return end.getTime() <= now;
  };

  return (
    <View className="mt-4">
      <Text className="mb-2 text-sm font-semibold uppercase text-ink-secondary">
        {formatDay(day)}
      </Text>
      <Card>
        {hours.map((hour, index) => {
          const lesson = lessonAt(hour);
          const style = lesson ? statusStyle[lesson.status] : null;
          const past = isPast(hour);
          return (
            <View
              key={hour}
              className={`flex-row items-center justify-between rounded-button px-3 py-3 ${
                index > 0 ? 'mt-2' : ''
              } ${style ? style.box : 'bg-background'} ${past && !lesson ? 'opacity-50' : ''}`}
            >
              <Text className="text-sm font-semibold text-ink">{hourLabel(hour)}</Text>
              {lesson ? (
                <Text className={`text-sm font-semibold ${style?.label}`}>
                  {lesson.status === 'available'
                    ? t('day.open')
                    : `${lesson.studentName ?? ''} · ${t(`status.${lesson.status}`)}`}
                </Text>
              ) : past ? (
                <Text className="text-sm text-ink-tertiary">{t('day.closed')}</Text>
              ) : (
                <Pressable
                  onPress={() => openHour(hour)}
                  disabled={createSlot.isPending}
                  className="rounded-button bg-primary px-4 py-1.5 shadow-sm active:opacity-80"
                >
                  <Text className="text-sm font-semibold text-white">{t('day.openSlot')}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </Card>
    </View>
  );
}
