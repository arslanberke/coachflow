import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useThemeColors } from '@/constants/theme';
import { useCompletePastLessons } from '@/features/lessons/hooks/use-lessons';
import { useRealtimeUpdates } from '@/features/notifications/hooks/use-realtime-updates';
import { useAuthStore } from '@/store/auth-store';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const colors = useThemeColors();
  useRealtimeUpdates();
  useCompletePastLessons(Boolean(useAuthStore((s) => s.session)));

  const { data: notifications } = useNotifications();
  const unreadCount = (notifications ?? []).filter((n) => !n.readAt).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkTertiary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: tabIcon('home'),
          // Unread notification count as a badge on the Dashboard tab.
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, color: '#fff' },
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{ title: 'Calendar', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="students" options={{ title: 'Students', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
