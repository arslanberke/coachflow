import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';
import { EditProfileForm } from '@/features/profile/components/edit-profile-form';
import { useProfile } from '@/features/profile/hooks/use-profile';

export default function ProfileScreen() {
  const { data: profile } = useProfile();

  return (
    <Screen>
      <View className="pt-4">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-ink">Profile</Text>
          <Link href="/settings" className="text-base font-semibold text-primary">
            Settings
          </Link>
        </View>

        {profile ? (
          <EditProfileForm profile={profile} />
        ) : (
          <Text className="text-base text-ink-secondary">Loading…</Text>
        )}
      </View>
    </Screen>
  );
}
