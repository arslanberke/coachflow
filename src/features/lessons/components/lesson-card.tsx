import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  useCancelLesson,
  useDeleteSlot,
  useRequestLesson,
} from '@/features/lessons/hooks/use-lessons';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatTime } from '@/lib/dates';
import type { Lesson, LessonStatus } from '@/types';

const statusLabels: Record<LessonStatus, string> = {
  available: 'Available',
  requested: 'Requested',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const statusStyles: Record<LessonStatus, string> = {
  available: 'bg-primary-light text-primary',
  requested: 'bg-warning-light text-warning',
  confirmed: 'bg-success-light text-success',
  completed: 'bg-surface text-ink-secondary',
  cancelled: 'bg-surface text-ink-secondary',
};

interface LessonCardProps {
  lesson: Lesson;
  isCoach: boolean;
}

/** One slot on the calendar with the actions the current user may take. */
export function LessonCard({ lesson, isCoach }: LessonCardProps) {
  const requestLesson = useRequestLesson();
  const cancelLesson = useCancelLesson();
  const deleteSlot = useDeleteSlot();

  const handleRequest = () => {
    requestLesson.mutate(lesson.id, {
      onSuccess: () => showAlert('Request sent', 'Your coach will confirm or decline it.'),
      onError: (error) => showAlert('Could not request', error.message),
    });
  };

  const handleCancel = async () => {
    const ok = await confirmAsync(
      'Cancel lesson',
      'The slot will reopen and other students will be notified.',
    );
    if (!ok) return;
    cancelLesson.mutate(lesson.id, {
      onError: (error) => showAlert('Could not cancel', error.message),
    });
  };

  const handleDelete = async () => {
    const ok = await confirmAsync('Remove slot', 'Delete this open slot from your calendar?');
    if (!ok) return;
    deleteSlot.mutate(lesson.id, {
      onError: (error) => showAlert('Could not remove', error.message),
    });
  };

  return (
    <Card className="mb-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-ink">
            {formatTime(lesson.startsAt)} – {formatTime(lesson.endsAt)}
          </Text>
          {lesson.studentName && isCoach && (
            <Text className="text-base text-ink-secondary">{lesson.studentName}</Text>
          )}
          {lesson.location && (
            <Text className="text-sm text-ink-secondary">{lesson.location}</Text>
          )}
        </View>
        <View className={`rounded-full px-3 py-1 ${statusStyles[lesson.status].split(' ')[0]}`}>
          <Text className={`text-sm font-semibold ${statusStyles[lesson.status].split(' ')[1]}`}>
            {statusLabels[lesson.status]}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row gap-2">
        {!isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title="Request this slot" onPress={handleRequest} loading={requestLesson.isPending} />
          </View>
        )}
        {isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title="Remove slot" variant="secondary" onPress={handleDelete} loading={deleteSlot.isPending} />
          </View>
        )}
        {(lesson.status === 'confirmed' || (isCoach && lesson.status === 'requested')) && (
          <View className="flex-1">
            <Button title="Cancel lesson" variant="danger" onPress={handleCancel} loading={cancelLesson.isPending} />
          </View>
        )}
      </View>
    </Card>
  );
}
