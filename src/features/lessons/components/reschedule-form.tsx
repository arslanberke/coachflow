import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useProposeReschedule } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';
import type { Lesson } from '@/types';

const rescheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD, e.g. 2026-07-15'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use the format HH:MM, e.g. 14:00'),
});

type RescheduleFormValues = z.infer<typeof rescheduleSchema>;

function toDateInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface RescheduleFormProps {
  lesson: Lesson;
  onDone: () => void;
}

/** Propose a new time for a confirmed lesson; keeps the original duration. */
export function RescheduleForm({ lesson, onDone }: RescheduleFormProps) {
  const propose = useProposeReschedule();

  const { control, handleSubmit } = useForm<RescheduleFormValues>({
    resolver: zodResolver(rescheduleSchema),
    defaultValues: { date: toDateInput(lesson.startsAt), startTime: toTimeInput(lesson.startsAt) },
  });

  const onSubmit = (values: RescheduleFormValues) => {
    const startsAt = new Date(`${values.date}T${values.startTime}:00`);
    if (Number.isNaN(startsAt.getTime())) {
      showAlert('Invalid date', 'Please check the date and time.');
      return;
    }
    const durationMs =
      new Date(lesson.endsAt).getTime() - new Date(lesson.startsAt).getTime();
    const endsAt = new Date(startsAt.getTime() + durationMs);
    propose.mutate(
      { lessonId: lesson.id, startsAt, endsAt },
      {
        onSuccess: () => {
          showAlert('Proposal sent', 'The other person will accept or decline the new time.');
          onDone();
        },
        onError: (error) => showAlert('Could not propose', error.message),
      },
    );
  };

  return (
    <View className="mt-3">
      <Text className="mb-2 text-base font-semibold text-ink">Propose a new time</Text>
      <Controller
        control={control}
        name="date"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label="New date"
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
            label="New start time"
            value={value}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="14:00"
            autoCapitalize="none"
          />
        )}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button title="Send proposal" onPress={handleSubmit(onSubmit)} loading={propose.isPending} />
        </View>
        <View className="flex-1">
          <Button title="Cancel" variant="secondary" onPress={onDone} />
        </View>
      </View>
    </View>
  );
}
