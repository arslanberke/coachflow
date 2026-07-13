import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

/**
 * A chronological diary of coach notes: only lessons that have a note,
 * oldest first, so progress reads top to bottom.
 */
export function ProgressLog({ lessons }: { lessons: Lesson[] }) {
  const { t } = useI18n();
  const noted = lessons
    .filter((lesson) => lesson.notes)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <View className="mt-6">
      <Text className="mb-2 text-lg font-semibold text-ink">{t('progress.title')}</Text>
      {noted.length === 0 ? (
        <Card>
          <Text className="text-base leading-6 text-ink-secondary">{t('progress.empty')}</Text>
        </Card>
      ) : (
        <Card>
          {noted.map((lesson, index) => (
            <View key={lesson.id} className={index > 0 ? 'mt-3 border-t border-background pt-3' : ''}>
              <Text className="text-sm font-semibold text-primary">
                {formatDateTime(lesson.startsAt)}
              </Text>
              <Text className="mt-1 text-base leading-6 text-ink">{lesson.notes}</Text>
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}
