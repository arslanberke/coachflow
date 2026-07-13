import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useUpdateWorkingHours } from '@/features/profile/hooks/use-profile';
import { useI18n } from '@/lib/i18n';
import type { Profile } from '@/types';

function Stepper({
  value,
  onChange,
  min,
  max,
}: {
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
}) {
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        onPress={() => value > min && onChange(value - 1)}
        className="h-9 w-9 items-center justify-center rounded-button bg-primary-light active:opacity-70"
      >
        <Text className="text-lg font-bold text-primary">−</Text>
      </Pressable>
      <Text className="w-14 text-center text-base font-semibold text-ink">
        {String(value).padStart(2, '0')}:00
      </Text>
      <Pressable
        onPress={() => value < max && onChange(value + 1)}
        className="h-9 w-9 items-center justify-center rounded-button bg-primary-light active:opacity-70"
      >
        <Text className="text-lg font-bold text-primary">+</Text>
      </Pressable>
    </View>
  );
}

/** Coach picks the working-hour range shown on the calendar day view. */
export function WorkingHoursCard({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const update = useUpdateWorkingHours();

  const save = (workStartHour: number, workEndHour: number) =>
    update.mutate({ userId: profile.id, workStartHour, workEndHour });

  return (
    <Card className="mt-4">
      <Text className="mb-1 text-lg font-semibold text-ink">{t('workingHours.title')}</Text>
      <Text className="mb-3 text-sm leading-5 text-ink-secondary">{t('workingHours.hint')}</Text>
      <View className="flex-row items-center justify-between py-1">
        <Text className="text-base text-ink-secondary">{t('workingHours.start')}</Text>
        <Stepper
          value={profile.workStartHour}
          min={0}
          max={profile.workEndHour - 1}
          onChange={(v) => save(v, profile.workEndHour)}
        />
      </View>
      <View className="flex-row items-center justify-between py-1">
        <Text className="text-base text-ink-secondary">{t('workingHours.end')}</Text>
        <Stepper
          value={profile.workEndHour}
          min={profile.workStartHour + 1}
          max={24}
          onChange={(v) => save(profile.workStartHour, v)}
        />
      </View>
    </Card>
  );
}
