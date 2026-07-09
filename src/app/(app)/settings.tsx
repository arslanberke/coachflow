import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { signOut } from '@/services/auth';

export default function SettingsScreen() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      // The auth listener clears the session and the root layout
      // automatically navigates back to the login screen.
      await signOut();
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
      setIsSigningOut(false);
    }
  };

  return (
    <Screen>
      <View className="pt-4">
        <Card className="mb-6">
          <Text className="mb-1 text-lg font-semibold text-ink">Coming soon</Text>
          <Text className="text-base leading-6 text-ink-secondary">
            Notification preferences, dark mode and account settings will live here.
          </Text>
        </Card>

        <Button title="Log out" onPress={handleSignOut} variant="danger" loading={isSigningOut} />
      </View>
    </Screen>
  );
}
