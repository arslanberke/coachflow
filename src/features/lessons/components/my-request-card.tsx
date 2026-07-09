import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useWithdrawRequest } from '@/features/lessons/hooks/use-lessons';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatDateTime } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

/** A student's own pending request with a withdraw action. */
export function MyRequestCard({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const withdraw = useWithdrawRequest();

  const handleWithdraw = async () => {
    const ok = await confirmAsync(t('lesson.withdrawConfirmTitle'), t('lesson.withdrawConfirmBody'));
    if (!ok) return;
    withdraw.mutate(lesson.id, {
      onError: (error) => showAlert(t('lesson.couldNotWithdraw'), error.message),
    });
  };

  return (
    <Card className="mb-2">
      <Text className="text-base font-semibold text-ink">{formatDateTime(lesson.startsAt)}</Text>
      {lesson.location && <Text className="text-sm text-ink-secondary">{lesson.location}</Text>}
      <Text className="mb-3 text-sm text-ink-secondary">{t('status.requested')}</Text>
      <Button
        title={t('lesson.withdrawRequest')}
        variant="secondary"
        onPress={handleWithdraw}
        loading={withdraw.isPending}
      />
    </Card>
  );
}
