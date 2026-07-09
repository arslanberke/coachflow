import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDecideLesson } from '@/features/lessons/hooks/use-lessons';
import { showAlert } from '@/lib/alert';
import { formatDateTime } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

/** A booking request on the coach's dashboard with approve/decline actions. */
export function PendingRequestCard({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const decide = useDecideLesson();

  const handleDecide = (approve: boolean) => {
    decide.mutate(
      { lessonId: lesson.id, approve },
      { onError: (error) => showAlert(t('lesson.couldNotUpdateRequest'), error.message) },
    );
  };

  return (
    <Card className="mb-2">
      <Text className="text-base font-semibold text-ink">
        {lesson.studentName ?? t('lesson.aStudent')}
      </Text>
      <Text className="text-sm text-ink-secondary">{formatDateTime(lesson.startsAt)}</Text>
      {lesson.requestedAt && (
        <Text className="text-xs text-ink-tertiary">
          {t('lesson.requestedAt', { time: formatDateTime(lesson.requestedAt) })}
        </Text>
      )}
      <View className="mb-3" />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button title={t('lesson.approve')} onPress={() => handleDecide(true)} loading={decide.isPending} />
        </View>
        <View className="flex-1">
          <Button
            title={t('lesson.decline')}
            variant="secondary"
            onPress={() => handleDecide(false)}
            disabled={decide.isPending}
          />
        </View>
      </View>
    </Card>
  );
}
