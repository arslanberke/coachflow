import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import {
  useAddNotificationPreference,
  useNotificationPreferences,
  useRemoveNotificationPreference,
} from '@/features/notifications/hooks/use-notification-preferences';
import { showAlert } from '@/lib/alert';
import { useI18n, type Translate } from '@/lib/i18n';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

function makePreferenceSchema(t: Translate) {
  return z
    .object({
      startTime: z.string().regex(timeRegex, t('settings.timeFormat')),
      endTime: z.string().regex(timeRegex, t('settings.timeFormat')),
    })
    .refine((v) => v.endTime > v.startTime, {
      message: t('settings.endAfterStart'),
      path: ['endTime'],
    });
}

type PreferenceFormValues = z.infer<ReturnType<typeof makePreferenceSchema>>;

/**
 * "Only alert me about slots I could actually attend."
 * The student picks days + a time range; no entries means alert about everything.
 */
export function NotificationPreferencesSection({ userId }: { userId: string }) {
  const { t, dayNames } = useI18n();
  const { data: preferences } = useNotificationPreferences();
  const addPreference = useAddNotificationPreference();
  const removePreference = useRemoveNotificationPreference();

  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const preferenceSchema = useMemo(() => makePreferenceSchema(t), [t]);
  const { control, handleSubmit, reset } = useForm<PreferenceFormValues>({
    resolver: zodResolver(preferenceSchema),
    defaultValues: { startTime: '', endTime: '' },
  });

  const toggleDay = (day: number) => {
    setSelectedDays((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );
  };

  const onSubmit = async (values: PreferenceFormValues) => {
    if (selectedDays.length === 0) {
      showAlert(t('settings.pickDay'), t('settings.pickDayBody'));
      return;
    }
    try {
      for (const day of selectedDays) {
        await addPreference.mutateAsync({
          userId,
          dayOfWeek: day,
          startTime: values.startTime,
          endTime: values.endTime,
        });
      }
      setSelectedDays([]);
      reset();
    } catch (error) {
      showAlert(
        t('common.couldNotSave'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
    }
  };

  return (
    <Card className="mb-6">
      <Text className="mb-1 text-lg font-semibold text-ink">{t('settings.slotAlerts')}</Text>
      <Text className="mb-4 text-sm leading-5 text-ink-secondary">{t('settings.slotAlertsBody')}</Text>

      {(preferences ?? []).map((pref) => (
        <View key={pref.id} className="mb-2 flex-row items-center justify-between">
          <Text className="text-base text-ink">
            {dayNames[pref.dayOfWeek]} {pref.startTime}–{pref.endTime}
          </Text>
          <Pressable onPress={() => removePreference.mutate(pref.id)} className="p-2">
            <Text className="font-semibold text-danger">{t('common.remove')}</Text>
          </Pressable>
        </View>
      ))}

      <View className="mb-3 mt-2 flex-row flex-wrap gap-2">
        {dayNames.map((name, day) => (
          <Pressable
            key={name}
            onPress={() => toggleDay(day)}
            className={`rounded-button px-3 py-2 ${
              selectedDays.includes(day) ? 'bg-primary' : 'bg-background'
            }`}
          >
            <Text
              className={
                selectedDays.includes(day) ? 'font-semibold text-white' : 'text-ink-secondary'
              }
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Controller
            control={control}
            name="startTime"
            render={({ field: { onChange, value }, fieldState }) => (
              <TextField
                label={t('settings.from')}
                value={value}
                onChangeText={onChange}
                error={fieldState.error?.message}
                placeholder="17:00"
                autoCapitalize="none"
              />
            )}
          />
        </View>
        <View className="flex-1">
          <Controller
            control={control}
            name="endTime"
            render={({ field: { onChange, value }, fieldState }) => (
              <TextField
                label={t('settings.until')}
                value={value}
                onChangeText={onChange}
                error={fieldState.error?.message}
                placeholder="21:00"
                autoCapitalize="none"
              />
            )}
          />
        </View>
      </View>

      <Button
        title={t('settings.addAlertWindow')}
        variant="secondary"
        onPress={handleSubmit(onSubmit)}
        loading={addPreference.isPending}
      />
    </Card>
  );
}
