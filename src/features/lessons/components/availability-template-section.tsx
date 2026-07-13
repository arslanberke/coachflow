import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import {
  useAddAvailabilityTemplate,
  useAvailabilityTemplates,
  useGenerateSlotsFromTemplates,
  useRemoveAvailabilityTemplate,
} from '@/features/lessons/hooks/use-availability-templates';
import { showAlert } from '@/lib/alert';
import { useI18n, type Translate } from '@/lib/i18n';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

function makeTemplateSchema(t: Translate) {
  return z
    .object({
      startTime: z.string().regex(timeRegex, t('settings.timeFormat')),
      endTime: z.string().regex(timeRegex, t('settings.timeFormat')),
      location: z.string().optional(),
    })
    .refine((v) => v.endTime > v.startTime, {
      message: t('settings.endAfterStart'),
      path: ['endTime'],
    });
}

type TemplateFormValues = z.infer<ReturnType<typeof makeTemplateSchema>>;

/**
 * Coach's recurring weekly availability templates.
 * The coach picks a day + time range; templates generate slots in bulk.
 */
export function AvailabilityTemplateSection({ coachId }: { coachId: string }) {
  const { t, dayNames } = useI18n();
  const { data: templates } = useAvailabilityTemplates();
  const addTemplate = useAddAvailabilityTemplate();
  const removeTemplate = useRemoveAvailabilityTemplate();
  const generateSlots = useGenerateSlotsFromTemplates();

  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const templateSchema = useMemo(() => makeTemplateSchema(t), [t]);
  const { control, handleSubmit, reset } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: { startTime: '', endTime: '', location: '' },
  });

  const onAdd = async (values: TemplateFormValues) => {
    if (selectedDay === null) {
      showAlert(t('settings.pickDay'), t('settings.pickDayBody'));
      return;
    }
    try {
      await addTemplate.mutateAsync({
        coachId,
        dayOfWeek: selectedDay,
        startTime: values.startTime,
        endTime: values.endTime,
        location: values.location || undefined,
      });
      setSelectedDay(null);
      reset();
    } catch (error) {
      showAlert(
        t('common.couldNotSave'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
    }
  };

  const onGenerate = async () => {
    try {
      const count = await generateSlots.mutateAsync({ coachId, weeks: 4 });
      showAlert(
        t('availability.generated'),
        t('availability.generatedBody', { count }),
      );
    } catch (error) {
      showAlert(
        t('availability.couldNotGenerate'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
    }
  };

  return (
    <Card className="mb-6">
      <Text className="mb-1 text-lg font-semibold text-ink">
        {t('availability.title')}
      </Text>
      <Text className="mb-4 text-sm leading-5 text-ink-secondary">
        {t('availability.body')}
      </Text>

      {(templates ?? []).map((tpl) => (
        <View key={tpl.id} className="mb-2 flex-row items-center justify-between">
          <Text className="text-base text-ink">
            {dayNames[tpl.dayOfWeek]} {tpl.startTime}–{tpl.endTime}
            {tpl.location ? ` · ${tpl.location}` : ''}
          </Text>
          <Pressable onPress={() => removeTemplate.mutate(tpl.id)} className="p-2">
            <Text className="font-semibold text-danger">{t('common.remove')}</Text>
          </Pressable>
        </View>
      ))}

      <View className="mb-3 mt-2 flex-row flex-wrap gap-2">
        {dayNames.map((name, day) => (
          <Pressable
            key={name}
            onPress={() => setSelectedDay(day)}
            className={`rounded-button px-3 py-2 ${
              selectedDay === day ? 'bg-primary' : 'bg-background'
            }`}
          >
            <Text
              className={
                selectedDay === day ? 'font-semibold text-white' : 'text-ink-secondary'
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
                placeholder="14:00"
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
                placeholder="15:00"
                autoCapitalize="none"
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="location"
        render={({ field: { onChange, value } }) => (
          <TextField
            label={t('slot.locationOptional')}
            value={value ?? ''}
            onChangeText={onChange}
            placeholder="Court 1"
          />
        )}
      />

      <View className="mt-2 gap-2">
        <Button
          title={t('availability.addTemplate')}
          onPress={handleSubmit(onAdd)}
          loading={addTemplate.isPending}
        />
        {(templates ?? []).length > 0 && (
          <Button
            title={t('availability.generate4Weeks')}
            variant="secondary"
            onPress={onGenerate}
            loading={generateSlots.isPending}
          />
        )}
      </View>
    </Card>
  );
}
