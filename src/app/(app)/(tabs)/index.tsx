import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { useAuthStore } from '@/store/auth-store';

export default function DashboardScreen() {
  const session = useAuthStore((s) => s.session);

  return (
    <Screen>
      <View className="pt-4">
        <View className="mb-6 flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-ink">Dashboard</Text>
          <Link href="/settings" className="text-base font-semibold text-primary">
            Settings
          </Link>
        </View>

        <Card className="mb-4">
          <Text className="mb-1 text-sm text-ink-secondary">Logged in as</Text>
          <Text className="text-lg font-semibold text-ink">{session?.user.email}</Text>
        </Card>

        <Card>
          <Text className="mb-1 text-lg font-semibold text-ink">Coming soon</Text>
          <Text className="text-base leading-6 text-ink-secondary">
            Your upcoming lessons, booking requests and cancellation alerts will appear here in
            the next sprint.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
