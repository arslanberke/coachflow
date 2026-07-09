import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useCreateSlot } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';
import { useI18n, type Translate } from '@/lib/i18n';

function makeSlotSchema(t: Translate) {
  return z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('slot.dateFormat')),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, t('slot.timeFormat')),
    durationMinutes: z.coerce.number().int().min(15, t('slot.minDuration')).max(480, t('slot.tooLong')),
    location: z.string().optional(),
    repeatWeeks: z.coerce.number().int().min(1, t('slot.minWeeks')).max(12, t('slot.maxWeeks')),
  });
}

type SlotFormValues = z.input<ReturnType<typeof makeSlotSchema>>;

interface AddSlotFormProps {
  coachId: string;
  onDone: () => void;
}

/** Coach publishes a new open slot (simple text inputs keep it cross-platform). */
export function AddSlotForm({ coachId, onDone }: AddSlotFormProps) {
  const { t } = useI18n();
  const createSlot = useCreateSlot();

  const slotSchema = useMemo(() => makeSlotSchema(t), [t]);
  const { control, handleSubmit } = useForm<SlotFormValues>({
    resolver: zodResolver(slotSchema),
    defaultValues: { date: '', startTime: '', durationMinutes: '60', location: '', repeatWeeks: '1' },
  });

  const onSubmit = (values: SlotFormValues) => {
    const parsed = slotSchema.parse(values);
    const startsAt = new Date(`${parsed.date}T${parsed.startTime}:00`);
    if (Number.isNaN(startsAt.getTime())) {
      showAlert(t('slot.invalidDate'), t('slot.invalidDateBody'));
      return;
    }
    const endsAt = new Date(startsAt.getTime() + parsed.durationMinutes * 60_000);
    createSlot.mutate(
      {
        coachId,
        startsAt,
        endsAt,
        location: parsed.location || undefined,
        repeatWeeks: parsed.repeatWeeks,
      },
      {
        onSuccess: onDone,
        onError: (error) => showAlert(t('slot.couldNotCreate'), error.message),
      },
    );
  };

  return (
    <Card>
      <Text className="mb-4 text-lg font-semibold text-ink">{t('slot.newOpenSlot')}</Text>
      <Controller
        control={control}
        name="date"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('slot.date')}
            value={value}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="2026-07-15"
            autoCapitalize="none"
          />
        )}
      />
      <Controller
        control={control}
        name="startTime"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('slot.startTime')}
            value={value}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="14:00"
            autoCapitalize="none"
          />
        )}
      />
      <Controller
        control={control}
        name="durationMinutes"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('slot.duration')}
            value={String(value ?? '')}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="60"
            keyboardType="number-pad"
          />
        )}
      />
      <Controller
        control={control}
        name="location"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('slot.locationOptional')}
            value={value ?? ''}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="Court 2"
          />
        )}
      />
      <Controller
        control={control}
        name="repeatWeeks"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('slot.repeatWeeks')}
            value={String(value ?? '')}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="1"
            keyboardType="number-pad"
          />
        )}
      />
      <View className="mt-2 gap-2">
        <Button title={t('slot.publish')} onPress={handleSubmit(onSubmit)} loading={createSlot.isPending} />
        <Button title={t('common.cancel')} variant="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
