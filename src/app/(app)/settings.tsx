import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { NotificationPreferencesSection } from '@/features/notifications/components/notification-preferences-section';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { showAlert } from '@/lib/alert';
import { signOut } from '@/services/auth';

export default function SettingsScreen() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { data: profile } = useProfile();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      // The auth listener clears the session and the root layout
      // automatically navigates back to the login screen.
      await signOut();
    } catch (error) {
      showAlert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
      setIsSigningOut(false);
    }
  };

  return (
    <Screen>
      <View className="pt-4">
        {profile?.role === 'student' && <NotificationPreferencesSection userId={profile.id} />}

        <Button title="Log out" onPress={handleSignOut} variant="danger" loading={isSigningOut} />
      </View>
    </Screen>
  );
}
