import { Stack } from 'expo-router';

import { useThemeColors } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

export default function AppLayout() {
  const colors = useThemeColors();
  const { t } = useI18n();
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.ink },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ title: t('common.settings') }} />
      <Stack.Screen name="student/[id]" options={{ title: t('studentDetail.student') }} />
    </Stack>
  );
}
