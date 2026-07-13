import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { EmptyCard, ErrorCard, LoadingCard } from '@/components/ui/states';
import { MiniMonthCard } from '@/features/lessons/components/mini-month-card';
import { MyRequestCard } from '@/features/lessons/components/my-request-card';
import { PendingRequestCard } from '@/features/lessons/components/pending-request-card';
import { StudentProgressCard } from '@/features/lessons/components/student-progress-card';
import { WeekSummaryCard } from '@/features/lessons/components/week-summary-card';
import {
    useLessons,
    useMyPendingRequests,
    usePendingRequests,
} from '@/features/lessons/hooks/use-lessons';
import {
    useMarkNotificationRead,
    useNotifications,
} from '@/features/notifications/hooks/use-notifications';
import { notificationText } from '@/features/notifications/lib/notification-text';
import { CoachStatsCard } from '@/features/packages/components/coach-stats-card';
import { EarningsHistoryCard } from '@/features/packages/components/earnings-history-card';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useMyCoaches } from '@/features/students/hooks/use-students';
import { addDays, formatDateTime } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { AppNotification } from '@/types';

type NotificationGroup = 'today' | 'thisWeek' | 'older';

/** Buckets notifications by age; empty groups are omitted. */
function groupNotifications(
  notifications: AppNotification[],
): [NotificationGroup, AppNotification[]][] {
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const weekStart = addDays(dayStart, -6);
  const groups: Record<NotificationGroup, AppNotification[]> = {
    today: [],
    thisWeek: [],
    older: [],
  };
  for (const n of notifications) {
    const created = new Date(n.createdAt);
    if (created >= dayStart) groups.today.push(n);
    else if (created >= weekStart) groups.thisWeek.push(n);
    else groups.older.push(n);
  }
  return (Object.entries(groups) as [NotificationGroup, AppNotification[]][]).filter(
    ([, items]) => items.length > 0,
  );
}

/**
 * Dashboard.
 * Coach: pending booking requests + the next 7 days of confirmed lessons.
 * Student: upcoming confirmed lessons + notification feed (slot openings etc).
 */
export default function DashboardScreen() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: profile, isLoading: profileLoading, error: profileError } = useProfile();
  const isCoach = profile?.role === 'coach';

  // Memoized so the query key stays stable across re-renders (a fresh
  // Date each render would re-create the query and it would never settle).
  const window = useMemo(() => {
    const now = new Date();
    return { from: now, to: addDays(now, 7) };
  }, []);
  const { data: requests } = usePendingRequests(profile?.id, isCoach);
  const { data: myRequests } = useMyPendingRequests(Boolean(profile) && !isCoach);
  const { data: coaches } = useMyCoaches(Boolean(profile) && !isCoach);
  const lessonsCoachId = isCoach ? profile?.id : coaches?.[0]?.coachId;
  const { data: lessons, isLoading: lessonsLoading, error: lessonsError } = useLessons(lessonsCoachId, window.from, window.to);
  const { data: notifications } = useNotifications();
  const markRead = useMarkNotificationRead();

  const upcoming = (lessons ?? []).filter((l) => l.status === 'confirmed');
  const unread = (notifications ?? []).filter((n) => !n.readAt);

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.refetchQueries({ queryKey: ['profile'] }),
      queryClient.refetchQueries({ queryKey: ['lessons'] }),
      queryClient.refetchQueries({ queryKey: ['pending-requests'] }),
      queryClient.refetchQueries({ queryKey: ['notifications'] }),
    ]);
  }, [queryClient]);

  return (
    <Screen onRefresh={handleRefresh} refreshing={queryClient.isFetching() > 0}>
      <View className="pt-4">
        <View className="mb-6 flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-ink">{t('tabs.dashboard')}</Text>
          <Link href="/settings" className="text-base font-semibold text-primary">
            {t('common.settings')}
          </Link>
        </View>

        {profileLoading && <LoadingCard />}

        {profileError && !profile && (
          <ErrorCard
            message={profileError.message}
            onRetry={() => void queryClient.refetchQueries({ queryKey: ['profile'] })}
          />
        )}

        <Card className="mb-4">
          <View className="flex-row items-center gap-3">
            <Avatar name={profile?.fullName ?? '?'} imageUrl={profile?.avatarUrl} />
            <View>
              <Text className="mb-0.5 text-sm text-ink-secondary">
                {t('dashboard.welcomeBack')}
              </Text>
              <Text className="text-lg font-semibold text-ink">
                {profile?.fullName || '...'} (
                {isCoach ? t('auth.roleCoach') : t('auth.roleStudent')})
              </Text>
            </View>
          </View>
        </Card>

        {isCoach && profile && <CoachStatsCard coachId={profile.id} />}

        {isCoach && profile && <EarningsHistoryCard />}

        {isCoach && profile && <WeekSummaryCard coachId={profile.id} />}

        {!isCoach && profile && <StudentProgressCard />}

        {profile && <MiniMonthCard coachId={lessonsCoachId} />}

        {isCoach && (requests ?? []).length > 0 && (
          <View className="mb-4">
            <Text className="mb-2 text-lg font-semibold text-ink">
              {t('dashboard.pendingRequests')}
            </Text>
            {(requests ?? []).map((lesson) => (
              <PendingRequestCard key={lesson.id} lesson={lesson} />
            ))}
          </View>
        )}

        {!isCoach && (myRequests ?? []).length > 0 && (
          <View className="mb-4">
            <Text className="mb-2 text-lg font-semibold text-ink">
              {t('dashboard.myPendingRequests')}
            </Text>
            {(myRequests ?? []).map((lesson) => (
              <MyRequestCard key={lesson.id} lesson={lesson} />
            ))}
          </View>
        )}

        {unread.length > 0 && (
          <View className="mb-4">
            <Text className="mb-2 text-lg font-semibold text-ink">
              {t('dashboard.notifications')}
            </Text>
            {groupNotifications(unread).map(([group, items]) => (
              <View key={group} className="mb-2">
                <Text className="mb-1 text-xs font-semibold uppercase text-ink-tertiary">
                  {t(`dashboard.group.${group}`)}
                </Text>
                {items.map((notification) => {
                  const text = notificationText(notification, t);
                  return (
                  <Pressable
                    key={notification.id}
                    onPress={() => markRead.mutate(notification.id)}
                  >
                    <Card className="mb-2">
                      <Text className="text-base font-semibold text-ink">{text.title}</Text>
                      <Text className="text-sm leading-5 text-ink-secondary">
                        {text.body}
                      </Text>
                      <Text className="mt-1 text-xs text-ink-tertiary">
                        {t('dashboard.tapToMarkRead')}
                      </Text>
                    </Card>
                  </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        )}

        <Text className="mb-2 text-lg font-semibold text-ink">{t('dashboard.next7Days')}</Text>
        {lessonsLoading && <LoadingCard />}
        {lessonsError && !lessons && (
          <ErrorCard
            message={lessonsError.message}
            onRetry={() => void queryClient.refetchQueries({ queryKey: ['lessons'] })}
          />
        )}
        {upcoming.map((lesson) => (
          <Card key={lesson.id} className="mb-2">
            <Text className="text-base font-semibold text-ink">
              {formatDateTime(lesson.startsAt)}
            </Text>
            {isCoach && lesson.studentName && (
              <Text className="text-sm text-ink-secondary">{lesson.studentName}</Text>
            )}
            {lesson.location && (
              <Text className="text-sm text-ink-secondary">{lesson.location}</Text>
            )}
          </Card>
        ))}
        {upcoming.length === 0 && (
          <EmptyCard iconName="calendar-outline" message={t('dashboard.noUpcoming')} />
        )}
      </View>
    </Screen>
  );
}
