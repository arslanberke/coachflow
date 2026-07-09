import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useCreateSlot } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';

const slotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD, e.g. 2026-07-15'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use the format HH:MM, e.g. 14:00'),
  durationMinutes: z.coerce.number().int().min(15, 'At least 15 minutes').max(480, 'Too long'),
  location: z.string().optional(),
  repeatWeeks: z.coerce.number().int().min(1, 'At least 1 week').max(12, 'At most 12 weeks'),
});

type SlotFormValues = z.input<typeof slotSchema>;

interface AddSlotFormProps {
  coachId: string;
  onDone: () => void;
}

/** Coach publishes a new open slot (simple text inputs keep it cross-platform). */
export function AddSlotForm({ coachId, onDone }: AddSlotFormProps) {
  const createSlot = useCreateSlot();

  const { control, handleSubmit } = useForm<SlotFormValues>({
    resolver: zodResolver(slotSchema),
    defaultValues: { date: '', startTime: '', durationMinutes: '60', location: '', repeatWeeks: '1' },
  });

  const onSubmit = (values: SlotFormValues) => {
    const parsed = slotSchema.parse(values);
    const startsAt = new Date(`${parsed.date}T${parsed.startTime}:00`);
    if (Number.isNaN(startsAt.getTime())) {
      showAlert('Invalid date', 'Please check the date and time.');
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
        onError: (error) => showAlert('Could not create slot', error.message),
      },
    );
  };

  return (
    <Card>
      <Text className="mb-4 text-lg font-semibold text-ink">New open slot</Text>
      <Controller
        control={control}
        name="date"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label="Date"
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
            label="Start time"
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
            label="Duration (minutes)"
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
            label="Location (optional)"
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
            label="Repeat weekly for (weeks)"
            value={String(value ?? '')}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="1"
            keyboardType="number-pad"
          />
        )}
      />
      <View className="mt-2 gap-2">
        <Button title="Publish slot" onPress={handleSubmit(onSubmit)} loading={createSlot.isPending} />
        <Button title="Cancel" variant="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
