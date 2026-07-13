import { formatDateShort, formatDayTime } from '@/lib/dates';
import type { Translate } from '@/lib/i18n';
import type { AppNotification } from '@/types';

/**
 * Notification title/body are rendered on the client from `type` + `data`
 * so the text follows the viewer's language. The row still carries an
 * English `title`/`body`; we fall back to it for unknown types or for older
 * rows created before the params were stored (see migration 0015).
 */
export interface NotificationText {
  title: string;
  body: string;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function isoList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function notificationText(n: AppNotification, t: Translate): NotificationText {
  const d = n.data ?? {};
  const fallback: NotificationText = { title: n.title, body: n.body };

  switch (n.type) {
    case 'student_linked': {
      const name = str(d.student_name);
      if (!name) return fallback;
      return {
        title: t('notif.studentLinked.title'),
        body: t('notif.studentLinked.body', { name }),
      };
    }
    case 'booking_requested': {
      const name = str(d.student_name);
      const startsAt = str(d.starts_at);
      if (!name || !startsAt) return fallback;
      return {
        title: t('notif.bookingRequested.title'),
        body: t('notif.bookingRequested.body', { name, time: formatDayTime(startsAt) }),
      };
    }
    case 'booking_confirmed': {
      const startsAt = str(d.starts_at);
      if (!startsAt) return fallback;
      const coach = str(d.coach_name);
      if (coach) {
        return {
          title: t('notif.bookingBooked.title'),
          body: t('notif.bookingBooked.body', { coach, time: formatDayTime(startsAt) }),
        };
      }
      return {
        title: t('notif.bookingConfirmed.title'),
        body: t('notif.bookingConfirmed.body', { time: formatDayTime(startsAt) }),
      };
    }
    case 'booking_rejected': {
      const startsAt = str(d.starts_at);
      if (!startsAt) return fallback;
      return {
        title: t('notif.bookingRejected.title'),
        body: t('notif.bookingRejected.body', { time: formatDayTime(startsAt) }),
      };
    }
    case 'slot_opened': {
      const startsAt = str(d.starts_at);
      if (!startsAt) return fallback;
      return {
        title: t('notif.slotOpened.title'),
        body: t('notif.slotOpened.body', { time: formatDayTime(startsAt) }),
      };
    }
    case 'booking_withdrawn': {
      const name = str(d.student_name);
      const startsAt = str(d.starts_at);
      if (!name || !startsAt) return fallback;
      return {
        title: t('notif.bookingWithdrawn.title'),
        body: t('notif.bookingWithdrawn.body', { name, time: formatDayTime(startsAt) }),
      };
    }
    case 'reschedule_proposed': {
      const name = str(d.proposer_name);
      const from = str(d.from);
      const to = str(d.to);
      if (!name || !from || !to) return fallback;
      return {
        title: t('notif.rescheduleProposed.title'),
        body: t('notif.rescheduleProposed.body', {
          name,
          from: formatDayTime(from),
          to: formatDayTime(to),
        }),
      };
    }
    case 'reschedule_accepted':
    case 'reschedule_declined': {
      const name = str(d.responder_name);
      const startsAt = str(d.starts_at);
      if (!name || !startsAt) return fallback;
      const time = formatDayTime(startsAt);
      if (n.type === 'reschedule_accepted') {
        return {
          title: t('notif.rescheduleAccepted.title'),
          body: t('notif.rescheduleAccepted.body', { name, time }),
        };
      }
      return {
        title: t('notif.rescheduleDeclined.title'),
        body: t('notif.rescheduleDeclined.body', { name, time }),
      };
    }
    case 'lesson_swapped': {
      const startsAt = str(d.starts_at);
      if (!startsAt) return fallback;
      return {
        title: t('notif.lessonSwapped.title'),
        body: t('notif.lessonSwapped.body', { time: formatDayTime(startsAt) }),
      };
    }
    case 'lesson_summary': {
      const coach = str(d.coach_name);
      const startsAt = str(d.starts_at);
      const note = str(d.note);
      if (!coach || !startsAt || !note) return fallback;
      return {
        title: t('notif.lessonSummary.title'),
        body: t('notif.lessonSummary.body', {
          coach,
          date: formatDateShort(startsAt),
          note,
        }),
      };
    }
    case 'weekly_summary': {
      const count = num(d.count);
      const lessons = isoList(d.lessons);
      if (count === undefined || lessons.length === 0) return fallback;
      const times = lessons.map(formatDayTime).join(', ');
      const key = count === 1 ? 'notif.weeklySummary.bodyOne' : 'notif.weeklySummary.bodyMany';
      return {
        title: t('notif.weeklySummary.title'),
        body: t(key, { count, times }),
      };
    }
    case 'package_low':
      return {
        title: t('notif.packageLow.title'),
        body: t('notif.packageLow.body'),
      };
    case 'package_exhausted':
      return {
        title: t('notif.packageExhausted.title'),
        body: t('notif.packageExhausted.body'),
      };
    default:
      return fallback;
  }
}
