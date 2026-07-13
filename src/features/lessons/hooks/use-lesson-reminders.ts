import * as Notifications from 'expo-notifications';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';

import { useLessons } from '@/features/lessons/hooks/use-lessons';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useMyCoaches } from '@/features/students/hooks/use-students';
import { addDays, formatDateTime } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';

const REMINDER_MINUTES_BEFORE = 60;
const REMINDER_ID_PREFIX = 'lesson-reminder-';

/**
 * Schedules a local notification 1 hour before each upcoming confirmed
 * lesson. Re-schedules every time the lesson list changes (new bookings,
 * cancellations, reschedules). Cancelled notifications are cleaned up
 * automatically.
 *
 * Works for both coaches and students. No-op on web, where
 * expo-notifications does not support scheduled local notifications.
 */
export function useLessonReminders() {
  const { t } = useI18n();
  const { data: profile } = useProfile();
  const isCoach = profile?.role === 'coach';
  const { data: coaches } = useMyCoaches(Boolean(profile) && !isCoach);
  const coachId = isCoach ? profile?.id : coaches?.[0]?.coachId;

  const { from, to } = useMemo(() => {
    const now = new Date();
    return { from: now, to: addDays(now, 7) };
  }, []);
  const { data: lessons } = useLessons(coachId, from, to);

  const confirmed = (lessons ?? []).filter((l) => l.status === 'confirmed');
  const confirmedKey = confirmed.map((l) => l.id + l.startsAt).join(',');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;

    (async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (cancelled) return;

      const reminderTime = (startsAtStr: string) => {
        const startsAt = new Date(startsAtStr);
        const trigger = new Date(startsAt.getTime() - REMINDER_MINUTES_BEFORE * 60_000);
        if (trigger.getTime() <= Date.now()) return null;
        return trigger;
      };

      for (const lesson of confirmed) {
        const trigger = reminderTime(lesson.startsAt);
        if (!trigger) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: t('reminders.title'),
            body: t('reminders.body', {
              time: formatDateTime(lesson.startsAt),
            }),
            data: { lessonId: lesson.id, type: 'lesson_reminder' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: trigger,
          },
          identifier: `${REMINDER_ID_PREFIX}${lesson.id}`,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmedKey, t]);
}
