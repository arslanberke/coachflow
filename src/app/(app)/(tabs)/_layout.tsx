import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useThemeColors } from '@/constants/theme';
import { useLessonReminders } from '@/features/lessons/hooks/use-lesson-reminders';
import { useCompletePastLessons } from '@/features/lessons/hooks/use-lessons';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { usePushNotifications } from '@/features/notifications/hooks/use-push-notifications';
import { useRealtimeUpdates } from '@/features/notifications/hooks/use-realtime-updates';
import { useI18n } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth-store';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const colors = useThemeColors();
  const { t } = useI18n();
  useRealtimeUpdates();
  usePushNotifications();
  useLessonReminders();
  useCompletePastLessons(Boolean(useAuthStore((s) => s.session)));

  const { data: notifications } = useNotifications();
  const unreadCount = (notifications ?? []).filter((n) => !n.readAt).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.dashboard'),
          tabBarIcon: tabIcon('home'),
          // Unread notification count as a badge on the Dashboard tab.
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, color: '#fff' },
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{ title: t('tabs.calendar'), tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="students" options={{ title: t('tabs.students'), tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
