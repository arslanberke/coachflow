import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { useCompletedThisMonth } from '@/features/lessons/hooks/use-lessons';
import { EditProfileForm } from '@/features/profile/components/edit-profile-form';
import { WorkingHoursCard } from '@/features/profile/components/working-hours-card';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useStudents } from '@/features/students/hooks/use-students';
import { useI18n } from '@/lib/i18n';

/** Small at-a-glance numbers for the coach: roster size and lessons this month. */
function CoachStatsStrip({ coachId }: { coachId: string }) {
  const { t } = useI18n();
  const { data: students } = useStudents(coachId, true);
  const { data: completedThisMonth } = useCompletedThisMonth(coachId);
  const activeCount = (students ?? []).filter((s) => !s.archivedAt).length;

  return (
    <View className="mb-4 flex-row gap-2">
      <Card className="flex-1 items-center">
        <Text className="text-2xl font-bold text-primary">{activeCount}</Text>
        <Text className="text-center text-xs text-ink-secondary">
          {t('profile.activeStudents')}
        </Text>
      </Card>
      <Card className="flex-1 items-center">
        <Text className="text-2xl font-bold text-primary">{completedThisMonth ?? 0}</Text>
        <Text className="text-center text-xs text-ink-secondary">
          {t('profile.lessonsThisMonth')}
        </Text>
      </Card>
    </View>
  );
}

export default function ProfileScreen() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();

  return (
    <Screen
      onRefresh={() => void queryClient.refetchQueries({ queryKey: ['profile'] })}
      refreshing={queryClient.isFetching({ queryKey: ['profile'] }) > 0}
    >
      <View className="pt-4">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-ink">{t('tabs.profile')}</Text>
          <Link href="/settings" className="text-base font-semibold text-primary">
            {t('common.settings')}
          </Link>
        </View>

        {profile ? (
          <>
            {profile.role === 'coach' && <CoachStatsStrip coachId={profile.id} />}
            <EditProfileForm profile={profile} />
            {profile.role === 'coach' && <WorkingHoursCard profile={profile} />}
          </>
        ) : (
          <Text className="text-base text-ink-secondary">{t('common.loading')}</Text>
        )}
      </View>
    </Screen>
  );
}
