import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { NotificationPreferencesSection } from '@/features/notifications/components/notification-preferences-section';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { showAlert } from '@/lib/alert';
import { useI18n, useLanguageStore, type Language } from '@/lib/i18n';
import { signOut } from '@/services/auth';

const languages: { value: Language; label: string }[] = [
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
];

/** Switch the app language; the choice is saved on the device. */
function LanguageSection() {
  const { t, language } = useI18n();
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  return (
    <Card className="mb-6">
      <Text className="mb-3 text-lg font-semibold text-ink">{t('settings.language')}</Text>
      <View className="flex-row gap-3">
        {languages.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => setLanguage(option.value)}
            className={`h-12 flex-1 items-center justify-center rounded-button ${
              language === option.value ? 'bg-primary' : 'bg-background'
            }`}
          >
            <Text
              className={`font-semibold ${
                language === option.value ? 'text-white' : 'text-ink-secondary'
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

export default function SettingsScreen() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { t } = useI18n();
  const { data: profile } = useProfile();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      // The auth listener clears the session and the root layout
      // automatically navigates back to the login screen.
      await signOut();
    } catch (error) {
      showAlert(
        t('settings.signOutFailed'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
      setIsSigningOut(false);
    }
  };

  return (
    <Screen>
      <View className="pt-4">
        <LanguageSection />

        {profile?.role === 'student' && <NotificationPreferencesSection userId={profile.id} />}

        <Button
          title={t('settings.logOut')}
          onPress={handleSignOut}
          variant="danger"
          loading={isSigningOut}
        />
      </View>
    </Screen>
  );
}
