import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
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

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const preferenceSchema = z
  .object({
    startTime: z.string().regex(timeRegex, 'Use the format HH:MM, e.g. 17:00'),
    endTime: z.string().regex(timeRegex, 'Use the format HH:MM, e.g. 21:00'),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

type PreferenceFormValues = z.infer<typeof preferenceSchema>;

/**
 * "Only alert me about slots I could actually attend."
 * The student picks days + a time range; no entries means alert about everything.
 */
export function NotificationPreferencesSection({ userId }: { userId: string }) {
  const { data: preferences } = useNotificationPreferences();
  const addPreference = useAddNotificationPreference();
  const removePreference = useRemoveNotificationPreference();

  const [selectedDays, setSelectedDays] = useState<number[]>([]);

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
      showAlert('Pick at least one day', 'Tap the days you want alerts for.');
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
      showAlert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <Card className="mb-6">
      <Text className="mb-1 text-lg font-semibold text-ink">Slot alerts</Text>
      <Text className="mb-4 text-sm leading-5 text-ink-secondary">
        Only get &quot;a slot opened up&quot; alerts for times you can attend. No entries = get
        every alert.
      </Text>

      {(preferences ?? []).map((pref) => (
        <View key={pref.id} className="mb-2 flex-row items-center justify-between">
          <Text className="text-base text-ink">
            {dayNames[pref.dayOfWeek]} {pref.startTime}–{pref.endTime}
          </Text>
          <Pressable onPress={() => removePreference.mutate(pref.id)} className="p-2">
            <Text className="font-semibold text-danger">Remove</Text>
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
                label="From"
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
                label="Until"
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
        title="Add alert window"
        variant="secondary"
        onPress={handleSubmit(onSubmit)}
        loading={addPreference.isPending}
      />
    </Card>
  );
}
