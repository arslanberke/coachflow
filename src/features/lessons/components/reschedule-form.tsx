import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useProposeReschedule } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';
import { useI18n, type Translate } from '@/lib/i18n';
import type { Lesson } from '@/types';

function makeRescheduleSchema(t: Translate) {
  return z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('slot.dateFormat')),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, t('slot.timeFormat')),
  });
}

type RescheduleFormValues = z.infer<ReturnType<typeof makeRescheduleSchema>>;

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
  const { t } = useI18n();
  const propose = useProposeReschedule();

  const rescheduleSchema = useMemo(() => makeRescheduleSchema(t), [t]);
  const { control, handleSubmit } = useForm<RescheduleFormValues>({
    resolver: zodResolver(rescheduleSchema),
    defaultValues: { date: toDateInput(lesson.startsAt), startTime: toTimeInput(lesson.startsAt) },
  });

  const onSubmit = (values: RescheduleFormValues) => {
    const startsAt = new Date(`${values.date}T${values.startTime}:00`);
    if (Number.isNaN(startsAt.getTime())) {
      showAlert(t('slot.invalidDate'), t('slot.invalidDateBody'));
      return;
    }
    const durationMs =
      new Date(lesson.endsAt).getTime() - new Date(lesson.startsAt).getTime();
    const endsAt = new Date(startsAt.getTime() + durationMs);
    propose.mutate(
      { lessonId: lesson.id, startsAt, endsAt },
      {
        onSuccess: () => {
          showAlert(t('reschedule.sent'), t('reschedule.sentBody'));
          onDone();
        },
        onError: (error) => showAlert(t('reschedule.couldNotPropose'), error.message),
      },
    );
  };

  return (
    <View className="mt-3">
      <Text className="mb-2 text-base font-semibold text-ink">{t('reschedule.title')}</Text>
      <Controller
        control={control}
        name="date"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('reschedule.newDate')}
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
            label={t('reschedule.newStartTime')}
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
          <Button title={t('reschedule.send')} onPress={handleSubmit(onSubmit)} loading={propose.isPending} />
        </View>
        <View className="flex-1">
          <Button title={t('common.cancel')} variant="secondary" onPress={onDone} />
        </View>
      </View>
    </View>
  );
}
