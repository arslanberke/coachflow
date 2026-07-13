import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';
import { EditProfileForm } from '@/features/profile/components/edit-profile-form';
import { WorkingHoursCard } from '@/features/profile/components/working-hours-card';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useI18n } from '@/lib/i18n';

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
